from django.db import migrations


COLLECTIONS = [
    (
        "Winter Collection",
        "winter-collection",
        "Warm layers and timeless pieces for colder days.",
    ),
    (
        "Summer Collection",
        "summer-collection",
        "Lightweight styles for sunny days.",
    ),
    (
        "Ethnic Collection",
        "ethnic-collection",
        "Traditional elegance for every occasion.",
    ),
    (
        "Casual Collection",
        "casual-collection",
        "Everyday comfort with a modern look.",
    ),
]


def seed_storefront_collections(apps, schema_editor):
    Collection = apps.get_model("catalog", "Collection")
    database = schema_editor.connection.alias

    for name, slug, description in COLLECTIONS:
        if Collection.objects.using(database).filter(slug=slug).exists():
            continue
        if Collection.objects.using(database).filter(name=name).exists():
            continue
        Collection.objects.using(database).create(
            name=name,
            slug=slug,
            description=description,
            is_active=True,
        )


class Migration(migrations.Migration):
    dependencies = [
        ("catalog", "0003_remove_productvariant_unique_product_variant_option_and_more"),
    ]

    operations = [
        migrations.RunPython(seed_storefront_collections, migrations.RunPython.noop),
    ]
