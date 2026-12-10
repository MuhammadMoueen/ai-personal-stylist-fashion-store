from pathlib import Path

from django.conf import settings
from django.core.files import File
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction

from apps.catalog.models import Category, Collection, Product, ProductImage, ProductVariant


SAMPLE_NOTE = "DEVELOPMENT SAMPLE - Replace catalog details in admin before launch."
SIZES = ("S", "M", "L", "XL")
TRENDING_PRODUCTS = (
    {
        "name": "Yellow Plaid Oversized Shirt",
        "slug": "yellow-plaid-oversized-shirt",
        "sku": "TREND-YELLOW-PLAID",
        "image": "Yellow Plaid Oversized Shirt-900.webp",
        "color": "Yellow Plaid",
        "price": "3299.00",
    },
    {
        "name": "Purple and Black Plaid Flannel Shirt",
        "slug": "purple-and-black-plaid-flannel-shirt",
        "sku": "TREND-PURPLE-PLAID",
        "image": "Purple and Black Plaid Flannel Shirt-900.webp",
        "color": "Purple and Black Plaid",
        "price": "3499.00",
    },
    {
        "name": "Plaid Flannel Button-Up Shirt",
        "slug": "plaid-flannel-button-up-shirt",
        "sku": "TREND-PLAID-FLANNEL",
        "image": "Plaid Flannel Button-Up Shirt-900.webp",
        "color": "Navy and Cream Plaid",
        "price": "3699.00",
    },
    {
        "name": "Olive Green Utility Button-Up Shirt",
        "slug": "olive-green-utility-button-up-shirt",
        "sku": "TREND-OLIVE-UTILITY",
        "image": "Olive Green Utility Button-Up Shirt-900.webp",
        "color": "Olive Green",
        "price": "3899.00",
    },
    {
        "name": "Dusty Pink Button-Up Shirt",
        "slug": "dusty-pink-button-up-shirt",
        "sku": "TREND-DUSTY-PINK",
        "image": "Dusty Pink Button-Up Shirt-900.webp",
        "color": "Dusty Pink",
        "price": "3299.00",
    },
    {
        "name": "Denim Button-Down Shirt",
        "slug": "denim-button-down-shirt",
        "sku": "TREND-DENIM-BUTTON-DOWN",
        "image": "Denim Button-Down Shirt-900.webp",
        "color": "Indigo Denim",
        "price": "4199.00",
    },
    {
        "name": "Burgundy Plaid Rolled-Sleeve Shirt",
        "slug": "burgundy-plaid-rolled-sleeve-shirt",
        "sku": "TREND-BURGUNDY-PLAID",
        "image": "Burgundy Plaid Rolled-Sleeve Shirt-900.webp",
        "color": "Burgundy Plaid",
        "price": "3799.00",
    },
    {
        "name": "Black-and-White Plaid Flannel Shirt",
        "slug": "black-and-white-plaid-flannel-shirt",
        "sku": "TREND-BLACK-WHITE-PLAID",
        "image": "Black-and-White Plaid Flannel Shirt-900.webp",
        "color": "Black and White Plaid",
        "price": "3999.00",
    },
)


class Command(BaseCommand):
    help = "Create development-only sample products for the Trending Outfits collection."

    def add_arguments(self, parser):
        parser.add_argument(
            "--confirm-sample-data",
            action="store_true",
            help="Confirm that development sample prices and stock will be added.",
        )

    @transaction.atomic
    def handle(self, *args, **options):
        if not settings.DEBUG:
            raise CommandError("Sample outfit products can only be seeded when DEBUG is enabled.")
        if not options["confirm_sample_data"]:
            raise CommandError(
                "Pass --confirm-sample-data to add development-only catalog details."
            )

        category, _ = Category.objects.get_or_create(
            slug="shirts",
            defaults={"name": "Shirts", "is_active": True},
        )
        collection, _ = Collection.objects.get_or_create(
            slug="trending-outfits",
            defaults={
                "name": "Trending Outfits",
                "description": "Eight shirts selected for the Trending Outfits edit.",
                "is_active": True,
            },
        )
        asset_directory = (
            Path(settings.BASE_DIR).parent
            / "frontend"
            / "src"
            / "assets"
            / "images"
            / "home"
            / "Motions Outfit section"
        )
        missing_images = [
            item["image"]
            for item in TRENDING_PRODUCTS
            if not (asset_directory / item["image"]).is_file()
        ]
        if missing_images:
            raise CommandError(
                f"Missing outfit product image files: {', '.join(missing_images)}"
            )

        slug_by_sku = {item["sku"]: item["slug"] for item in TRENDING_PRODUCTS}
        conflicting_skus = [
            sku
            for sku, slug in slug_by_sku.items()
            if Product.objects.filter(sku=sku).exclude(slug=slug).exists()
        ]
        if conflicting_skus:
            raise CommandError(
                "Sample SKUs already belong to other products: "
                + ", ".join(conflicting_skus)
            )

        created_count = 0

        for item in TRENDING_PRODUCTS:
            product, created = Product.objects.get_or_create(
                slug=item["slug"],
                defaults={
                    "name": item["name"],
                    "description": (
                        f"{SAMPLE_NOTE} A versatile {item['color'].lower()} shirt "
                        "from the Trending Outfits test collection."
                    ),
                    "sku": item["sku"],
                    "regular_price": item["price"],
                    "category": category,
                    "colors": [item["color"]],
                    "sizes": list(SIZES),
                    "stock_quantity": len(SIZES) * 5,
                    "is_featured": False,
                    "status": Product.Status.ACTIVE,
                    "storefront_data": {
                        "department": "Tops",
                        "gender": ["Women"],
                        "tags": ["casual"],
                        "is_new_arrival": False,
                    },
                },
            )
            storefront_data = dict(product.storefront_data or {})
            storefront_data.setdefault("department", "Tops")
            storefront_data.setdefault("gender", ["Women"])
            storefront_data.setdefault("tags", ["casual"])
            if product.storefront_data != storefront_data:
                product.storefront_data = storefront_data
                product.save(update_fields=["storefront_data"])
            product.collections.add(collection)
            if created:
                created_count += 1

            if not product.images.exists():
                image_path = asset_directory / item["image"]
                with image_path.open("rb") as image_file:
                    ProductImage.objects.create(
                        product=product,
                        image=File(image_file, name=image_path.name),
                        alt_text=item["name"],
                        position=0,
                    )

            if (
                product.description.startswith(SAMPLE_NOTE)
                and not product.variants.exists()
            ):
                color = (product.colors or [item["color"]])[0]
                for size in product.sizes or SIZES:
                    ProductVariant.objects.create(
                        product=product,
                        size=size,
                        color=color,
                        sku=f"{product.sku}-{size}",
                        stock_quantity=5,
                    )

        self.stdout.write(
            self.style.SUCCESS(
                f"Trending Outfits sample data is ready: {created_count} new products; "
                f"{len(TRENDING_PRODUCTS)} products in the collection."
            )
        )
