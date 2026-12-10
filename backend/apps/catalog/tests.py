from io import BytesIO, StringIO
from importlib import import_module
from tempfile import TemporaryDirectory
from types import SimpleNamespace
from unittest import mock

from django.contrib.auth.models import User
from django.core.management import call_command
from django.core.exceptions import ValidationError
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import SimpleTestCase, override_settings
from PIL import Image
from rest_framework.test import APITestCase

from .models import (
    Category,
    Collection,
    Product,
    ProductImage,
    ProductVariant,
    validate_catalog_image,
)


def uploaded_image(name="test.jpg"):
    stream = BytesIO()
    Image.new("RGB", (12, 12), "white").save(stream, "JPEG")
    return SimpleUploadedFile(name, stream.getvalue(), content_type="image/jpeg")


class CatalogMigrationSafetyTests(SimpleTestCase):
    def test_postgres_migration_skips_in_transaction_product_import(self):
        migration = import_module(
            "apps.catalog.migrations."
            "0005_product_featured_position_product_legacy_id_and_more"
        )
        historical_apps = mock.Mock()
        schema_editor = SimpleNamespace(
            connection=SimpleNamespace(vendor="postgresql")
        )

        migration.import_storefront_products(historical_apps, schema_editor)

        historical_apps.get_model.assert_not_called()


class CatalogAPITests(APITestCase):
    def setUp(self):
        self.admin = User.objects.create_superuser(
            username="admin@example.com",
            email="admin@example.com",
            password="StrongPass!482",
        )
        self.category = Category.objects.create(name="Men", is_active=True)
        self.collection = Collection.objects.create(name="Test Collection", is_active=True)
        self.product = Product.objects.create(
            name="Cotton Shirt",
            sku="AF-SHIRT-001",
            regular_price="2999",
            sale_price="2499",
            category=self.category,
            colors=["White", "Navy"],
            sizes=["M", "L"],
            stock_quantity=10,
            is_featured=True,
            status=Product.Status.ACTIVE,
        )
        self.product.collections.add(self.collection)

    def test_gender_and_category_alias_filters(self):
        men_polo = Product.objects.create(
            name="Men's Cotton T-Shirt",
            sku="AF-MEN-TSHIRT-001",
            regular_price="1999",
            category=self.category,
            stock_quantity=5,
            status=Product.Status.ACTIVE,
            storefront_data={"gender": ["Men"], "department": "Tops"},
        )
        women_shirt = Product.objects.create(
            name="Women's Cotton Shirt",
            sku="AF-WOMEN-SHIRT-001",
            regular_price="2499",
            category=self.category,
            stock_quantity=5,
            status=Product.Status.ACTIVE,
            storefront_data={"gender": ["Women"], "department": "Tops"},
        )

        men_response = self.client.get(
            "/api/v1/products/",
            {"category": "Men's T-Shirts"},
        )
        men_ids = [item["id"] for item in men_response.data["results"]]
        self.assertIn(men_polo.id, men_ids)
        self.assertNotIn(women_shirt.id, men_ids)

        women_response = self.client.get(
            "/api/v1/products/",
            {"category": "Women's Shirts"},
        )
        women_ids = [item["id"] for item in women_response.data["results"]]
        self.assertIn(women_shirt.id, women_ids)
        self.assertNotIn(men_polo.id, women_ids)

    def test_public_customer_product_filtering(self):
        response = self.client.get(
            "/api/v1/products/",
            {"search": "Cotton", "category": "Men", "collection": "Test Collection",
             "min_price": "2000", "max_price": "3000", "size": "M",
             "color": "Navy", "featured": "true"},
        )
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["count"], 1)

        draft = Product.objects.create(
            name="Draft Shirt",
            sku="AF-DRAFT-1",
            regular_price="500",
            status=Product.Status.DRAFT,
        )
        public = self.client.get("/api/v1/products/")
        ids = [item["id"] for item in public.data["results"]]
        self.assertNotIn(draft.id, ids)

    def test_collection_products_can_be_managed_without_deleting_products(self):
        self.client.force_authenticate(self.admin)
        response = self.client.post(
            "/api/v1/collections/",
            {
                "name": "Winter Collection Test",
                "description": "Warm pieces for cold weather.",
                "is_active": True,
                "product_ids": [self.product.id],
            },
            format="json",
        )
        self.assertEqual(response.status_code, 201, response.data)
        collection_slug = response.data["slug"]
        self.assertEqual(response.data["product_ids"], [self.product.id])

        self.client.force_authenticate(None)
        assigned_products = self.client.get(
            "/api/v1/products/",
            {"collection": collection_slug},
        )
        self.assertEqual(assigned_products.status_code, 200)
        self.assertEqual(assigned_products.data["count"], 1)

        self.client.force_authenticate(self.admin)
        removed = self.client.patch(
            f"/api/v1/collections/{collection_slug}/",
            {"product_ids": []},
            format="json",
        )
        self.assertEqual(removed.status_code, 200, removed.data)
        self.assertEqual(removed.data["product_ids"], [])
        self.assertTrue(Product.objects.filter(pk=self.product.pk).exists())
        self.assertFalse(self.product.collections.filter(slug=collection_slug).exists())

    def test_collection_banner_and_products_accept_multipart_updates(self):
        self.client.force_authenticate(self.admin)
        collection = Collection.objects.create(name="Banner Test")
        collection.products.add(self.product)
        response = self.client.patch(
            f"/api/v1/collections/{collection.slug}/",
            {
                "name": collection.name,
                "description": "Updated banner collection.",
                "is_active": "true",
                "product_ids": "",
                "banner": uploaded_image("collection.jpg"),
            },
            format="multipart",
        )
        self.assertEqual(response.status_code, 200, response.data)
        self.assertEqual(response.data["product_ids"], [])
        self.assertTrue(response.data["banner"])

    def test_admin_product_crud_and_image_upload(self):
        self.client.force_authenticate(self.admin)
        response = self.client.post(
            "/api/v1/products/",
            {
                "name": "Leather Belt",
                "sku": "AF-BELT-001",
                "regular_price": "1999",
                "category": self.category.id,
                "collections": [self.collection.id],
                "colors": ["Brown"],
                "sizes": ["M"],
                "stock_quantity": 5,
                "is_featured": False,
                "status": "active",
            },
            format="json",
        )
        self.assertEqual(response.status_code, 201)
        product_id = response.data["id"]
        self.assertTrue(
            Product.objects.get(pk=product_id)
            .collections.filter(pk=self.collection.id)
            .exists()
        )

        image_response = self.client.post(
            f"/api/v1/products/{response.data['slug']}/images/",
            {"image": uploaded_image(), "alt_text": "Leather belt"},
            format="multipart",
        )
        self.assertEqual(image_response.status_code, 201)

        delete_response = self.client.delete(f"/api/v1/products/{response.data['slug']}/")
        self.assertEqual(delete_response.status_code, 204)

        self.assertFalse(Product.objects.filter(pk=product_id).exists())

    def test_imported_storefront_products_keep_legacy_ids_images_and_feature_order(self):
        response = self.client.get(
            "/api/v1/products/",
            {"legacy_id": "cotton-jacket"},
        )
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["count"], 1)
        product = response.data["results"][0]
        self.assertEqual(product["legacy_id"], "cotton-jacket")
        self.assertEqual(product["slug"], "classic-suede-jacket")
        self.assertEqual(product["regular_price"], "9999.00")
        self.assertEqual(product["effective_price"], "7999.00")
        self.assertEqual(len(product["images"]), 4)
        self.assertFalse(product["stock_is_tracked"])
        self.assertEqual(product["storefront_data"]["related_product_ids"][0], "basic-hoodie")

        featured = self.client.get(
            "/api/v1/products/",
            {"featured": "true", "ordering": "featured_position"},
        )
        legacy_featured = [
            item["legacy_id"]
            for item in featured.data["results"]
            if item["legacy_id"]
        ]
        self.assertEqual(
            legacy_featured,
            [
                "cotton-jacket",
                "embroidered-kurta",
                "premium-polo-shirt",
                "luxury-festive-dress",
                "basic-hoodie",
                "classic-white-sneakers",
            ],
        )

    def test_product_image_upload_rejects_non_admin_and_unsupported_content_type(self):
        image_bytes = uploaded_image().read()
        customer = User.objects.create_user(
            username="customer@example.com",
            email="customer@example.com",
            password="StrongPass!482",
        )
        self.client.force_authenticate(customer)
        denied = self.client.post(
            f"/api/v1/products/{self.product.slug}/images/",
            {"image": SimpleUploadedFile("shirt.jpg", image_bytes, "image/jpeg")},
            format="multipart",
        )
        self.assertEqual(denied.status_code, 403)

        unsupported_stream = BytesIO()
        Image.new("RGB", (12, 12), "white").save(unsupported_stream, format="GIF")
        self.client.force_authenticate(self.admin)
        rejected = self.client.post(
            f"/api/v1/products/{self.product.slug}/images/",
            {
                "image": SimpleUploadedFile(
                    "shirt.gif", unsupported_stream.getvalue(), "image/gif"
                )
            },
            format="multipart",
        )
        self.assertEqual(rejected.status_code, 400)
        self.assertFalse(ProductImage.objects.filter(product=self.product).exists())

    def test_catalog_image_validator_rejects_files_over_five_megabytes(self):
        oversized_image = SimpleUploadedFile(
            "large.jpg",
            b"x" * (5 * 1024 * 1024 + 1),
            content_type="image/jpeg",
        )
        with self.assertRaisesRegex(ValidationError, "5 MB"):
            validate_catalog_image(oversized_image)

    def test_customer_cannot_create_product(self):
        customer = User.objects.create_user(
            username="customer@example.com",
            email="customer@example.com",
            password="StrongPass!482",
        )
        self.client.force_authenticate(customer)
        response = self.client.post(
            "/api/v1/products/",
            {"name": "Forbidden", "sku": "FORBIDDEN", "regular_price": "100"},
            format="json",
        )
        self.assertEqual(response.status_code, 403)

    def test_variant_updates_preserve_ids_and_link_owned_images(self):
        image = ProductImage.objects.create(
            product=self.product,
            image="catalog/navy-shirt.webp",
            alt_text="Navy shirt",
        )
        variant = ProductVariant.objects.create(
            product=self.product,
            size="M",
            color="Navy",
            sku="AF-SHIRT-NAVY-M",
            stock_quantity=4,
        )
        self.client.force_authenticate(self.admin)

        updated = self.client.put(
            f"/api/v1/products/{self.product.slug}/",
            {
                "name": self.product.name,
                "sku": self.product.sku,
                "regular_price": "2999",
                "sale_price": "2499",
                "category": self.category.id,
                "collections": [self.collection.id],
                "colors": ["Navy"],
                "sizes": ["M"],
                "stock_quantity": 10,
                "is_featured": True,
                "status": "active",
                "variants": [
                    {
                        "id": variant.id,
                        "size": "M",
                        "color": "Navy",
                        "sku": "AF-SHIRT-NAVY-M",
                        "stock_quantity": 4,
                        "additional_price": "250",
                        "is_active": True,
                        "image_id": image.id,
                    }
                ],
            },
            format="json",
        )

        self.assertEqual(updated.status_code, 200, updated.data)
        variant.refresh_from_db()
        self.assertEqual(variant.pk, updated.data["variants"][0]["id"])
        self.assertEqual(variant.additional_price, 250)
        self.assertEqual(variant.image_id, image.id)
        self.assertEqual(updated.data["variants"][0]["image"]["id"], image.id)

        removed = self.client.put(
            f"/api/v1/products/{self.product.slug}/",
            {
                "name": self.product.name,
                "sku": self.product.sku,
                "regular_price": "2999",
                "sale_price": "2499",
                "category": self.category.id,
                "collections": [self.collection.id],
                "colors": ["Navy"],
                "sizes": ["M"],
                "stock_quantity": 10,
                "is_featured": True,
                "status": "active",
                "variants": [],
            },
            format="json",
        )

        self.assertEqual(removed.status_code, 200)
        variant.refresh_from_db()
        self.assertFalse(variant.is_active)

    def test_trending_outfit_seed_is_idempotent_and_uses_catalog_api(self):
        with TemporaryDirectory() as media_root:
            with override_settings(MEDIA_ROOT=media_root, DEBUG=True):
                call_command(
                    "seed_trending_outfits",
                    confirm_sample_data=True,
                    stdout=StringIO(),
                )
                self.assertEqual(
                    Product.objects.filter(
                        collections__slug="trending-outfits"
                    ).count(),
                    8,
                )
                self.assertEqual(
                    ProductImage.objects.filter(
                        product__collections__slug="trending-outfits"
                    ).count(),
                    8,
                )
                self.assertEqual(
                    ProductVariant.objects.filter(
                        product__collections__slug="trending-outfits",
                        is_active=True,
                    ).count(),
                    32,
                )

                call_command(
                    "seed_trending_outfits",
                    confirm_sample_data=True,
                    stdout=StringIO(),
                )

        self.assertEqual(
            Product.objects.filter(collections__slug="trending-outfits").count(),
            8,
        )
        response = self.client.get(
            "/api/v1/products/",
            {"collection": "trending-outfits"},
        )
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["count"], 8)
