from io import BytesIO
from unittest.mock import patch
import tempfile
import urllib.error
import os

from django.contrib.auth.models import User
from django.core.files.uploadedfile import SimpleUploadedFile
from PIL import Image
from rest_framework.test import APITestCase

from apps.catalog.models import Category, Product
from .models import TryOnRequest
from .services import TryOnProvider


def uploaded_image(name="person.jpg"):
    stream = BytesIO()
    Image.new("RGB", (20, 20), "white").save(stream, "JPEG")
    return SimpleUploadedFile(name, stream.getvalue(), content_type="image/jpeg")


class AIFeatureAPITests(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            username="customer@example.com",
            email="customer@example.com",
            password="StrongPass!482",
        )
        self.category = Category.objects.create(name="Men", is_active=True)
        self.product = Product.objects.create(
            name="Brown Casual Jacket",
            sku="AF-JACKET-001",
            regular_price="7999",
            category=self.category,
            colors=["Brown", "Black"],
            sizes=["S", "M", "L", "XL"],
            stock_quantity=5,
            status=Product.Status.ACTIVE,
        )

    def test_outfit_recommendation_filters_active_catalog_data(self):
        untracked = Product.objects.create(
            name="Untracked Catalog Shirt",
            sku="AF-UNTRACKED-001",
            regular_price="4500",
            category=self.category,
            colors=["Brown"],
            stock_quantity=0,
            stock_is_tracked=False,
            status=Product.Status.ACTIVE,
            storefront_data={"tags": ["casual"]},
        )
        response = self.client.post(
            "/api/v1/ai/recommendations/",
            {"occasion": "Casual", "style": "Modern", "season": "Winter", "color": "Brown"},
            format="json",
        )
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["fallback_used"], True)
        self.assertGreaterEqual(response.data["count"], 1)
        recommendation_ids = [
            item["product_id"] for item in response.data["recommendations"]
        ]
        self.assertIn(self.product.id, recommendation_ids)
        self.assertIn(untracked.id, recommendation_ids)

        archived = Product.objects.create(
            name="Archived Jacket",
            sku="AF-ARCHIVED",
            regular_price="500",
            category=self.category,
            stock_quantity=10,
            status=Product.Status.ARCHIVED,
        )
        second = self.client.post(
            "/api/v1/ai/recommendations/",
            {"occasion": "Casual"},
            format="json",
        )
        ids = [item["product_id"] for item in second.data["recommendations"]]
        self.assertNotIn(archived.id, ids)

    def test_invalid_outfit_budget_is_rejected(self):
        response = self.client.post(
            "/api/v1/ai/recommendations/",
            {"budget_min": "10000", "budget_max": "5000"},
            format="json",
        )
        self.assertEqual(response.status_code, 400)

    def test_size_recommendation_measurements_and_history_permission(self):
        response = self.client.post(
            "/api/v1/ai/size-recommendation/",
            {
                "product_id": self.product.id,
                "gender": "Women",
                "height": "165",
                "weight": "55",
                "bust": "86",
                "waist": "68",
                "hips": "94",
                "heightUnit": "cm",
                "weightUnit": "kg",
                "bustUnit": "cm",
                "waistUnit": "cm",
                "hipsUnit": "cm",
                "fit": "Regular",
            },
            format="json",
        )
        self.assertEqual(response.status_code, 200)
        self.assertIn(response.data["recommended_size"], ["S", "M", "L", "XL"])

        invalid = self.client.post(
            "/api/v1/ai/size-recommendation/",
            {
                "height": "-1",
                "weight": "55",
                "bust": "86",
                "waist": "68",
                "hips": "94",
                "heightUnit": "cm",
                "weightUnit": "kg",
                "bustUnit": "cm",
                "waistUnit": "cm",
                "hipsUnit": "cm",
            },
            format="json",
        )
        self.assertEqual(invalid.status_code, 400)

        history = self.client.get("/api/v1/ai/size-recommendation/history/")
        self.assertEqual(history.status_code, 403)

    def test_tryon_requires_authentication_and_rejects_invalid_image(self):
        unauthenticated = self.client.post(
            "/api/v1/ai/try-on/",
            {"garment_label": "Camel Blazer"},
            format="multipart",
        )
        self.assertEqual(unauthenticated.status_code, 403)

        self.client.force_authenticate(self.user)
        bad = SimpleUploadedFile("bad.txt", b"not an image", content_type="text/plain")
        invalid = self.client.post(
            "/api/v1/ai/try-on/",
            {"garment_label": "Camel Blazer", "input_image": bad},
            format="multipart",
        )
        self.assertEqual(invalid.status_code, 400)

    @patch("apps.ai_features.views.TryOnProvider.generate")
    def test_tryon_unavailable_provider_is_reported_without_fake_success(self, generate):
        generate.return_value = {
            "status": "unavailable",
            "provider_status": "unavailable",
            "error": "Actual virtual try-on requires a configured AI provider.",
        }
        self.client.force_authenticate(self.user)
        response = self.client.post(
            "/api/v1/ai/try-on/",
            {
                "product_id": self.product.id,
                "garment_label": "Brown Casual Jacket",
                "input_image": uploaded_image(),
            },
            format="multipart",
        )
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["status"], "unavailable")
        self.assertEqual(response.data["provider_status"], "unavailable")
        self.assertIn("requires", response.data["error_message"])

    @patch("apps.ai_features.views.TryOnProvider.generate")
    def test_tryon_private_result_is_user_scoped(self, generate):
        generate.return_value = {
            "status": "completed",
            "provider_status": "completed",
            "provider_reference": "mock-provider-result-123",
        }
        self.client.force_authenticate(self.user)
        response = self.client.post(
            "/api/v1/ai/try-on/",
            {"garment_label": "Brown Jacket", "input_image": uploaded_image()},
            format="multipart",
        )
        self.assertEqual(response.data["provider_reference"], "mock-provider-result-123")
        record_id = response.data["id"]

        other = User.objects.create_user(
            username="other@example.com",
            email="other@example.com",
            password="StrongPass!482",
        )
        self.client.force_authenticate(other)
        denied = self.client.get(f"/api/v1/ai/try-on/{record_id}/")
        self.assertEqual(denied.status_code, 404)

    @patch("apps.ai_features.views.TryOnProvider.generate")
    def test_tryon_persists_provider_result_url_and_removes_uploaded_photo(self, generate):
        generate.return_value = {
            "status": "completed",
            "provider_status": "completed",
            "provider_reference": "provider-result-456",
            "result_url": "https://provider.example/results/456.png",
        }
        self.client.force_authenticate(self.user)
        response = self.client.post(
            "/api/v1/ai/try-on/",
            {
                "product_id": self.product.id,
                "garment_label": "Brown Casual Jacket",
                "input_image": uploaded_image(),
            },
            format="multipart",
        )
        self.assertEqual(response.status_code, 200)
        record = TryOnRequest.objects.get(pk=response.data["id"])
        self.assertEqual(
            record.provider_result_url,
            "https://provider.example/results/456.png",
        )
        self.assertEqual(response.data["result_url"], record.provider_result_url)
        self.assertFalse(record.input_image)


class TryOnProviderResilienceTests(APITestCase):
    def setUp(self):
        handle, self.image_path = tempfile.mkstemp(suffix=".jpg")
        os.close(handle)
        with open(self.image_path, "wb") as image_file:
            image_file.write(b"test")

    def tearDown(self):
        if os.path.exists(self.image_path):
            os.remove(self.image_path)

    @patch.dict(os.environ, {"TRYON_PROVIDER_URL": "https://provider.example/try-on", "TRYON_TIMEOUT_SECONDS": "1"})
    @patch("apps.ai_features.services.urllib.request.urlopen")
    def test_provider_timeout_is_handled(self, urlopen):
        urlopen.side_effect = TimeoutError("timed out")
        result = TryOnProvider().generate(self.image_path)
        self.assertEqual(result["status"], "failed")
        self.assertEqual(result["provider_status"], "timeout_or_network_error")

    @patch.dict(os.environ, {"TRYON_PROVIDER_URL": "https://provider.example/try-on"})
    @patch("apps.ai_features.services.urllib.request.urlopen")
    def test_invalid_provider_json_is_handled(self, urlopen):
        class InvalidResponse:
            def __enter__(self):
                return self

            def __exit__(self, *args):
                return False

            def read(self):
                return b"not-json"

        urlopen.return_value = InvalidResponse()
        result = TryOnProvider().generate(self.image_path)
        self.assertEqual(result["status"], "failed")
        self.assertEqual(result["provider_status"], "invalid_provider_response")

    @patch.dict(os.environ, {"TRYON_PROVIDER_URL": "https://provider.example/try-on"})
    @patch("apps.ai_features.services.urllib.request.urlopen")
    def test_provider_rejects_non_http_result_urls(self, urlopen):
        class InvalidUrlResponse:
            def __enter__(self):
                return self

            def __exit__(self, *args):
                return False

            def read(self):
                return b'{"result_url": "javascript:alert(1)"}'

        urlopen.return_value = InvalidUrlResponse()
        result = TryOnProvider().generate(self.image_path)
        self.assertEqual(result["status"], "failed")
        self.assertEqual(result["provider_status"], "invalid_provider_response")
