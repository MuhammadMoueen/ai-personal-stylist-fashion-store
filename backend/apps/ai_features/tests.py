import json
import os
import tempfile
import urllib.error
from io import BytesIO
from unittest.mock import patch

from django.contrib.auth.models import User
from django.core.cache import cache
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import override_settings
from PIL import Image
from rest_framework.test import APITestCase

from apps.catalog.models import Category, Product
from .models import OutfitRecommendation, TryOnRequest
from .services import TryOnProvider


def uploaded_image(name="person.jpg", content_type="image/jpeg"):
    stream = BytesIO()
    Image.new("RGB", (20, 20), "white").save(stream, "JPEG")
    return SimpleUploadedFile(name, stream.getvalue(), content_type=content_type)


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

    def test_saved_style_history_is_user_scoped_and_removable(self):
        self.client.force_authenticate(self.user)
        own_record = OutfitRecommendation.objects.create(
            user=self.user,
            preferences={"occasion": "Casual"},
            recommendations=[{"product_id": self.product.id, "name": self.product.name}],
        )
        other_user = User.objects.create_user(
            username="other-customer@example.com",
            email="other-customer@example.com",
            password="StrongPass!482",
        )
        other_record = OutfitRecommendation.objects.create(
            user=other_user,
            preferences={"occasion": "Formal"},
            recommendations=[],
        )

        history = self.client.get("/api/v1/ai/recommendations/history/")
        history_ids = [item["id"] for item in history.data]
        self.assertIn(own_record.id, history_ids)
        self.assertNotIn(other_record.id, history_ids)

        deleted = self.client.delete(
            f"/api/v1/ai/recommendations/history/{own_record.id}/"
        )
        self.assertEqual(deleted.status_code, 204)
        self.assertFalse(
            OutfitRecommendation.objects.filter(pk=own_record.id).exists()
        )

        forbidden = self.client.delete(
            f"/api/v1/ai/recommendations/history/{other_record.id}/"
        )
        self.assertEqual(forbidden.status_code, 404)
        self.assertTrue(
            OutfitRecommendation.objects.filter(pk=other_record.id).exists()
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

    def test_product_size_chart_uses_measurements_and_fit_for_ties(self):
        self.product.storefront_data = {
            "size_chart": {
                "unit": "in",
                "sizes": {
                    "S": {
                        "bust": {"min": 31.5, "max": 35.5},
                        "waist": {"min": 23.5, "max": 27.5},
                        "hips": {"min": 33.5, "max": 37.5},
                    },
                    "M": {
                        "bust": {"min": 35.5, "max": 39.5},
                        "waist": {"min": 27.5, "max": 31.5},
                        "hips": {"min": 37.5, "max": 41.5},
                    },
                },
            }
        }
        self.product.save(update_fields=["storefront_data"])
        payload = {
            "product_id": self.product.id,
            "height": "165",
            "weight": "55",
            "bust": "35.5",
            "waist": "27.5",
            "hips": "37.5",
            "heightUnit": "cm",
            "weightUnit": "kg",
            "bustUnit": "in",
            "waistUnit": "in",
            "hipsUnit": "in",
        }

        fitted = self.client.post(
            "/api/v1/ai/size-recommendation/",
            {**payload, "fit": "Fitted"},
            format="json",
        )
        relaxed = self.client.post(
            "/api/v1/ai/size-recommendation/",
            {**payload, "fit": "Relaxed"},
            format="json",
        )

        self.assertEqual(fitted.status_code, 200)
        self.assertEqual(relaxed.status_code, 200)
        self.assertEqual(fitted.data["recommended_size"], "S")
        self.assertEqual(relaxed.data["recommended_size"], "M")
        self.assertFalse(fitted.data["fallback_used"])
        self.assertEqual(fitted.data["data_source"], "product_size_chart")

    def test_nonstandard_product_sizes_require_a_product_chart(self):
        self.product.sizes = ["8", "10"]
        self.product.save(update_fields=["sizes"])
        response = self.client.post(
            "/api/v1/ai/size-recommendation/",
            {
                "product_id": self.product.id,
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
            },
            format="json",
        )
        self.assertEqual(response.status_code, 400)
        self.assertEqual(
            response.data["data_source"],
            "missing_product_size_chart",
        )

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

    @patch("apps.ai_features.serializers.MAX_TRYON_IMAGE_PIXELS", 100)
    def test_tryon_rejects_oversized_image_dimensions(self):
        self.client.force_authenticate(self.user)
        response = self.client.post(
            "/api/v1/ai/try-on/",
            {"input_image": uploaded_image()},
            format="multipart",
        )
        self.assertEqual(response.status_code, 400)
        self.assertIn("25 megapixels", str(response.data))

    def test_tryon_rejects_mismatched_mime_type(self):
        self.client.force_authenticate(self.user)
        response = self.client.post(
            "/api/v1/ai/try-on/",
            {"input_image": uploaded_image(content_type="image/png")},
            format="multipart",
        )
        self.assertEqual(response.status_code, 400)
        self.assertIn("declared file type", str(response.data))

    def test_tryon_rejects_uploads_over_size_limit(self):
        self.client.force_authenticate(self.user)
        oversized = SimpleUploadedFile(
            "large.jpg",
            b"x" * (10 * 1024 * 1024 + 1),
            content_type="image/jpeg",
        )
        response = self.client.post(
            "/api/v1/ai/try-on/",
            {"input_image": oversized},
            format="multipart",
        )
        self.assertEqual(response.status_code, 400)
        self.assertIn("10 MB", str(response.data))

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

    @override_settings(
        TRYON_PROVIDER_URL="https://provider.example/try-on",
        TRYON_ALLOWED_RESULT_HOSTS=[],
    )
    @patch("apps.ai_features.views.TryOnProvider.generate")
    def test_tryon_result_endpoint_redirects_only_for_owner(self, generate):
        generate.return_value = {
            "status": "completed",
            "provider_status": "completed",
            "result_url": "https://provider.example/results/owned.png",
        }
        self.client.force_authenticate(self.user)
        response = self.client.post(
            "/api/v1/ai/try-on/",
            {"input_image": uploaded_image()},
            format="multipart",
        )
        result_response = self.client.get(
            f"/api/v1/ai/try-on/{response.data['id']}/result/"
        )
        self.assertEqual(result_response.status_code, 302)
        self.assertEqual(
            result_response["Location"],
            "https://provider.example/results/owned.png",
        )

    @patch(
        "rest_framework.throttling.ScopedRateThrottle.get_rate",
        return_value="1/minute",
    )
    @patch("apps.ai_features.views.TryOnProvider.generate")
    def test_tryon_endpoint_applies_rate_limit(self, generate, get_rate):
        cache.clear()
        generate.return_value = {
            "status": "unavailable",
            "provider_status": "unavailable",
            "error": "Provider unavailable.",
        }
        self.client.force_authenticate(self.user)
        try:
            first = self.client.post(
                "/api/v1/ai/try-on/",
                {"input_image": uploaded_image()},
                format="multipart",
            )
            second = self.client.post(
                "/api/v1/ai/try-on/",
                {"input_image": uploaded_image()},
                format="multipart",
            )
        finally:
            cache.clear()
        self.assertEqual(first.status_code, 200)
        self.assertEqual(second.status_code, 429)
        self.assertEqual(get_rate.call_count, 2)


class TryOnProviderResilienceTests(APITestCase):
    def setUp(self):
        handle, self.image_path = tempfile.mkstemp(suffix=".jpg")
        os.close(handle)
        with open(self.image_path, "wb") as image_file:
            image_file.write(b"test")

    def tearDown(self):
        if os.path.exists(self.image_path):
            os.remove(self.image_path)

    @override_settings(
        TRYON_PROVIDER_URL="https://provider.example/try-on",
        TRYON_TIMEOUT_SECONDS=1,
        TRYON_MAX_RETRIES=0,
    )
    @patch("apps.ai_features.services.urllib.request.urlopen")
    def test_provider_timeout_is_handled(self, urlopen):
        urlopen.side_effect = TimeoutError("timed out")
        result = TryOnProvider().generate(self.image_path)
        self.assertEqual(result["status"], "failed")
        self.assertEqual(result["provider_status"], "timeout_or_network_error")

    @override_settings(TRYON_PROVIDER_URL="https://provider.example/try-on")
    @patch("apps.ai_features.services.urllib.request.urlopen")
    def test_invalid_provider_json_is_handled(self, urlopen):
        urlopen.return_value = BytesIO(b"not-json")
        result = TryOnProvider().generate(self.image_path)
        self.assertEqual(result["status"], "failed")
        self.assertEqual(result["provider_status"], "invalid_provider_response")

    @override_settings(TRYON_PROVIDER_URL="https://provider.example/try-on")
    @patch("apps.ai_features.services.urllib.request.urlopen")
    def test_provider_rejects_non_http_result_urls(self, urlopen):
        urlopen.return_value = BytesIO(
            b'{"result_url": "javascript:alert(1)"}'
        )
        result = TryOnProvider().generate(self.image_path)
        self.assertEqual(result["status"], "failed")
        self.assertEqual(result["provider_status"], "invalid_provider_response")

    @override_settings(
        TRYON_PROVIDER_URL="https://provider.example/try-on",
        TRYON_MAX_RETRIES=1,
    )
    @patch("apps.ai_features.services.time.sleep")
    @patch("apps.ai_features.services.urllib.request.urlopen")
    def test_provider_retries_transient_server_error(self, urlopen, sleep):
        urlopen.side_effect = [
            urllib.error.HTTPError(
                "https://provider.example/try-on",
                503,
                "Unavailable",
                {},
                None,
            ),
            BytesIO(
                b'{"result_url": "https://provider.example/results/1.png"}'
            ),
        ]
        result = TryOnProvider().generate(self.image_path)
        self.assertEqual(result["status"], "completed")
        self.assertEqual(urlopen.call_count, 2)
        sleep.assert_called_once()

    @override_settings(
        TRYON_PROVIDER_URL="https://provider.example/try-on",
        TRYON_MAX_RETRIES=0,
    )
    @patch("apps.ai_features.services.urllib.request.urlopen")
    def test_provider_rejects_untrusted_result_host(self, urlopen):
        urlopen.return_value = BytesIO(
            b'{"result_url": "https://untrusted.example/result.png"}'
        )
        result = TryOnProvider().generate(self.image_path)
        self.assertEqual(result["status"], "failed")
        self.assertEqual(result["provider_status"], "invalid_provider_response")

    @override_settings(
        TRYON_PROVIDER_URL="https://provider.example/try-on",
        TRYON_MAX_RETRIES=0,
    )
    @patch("apps.ai_features.services.urllib.request.urlopen")
    def test_provider_errors_are_normalized_without_returning_raw_details(
        self,
        urlopen,
    ):
        urlopen.return_value = BytesIO(
            b'{"error": "sensitive provider diagnostic"}'
        )
        result = TryOnProvider().generate(self.image_path)
        self.assertEqual(result["status"], "failed")
        self.assertEqual(result["provider_status"], "provider_error")
        self.assertNotIn("sensitive provider diagnostic", str(result))


class GroqTextProviderTests(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            username="groq-user@example.com",
            password="StrongPass!482",
        )
        category = Category.objects.create(name="Groq Test")
        self.product = Product.objects.create(
            name="Groq Test Jacket",
            sku="GROQ-TEST-001",
            regular_price="5000",
            category=category,
            colors=["Black"],
            sizes=["M"],
            stock_quantity=3,
            status=Product.Status.ACTIVE,
        )

    @staticmethod
    def response_with_output(output_text):
        return BytesIO(
            json.dumps(
                {
                    "choices": [
                        {
                            "type": "message",
                            "message": {"role": "assistant", "content": output_text},
                        }
                    ],
                }
            ).encode("utf-8")
        )

    @override_settings(
        AI_TEXT_PROVIDER="groq",
        GROQ_API_KEY="test-key",
        GROQ_MODEL="test-model",
        GROQ_API_BASE_URL="https://api.groq.com/openai/v1",
        GROQ_API_TIMEOUT_SECONDS=2,
        GROQ_API_MAX_RETRIES=0,
    )
    @patch("apps.ai_features.providers.urllib.request.urlopen")
    def test_groq_ranks_only_catalog_candidates_with_structured_output(
        self,
        urlopen,
    ):
        urlopen.return_value = self.response_with_output(
            json.dumps(
                {
                    "recommendations": [
                        {
                            "product_id": self.product.id,
                            "explanation": "Its black color matches the preference.",
                        }
                    ]
                }
            )
        )
        response = self.client.post(
            "/api/v1/ai/recommendations/",
            {"color": "Black"},
            format="json",
        )
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["provider_status"], "completed")
        self.assertFalse(response.data["fallback_used"])
        self.assertEqual(
            response.data["recommendations"][0]["product_id"],
            self.product.id,
        )
        sent_request = urlopen.call_args.args[0]
        self.assertEqual(
            sent_request.full_url,
            "https://api.groq.com/openai/v1/chat/completions",
        )
        self.assertEqual(sent_request.get_header("Authorization"), "Bearer test-key")
        request_payload = json.loads(sent_request.data)
        self.assertEqual(request_payload["response_format"]["type"], "json_object")
        self.assertEqual(request_payload["messages"][0]["role"], "system")

    @override_settings(
        AI_TEXT_PROVIDER="groq",
        GROQ_API_KEY="",
        GROQ_MODEL="test-model",
    )
    @patch("apps.ai_features.providers.urllib.request.urlopen")
    def test_missing_groq_key_uses_explicit_catalog_fallback(self, urlopen):
        response = self.client.post(
            "/api/v1/ai/recommendations/",
            {"color": "Black"},
            format="json",
        )
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["provider_status"], "not_configured")
        self.assertTrue(response.data["fallback_used"])
        self.assertGreaterEqual(len(response.data["recommendations"]), 1)
        self.assertIn(
            self.product.id,
            [item["product_id"] for item in response.data["recommendations"]],
        )
        urlopen.assert_not_called()

    @override_settings(
        AI_TEXT_PROVIDER="groq",
        GROQ_API_KEY="test-key",
        GROQ_MODEL="test-model",
        GROQ_API_BASE_URL="https://user@untrusted.example/openai/v1",
    )
    @patch("apps.ai_features.providers.urllib.request.urlopen")
    def test_invalid_groq_endpoint_uses_catalog_fallback(self, urlopen):
        response = self.client.post(
            "/api/v1/ai/recommendations/",
            {"color": "Black"},
            format="json",
        )
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["provider_status"], "invalid_configuration")
        self.assertTrue(response.data["fallback_used"])
        urlopen.assert_not_called()

    @override_settings(
        AI_TEXT_PROVIDER="groq",
        GROQ_API_KEY="test-key",
        GROQ_MODEL="test-model",
        GROQ_API_BASE_URL="https://api.groq.com/openai/v1",
        GROQ_API_TIMEOUT_SECONDS=2,
        GROQ_API_MAX_RETRIES=1,
    )
    @patch("apps.ai_features.providers.time.sleep")
    @patch("apps.ai_features.providers.urllib.request.urlopen")
    def test_groq_retries_transient_provider_error(
        self,
        urlopen,
        sleep,
    ):
        urlopen.side_effect = [
            urllib.error.HTTPError(
                "https://api.groq.com/openai/v1/chat/completions",
                503,
                "Unavailable",
                {},
                None,
            ),
            self.response_with_output(
                json.dumps(
                    {
                        "recommendations": [
                            {
                                "product_id": self.product.id,
                                "explanation": "A suitable catalog option.",
                            }
                        ]
                    }
                )
            ),
        ]
        response = self.client.post(
            "/api/v1/ai/recommendations/",
            {"color": "Black"},
            format="json",
        )
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["provider_status"], "completed")
        self.assertFalse(response.data["fallback_used"])
        self.assertEqual(urlopen.call_count, 2)
        sleep.assert_called_once()

    @override_settings(
        AI_TEXT_PROVIDER="groq",
        GROQ_API_KEY="test-key",
        GROQ_MODEL="test-model",
        GROQ_API_BASE_URL="https://api.groq.com/openai/v1",
        GROQ_API_TIMEOUT_SECONDS=2,
        GROQ_API_MAX_RETRIES=1,
    )
    @patch("apps.ai_features.providers.urllib.request.urlopen")
    def test_groq_provider_error_falls_back_without_exposing_credentials(
        self,
        urlopen,
    ):
        urlopen.side_effect = urllib.error.HTTPError(
            "https://api.groq.com/openai/v1/chat/completions",
            401,
            "Unauthorized",
            {},
            None,
        )
        response = self.client.post(
            "/api/v1/ai/recommendations/",
            {"color": "Black"},
            format="json",
        )
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["provider_status"], "authentication_error")
        self.assertTrue(response.data["fallback_used"])
        self.assertNotIn("test-key", str(response.data))
        urlopen.assert_called_once()

    @override_settings(
        AI_TEXT_PROVIDER="groq",
        GROQ_API_KEY="test-key",
        GROQ_MODEL="test-model",
        GROQ_API_BASE_URL="https://api.groq.com/openai/v1",
        GROQ_API_TIMEOUT_SECONDS=2,
        GROQ_API_MAX_RETRIES=0,
    )
    @patch("apps.ai_features.providers.urllib.request.urlopen")
    def test_groq_cannot_inject_products_outside_catalog(self, urlopen):
        urlopen.return_value = self.response_with_output(
            json.dumps(
                {
                    "recommendations": [
                        {
                            "product_id": 999999,
                            "explanation": "Unsupported product.",
                        }
                    ]
                }
            )
        )
        response = self.client.post(
            "/api/v1/ai/recommendations/",
            {"color": "Black"},
            format="json",
        )
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["provider_status"], "invalid_response")
        self.assertTrue(response.data["fallback_used"])
        self.assertIn(
            self.product.id,
            [item["product_id"] for item in response.data["recommendations"]],
        )
