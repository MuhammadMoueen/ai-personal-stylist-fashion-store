from django.db.models.signals import post_save
from django.dispatch import receiver

from apps.commerce.models import Order
from apps.payments.models import Payment
from apps.shipping.models import Shipment

from .services import create_notification, release_coupon_usage


@receiver(post_save, sender=Order)
def notify_order_events(sender, instance, created, **kwargs):
    if created:
        create_notification(
            instance.user,
            "order",
            "Order placed",
            f"Your order {instance.order_number} was placed.",
            related_order=instance,
            dedupe_key=f"order-placed-{instance.id}",
        )
    else:
        create_notification(
            instance.user,
            "order",
            "Order status updated",
            f"Order {instance.order_number} is now {instance.status}.",
            related_order=instance,
            dedupe_key=f"order-status-{instance.id}-{instance.status}",
        )


@receiver(post_save, sender=Payment)
def notify_payment_events(sender, instance, created, **kwargs):
    if instance.status in {
        "Failed",
        "Cancelled",
    }:
        release_coupon_usage(instance.order)

    if instance.status in {"Paid", "Failed", "Cancelled", "Refunded"}:
        create_notification(
            instance.order.user,
            "payment",
            "Payment update",
            f"Payment for order {instance.order.order_number} is {instance.status}.",
            related_order=instance.order,
            dedupe_key=f"payment-status-{instance.id}-{instance.status}",
        )


@receiver(post_save, sender=Shipment)
def notify_shipment_events(sender, instance, created, **kwargs):
    if instance.status in {"Shipped", "In Transit", "Delivered", "Cancelled", "Returned"}:
        create_notification(
            instance.order.user,
            "shipping",
            "Shipment update",
            f"Shipment for order {instance.order.order_number} is {instance.status}.",
            related_order=instance.order,
            dedupe_key=f"shipment-status-{instance.id}-{instance.status}",
        )
