from django.db import migrations


def seed_local_shipping_method(apps, schema_editor):
    ShippingMethod = apps.get_model("shipping", "ShippingMethod")
    if not ShippingMethod.objects.filter(is_active=True).exists():
        ShippingMethod.objects.create(
            name="Standard Delivery",
            description="Local standard delivery",
            fee=250,
            estimated_delivery="3-5 business days",
            is_active=True,
            display_order=0,
            minimum_order_amount=0,
            free_shipping_threshold=None,
        )


def remove_seeded_shipping_method(apps, schema_editor):
    ShippingMethod = apps.get_model("shipping", "ShippingMethod")
    ShippingMethod.objects.filter(
        name="Standard Delivery",
        description="Local standard delivery",
    ).delete()


class Migration(migrations.Migration):
    dependencies = [
        ("shipping", "0001_initial"),
    ]

    operations = [
        migrations.RunPython(
            seed_local_shipping_method,
            remove_seeded_shipping_method,
        ),
    ]
