from contextlib import ExitStack
import hashlib
import json
import os
from io import StringIO
import tempfile
from pathlib import Path
from unittest import mock

from cloudinary.exceptions import NotFound
from django.contrib.auth.models import User
from django.core.files.base import ContentFile
from django.core.management import CommandError, call_command
from django.test import SimpleTestCase, TestCase
from django.test.utils import override_settings
from django.urls import reverse
from rest_framework.test import APITestCase

from .models import CMSBanner, CMSPage, StoreSetting


class FoundationEndpointTests(TestCase):
    def test_root_health_endpoint(self):
        response = self.client.get("/")

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["status"], "ok")
        self.assertEqual(response.json()["service"], "AI Fashion API")

    def test_standalone_health_endpoint(self):
        response = self.client.get("/health/")

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["status"], "ok")
        self.assertEqual(response.json()["service"], "AI Fashion API")

    def test_health_endpoint(self):
        response = self.client.get(reverse("health"))

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["status"], "ok")
        self.assertEqual(response.json()["api_version"], "v1")

    def test_api_not_found_uses_json_error_response(self):
        response = self.client.get("/api/v1/does-not-exist/")

        self.assertEqual(response.status_code, 404)
        self.assertEqual(response.json()["error"]["code"], "not_found")

    def test_swagger_documentation_endpoint(self):
        response = self.client.get(reverse("swagger-ui"))

        self.assertEqual(response.status_code, 200)

    def test_api_schema_endpoint(self):
        response = self.client.get(
            reverse("schema"),
            HTTP_ACCEPT="application/vnd.oai.openapi+json",
        )

        self.assertEqual(response.status_code, 200)
        self.assertIn("openapi", json.loads(response.content))

    @override_settings(ALLOWED_HOSTS=["testserver"], DEBUG=False)
    def test_unlisted_host_is_rejected(self):
        response = self.client.get("/", HTTP_HOST="unlisted.example")

        self.assertEqual(response.status_code, 400)


class ProductionCorsTests(SimpleTestCase):
    production_origins = (
        "https://aifashion.live",
        "https://www.aifashion.live",
    )
    preflight_paths = (
        "/api/v1/auth/status/",
        "/api/v1/products/",
        "/api/v1/collections/",
    )

    @override_settings(
        CORS_ALLOWED_ORIGINS=[
            "https://aifashion.live",
            "https://www.aifashion.live",
        ],
        CORS_ALLOW_CREDENTIALS=True,
        CSRF_TRUSTED_ORIGINS=[
            "https://aifashion.live",
            "https://www.aifashion.live",
        ],
    )
    def test_production_frontend_origin_can_preflight_api_routes(self):
        for origin in self.production_origins:
            for path in self.preflight_paths:
                with self.subTest(origin=origin, path=path):
                    response = self.client.options(
                        path,
                        HTTP_ORIGIN=origin,
                        HTTP_ACCESS_CONTROL_REQUEST_METHOD="GET",
                        HTTP_ACCESS_CONTROL_REQUEST_HEADERS="content-type,x-csrftoken",
                    )

                    self.assertEqual(response.status_code, 200)
                    self.assertEqual(
                        response["Access-Control-Allow-Origin"],
                        origin,
                    )
                    self.assertEqual(
                        response["Access-Control-Allow-Credentials"],
                        "true",
                    )
                    self.assertIn("GET", response["Access-Control-Allow-Methods"])
                    allowed_headers = {
                        header.strip().lower()
                        for header in response["Access-Control-Allow-Headers"].split(",")
                    }
                    self.assertTrue(
                        {"content-type", "x-csrftoken"}.issubset(allowed_headers)
                    )

    @override_settings(
        CORS_ALLOWED_ORIGINS=[
            "https://aifashion.live",
            "https://www.aifashion.live",
        ],
        CORS_ALLOW_CREDENTIALS=True,
    )
    def test_preflight_does_not_allow_an_unlisted_origin(self):
        response = self.client.options(
            "/api/v1/products/",
            HTTP_ORIGIN="https://unlisted.example",
            HTTP_ACCESS_CONTROL_REQUEST_METHOD="GET",
        )

        self.assertNotIn("Access-Control-Allow-Origin", response)


class NeonFixtureImportTests(TestCase):
    def test_fixture_import_maps_collections_and_is_idempotent(self):
        from apps.catalog.models import Category, Collection, Product
        from apps.core.management.commands.neon_data import (
            Command,
            fixture_manifest_from_items,
        )

        Product.objects.all().delete()
        Category.objects.all().delete()

        collection_names = (
            ("Winter Collection", "winter-collection"),
            ("Summer Collection", "summer-collection"),
            ("Ethnic Collection", "ethnic-collection"),
            ("Casual Collection", "casual-collection"),
            ("Trending Collection", "trending-collection"),
        )
        fixture_items = [
            {
                "model": "catalog.collection",
                "pk": source_pk,
                "fields": {
                    "name": name,
                    "slug": slug,
                    "description": f"{name} description",
                    "banner": "",
                    "is_active": True,
                    "created_at": "2024-01-01T00:00:00Z",
                    "updated_at": "2024-01-01T00:00:00Z",
                },
            }
            for source_pk, (name, slug) in zip(
                (101, 102, 103, 104, 105),
                collection_names,
            )
        ]
        fixture_items.extend(
            [
                {
                    "model": "catalog.category",
                    "pk": 301,
                    "fields": {
                        "name": "Fixture Category",
                        "slug": "fixture-category",
                        "description": "",
                        "image": "",
                        "is_active": True,
                        "created_at": "2024-01-01T00:00:00Z",
                        "updated_at": "2024-01-01T00:00:00Z",
                    },
                },
                {
                    "model": "catalog.product",
                    "pk": 201,
                    "fields": {
                        "name": "Fixture Product",
                        "slug": "fixture-product",
                        "legacy_id": "fixture-product",
                        "description": "Fixture product description",
                        "sku": "FIXTURE-PRODUCT-001",
                        "regular_price": "100.00",
                        "sale_price": None,
                        "category": 301,
                        "colors": ["Black"],
                        "sizes": ["M"],
                        "stock_quantity": 2,
                        "stock_is_tracked": True,
                        "is_featured": False,
                        "featured_position": 100,
                        "storefront_data": {},
                        "status": "active",
                        "created_at": "2024-01-01T00:00:00Z",
                        "updated_at": "2024-01-01T00:00:00Z",
                    },
                },
                {
                    "model": "catalog.productimage",
                    "pk": 401,
                    "fields": {
                        "product": 201,
                        "image": "catalog/products/fixture.webp",
                        "alt_text": "Fixture product",
                        "position": 0,
                    },
                },
                {
                    "model": "catalog.productvariant",
                    "pk": 501,
                    "fields": {
                        "product": 201,
                        "image": 401,
                        "size": "M",
                        "color": "Black",
                        "sku": "FIXTURE-PRODUCT-001-M-BLACK",
                        "stock_quantity": 2,
                        "additional_price": "0.00",
                        "is_active": True,
                    },
                },
            ]
        )
        through_model = Product.collections.through
        fixture_items.append(
            {
                "model": through_model._meta.label_lower,
                "pk": 601,
                "fields": {
                    field.name: (
                        201 if field.remote_field.model == Product else 101
                    )
                    for field in through_model._meta.concrete_fields
                    if not field.primary_key
                },
            }
        )
        manifest = fixture_manifest_from_items(fixture_items)

        with tempfile.TemporaryDirectory() as temporary_directory:
            fixture_path = Path(temporary_directory) / "fixture.json"
            fixture_path.write_text(json.dumps(fixture_items), encoding="utf-8")
            command = Command()
            command.stdout = StringIO()

            command.import_fixture_into_database(
                fixture_path,
                manifest,
                using="default",
            )
            imported_product = Product.objects.get(sku="FIXTURE-PRODUCT-001")
            self.assertEqual(
                imported_product.collections.get().slug,
                "winter-collection",
            )
            image = imported_product.images.get()
            variant = imported_product.variants.get()
            self.assertEqual(image.image.name, "catalog/products/fixture.webp")
            self.assertEqual(variant.image_id, image.pk)
            self.assertEqual(Collection.objects.count(), 5)

            command.import_fixture_into_database(
                fixture_path,
                manifest,
                using="default",
            )

            self.assertEqual(Product.objects.count(), 1)
            self.assertEqual(imported_product.images.count(), 1)
            self.assertEqual(imported_product.variants.count(), 1)
            self.assertEqual(Collection.objects.count(), 5)


class CloudinaryMediaCommandTests(TestCase):
    def cloudinary_settings(self, media_root=None):
        context = ExitStack()
        context.enter_context(
            mock.patch.dict(
                os.environ,
                {
                    "CLOUDINARY_CLOUD_NAME": "test-cloud",
                    "CLOUDINARY_API_KEY": "test-key",
                    "CLOUDINARY_API_SECRET": "test-secret",
                },
            )
        )
        settings = {
            "MEDIA_URL": "/media/",
            "CLOUDINARY_STORAGE": {
                "CLOUD_NAME": "test-cloud",
                "API_KEY": "test-key",
                "API_SECRET": "test-secret",
                "PREFIX": "media",
            },
            "STORAGES": {
                "default": {
                    "BACKEND": "apps.core.storage.ProjectMediaCloudinaryStorage",
                },
                "staticfiles": {
                    "BACKEND": "django.contrib.staticfiles.storage.StaticFilesStorage",
                },
            },
        }
        if media_root is not None:
            settings["MEDIA_ROOT"] = media_root
        context.enter_context(override_settings(**settings))
        return context

    def test_dry_run_counts_images_without_cloudinary_requests(self):
        with tempfile.TemporaryDirectory() as temporary_directory:
            media_root = Path(temporary_directory)
            image = media_root / "catalog" / "products" / "item.webp"
            image.parent.mkdir(parents=True)
            image.write_bytes(b"image bytes")
            output = StringIO()

            with self.cloudinary_settings(media_root):
                with mock.patch("cloudinary.api.resource") as resource:
                    with mock.patch("cloudinary.uploader.upload") as upload:
                        call_command(
                            "cloudinary_media",
                            "upload",
                            dry_run=True,
                            stdout=output,
                        )

            resource.assert_not_called()
            upload.assert_not_called()
            self.assertIn("found 1 image file(s)", output.getvalue())

    def test_storage_delete_normalizes_legacy_media_names(self):
        with self.cloudinary_settings():
            from .storage import ProjectMediaCloudinaryStorage

            with mock.patch(
                "cloudinary.uploader.destroy",
                return_value={"result": "ok"},
            ) as destroy:
                storage = ProjectMediaCloudinaryStorage()
                deleted = storage.delete("catalog/products/item.webp")

        self.assertTrue(deleted)
        destroy.assert_called_once_with(
            "media/catalog/products/item",
            invalidate=True,
            resource_type="image",
        )
        self.assertEqual(
            storage.url("catalog/products/item.webp"),
            "https://res.cloudinary.com/test-cloud/image/upload/"
            "v1/media/catalog/products/item.webp",
        )

    def test_storage_upload_and_open_use_cloudinary(self):
        with self.cloudinary_settings():
            from .storage import ProjectMediaCloudinaryStorage

            storage = ProjectMediaCloudinaryStorage()
            public_id = "media/catalog/products/item"
            with mock.patch(
                "cloudinary_storage.storage.cloudinary.uploader.upload",
                return_value={"public_id": public_id},
            ) as upload:
                stored_name = storage.save(
                    "catalog/products/item.webp",
                    ContentFile(b"image bytes"),
                )

            self.assertEqual(stored_name, public_id)
            self.assertEqual(
                upload.call_args.kwargs["folder"],
                "media/catalog/products",
            )
            response = mock.Mock(status_code=200, content=b"image bytes")
            with mock.patch(
                "cloudinary_storage.storage.requests.get",
                return_value=response,
            ) as get:
                with storage.open("catalog/products/item.webp") as image_file:
                    self.assertEqual(image_file.read(), b"image bytes")

            get.assert_called_once_with(
                "https://res.cloudinary.com/test-cloud/image/upload/"
                "v1/media/catalog/products/item.webp"
            )

    def test_upload_preserves_asset_id_and_refuses_to_overwrite(self):
        with tempfile.TemporaryDirectory() as temporary_directory:
            media_root = Path(temporary_directory)
            image = media_root / "catalog" / "products" / "item.webp"
            image.parent.mkdir(parents=True)
            content = b"image bytes"
            image.write_bytes(content)
            public_id = "media/catalog/products/item"
            remote_resource = {
                "public_id": public_id,
                "bytes": len(content),
                "etag": hashlib.md5(content).hexdigest(),
            }

            with self.cloudinary_settings(media_root):
                with mock.patch(
                    "cloudinary.api.resource",
                    side_effect=NotFound("missing"),
                ) as resource:
                    with mock.patch(
                        "cloudinary.uploader.upload",
                        return_value=remote_resource,
                    ) as upload:
                        call_command("cloudinary_media", "upload", stdout=mock.Mock())

            resource.assert_called_once_with(public_id, resource_type="image")
            self.assertEqual(upload.call_args.kwargs["public_id"], public_id)
            self.assertFalse(upload.call_args.kwargs["overwrite"])
            self.assertEqual(upload.call_args.kwargs["tags"], "media")

            conflicting_resource = {
                **remote_resource,
                "etag": "different-content",
            }
            with self.cloudinary_settings(media_root):
                with mock.patch(
                    "cloudinary.api.resource",
                    return_value=conflicting_resource,
                ):
                    with mock.patch("cloudinary.uploader.upload") as upload:
                        with self.assertRaises(CommandError):
                            call_command(
                                "cloudinary_media",
                                "upload",
                                stdout=mock.Mock(),
                            )
            upload.assert_not_called()


class CMSEndpointTests(APITestCase):
    def setUp(self):
        self.customer = User.objects.create_user(
            username="customer@example.com",
            password="StrongPass!482",
        )
        self.admin = User.objects.create_superuser(
            username="admin@example.com",
            password="StrongPass!482",
        )

    def test_public_cms_hides_draft_and_draft_page_detail(self):
        published = CMSPage.objects.create(
            title="Privacy Policy",
            slug="privacy-policy",
            body="Policy text",
            status=CMSPage.Status.PUBLISHED,
        )
        CMSPage.objects.create(
            title="Draft Page",
            slug="draft-page",
            body="Draft text",
            status=CMSPage.Status.DRAFT,
        )
        list_response = self.client.get("/api/v1/cms/pages/")
        self.assertEqual(list_response.status_code, 200)
        slugs = [item["slug"] for item in list_response.data["results"]]
        self.assertIn("privacy-policy", slugs)
        self.assertNotIn("draft-page", slugs)

        detail = self.client.get("/api/v1/cms/pages/privacy-policy/")
        self.assertEqual(detail.status_code, 200)
        published.refresh_from_db()
        self.assertEqual(published.views, 1)

    def test_admin_cms_and_settings_permissions(self):
        customer_settings = self.client.get("/api/v1/admin/cms/settings/")
        self.assertEqual(customer_settings.status_code, 403)

        self.client.force_authenticate(self.admin)
        update = self.client.put(
            "/api/v1/admin/cms/settings/",
            {"values": {"store_name": "AI Fashion"}},
            format="json",
        )
        self.assertEqual(update.status_code, 200)
        setting = StoreSetting.objects.get(singleton_key="default")
        self.assertEqual(setting.values["store_name"], "AI Fashion")

        rejected = self.client.put(
            "/api/v1/admin/cms/settings/",
            {"values": {"api_keys": {"provider": "secret"}}},
            format="json",
        )
        self.assertEqual(rejected.status_code, 400)

    def test_admin_banner_requires_admin_but_public_filters_drafts(self):
        banner = CMSBanner.objects.create(
            title="Campaign",
            description="Campaign description",
            image="cms/banners/campaign.png",
            status=CMSBanner.Status.ACTIVE,
        )
        CMSBanner.objects.create(
            title="Draft",
            description="Draft description",
            image="cms/banners/draft.png",
            status=CMSBanner.Status.DRAFT,
        )
        public = self.client.get("/api/v1/cms/banners/")
        self.assertEqual(public.status_code, 200)
        titles = [item["title"] for item in public.data["results"]]
        self.assertIn("Campaign", titles)
        self.assertNotIn("Draft", titles)

        customer_create = self.client.post(
            "/api/v1/cms/banners/",
            {
                "title": "Blocked",
                "description": "Blocked",
                "placement": "Home Hero",
                "image": "cms/banners/blocked.png",
                "status": "Draft",
            },
            format="json",
        )
        self.assertIn(customer_create.status_code, {401, 403})
