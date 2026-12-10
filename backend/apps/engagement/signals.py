from django.contrib.auth.models import User
from django.db.models import Sum
from django.db.models.signals import post_save, pre_save
from django.dispatch import receiver

from apps.catalog.models import Product, ProductVariant
from apps.commerce.models import Order
from apps.payments.models import Payment
from apps.shipping.models import Shipment

from .models import Notification, ProductReview
from .services import (
    create_notification,
    create_staff_notification,
    release_coupon_usage,
)


@receiver(post_save, sender=User)
def notify_new_customer(sender, instance, created, **kwargs):
    if not created or instance.is_staff or not instance.is_active:
        return
    create_staff_notification(
        Notification.Type.SYSTEM,
        "New Customer Registration",
        "A new customer created an account.",
        action_url="/admin/customers",
        dedupe_key=f"customer-registered-{instance.id}",
    )


@receiver(pre_save, sender=Order)
def remember_order_status(sender, instance, **kwargs):
    instance._previous_status = (
        Order.objects.filter(pk=instance.pk).values_list("status", flat=True).first()
        if instance.pk
        else None
    )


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
        create_staff_notification(
            Notification.Type.ORDER,
            "New Order Received",
            f"Order {instance.order_number} was placed.",
            related_order=instance,
            action_url="/admin/orders",
            dedupe_key=f"admin-order-placed-{instance.id}",
        )
    else:
        previous_status = getattr(instance, "_previous_status", None)
        if previous_status and previous_status != instance.status:
            create_notification(
                instance.user,
                Notification.Type.ORDER,
                "Order status updated",
                f"Order {instance.order_number} is now {instance.status}.",
                related_order=instance,
                dedupe_key=f"order-status-{instance.id}-{instance.status}",
            )
            create_staff_notification(
                Notification.Type.ORDER,
                "Order Status Changed",
                f"Order {instance.order_number} is now {instance.status}.",
                related_order=instance,
                action_url="/admin/orders",
                dedupe_key=f"admin-order-status-{instance.id}-{instance.status}",
            )


@receiver(post_save, sender=ProductReview)
def notify_new_product_review(sender, instance, created, **kwargs):
    if not created:
        return
    profile = getattr(instance.user, "profile", None)
    customer_name = (profile.full_name if profile else "") or "A customer"
    create_staff_notification(
        Notification.Type.REVIEW,
        "New Product Review",
        f"{customer_name} submitted a {instance.rating}-star review for {instance.product.name}.",
        related_product=instance.product,
        related_review=instance,
        action_url=f"/admin/reviews?review={instance.id}",
        dedupe_key=f"admin-review-submitted-{instance.id}",
    )


def _notify_product_stock(product, previous_quantity):
    if (
        not product.stock_is_tracked
        or product.status != Product.Status.ACTIVE
        or product.variants.exists()
        or previous_quantity is None
    ):
        return
    quantity = product.stock_quantity
    action_url = f"/admin/products?product={product.id}"
    if quantity == 0 and previous_quantity > 0:
        create_staff_notification(
            Notification.Type.SYSTEM,
            "Product Out of Stock",
            f"{product.name} is no longer available.",
            related_product=product,
            action_url=action_url,
        )
    elif 0 < quantity <= 10 and (
        previous_quantity > 10 or previous_quantity == 0
    ):
        create_staff_notification(
            Notification.Type.SYSTEM,
            "Low Product Stock",
            f"{product.name} has {quantity} item(s) remaining.",
            related_product=product,
            action_url=action_url,
        )


@receiver(pre_save, sender=Product)
def remember_product_stock(sender, instance, **kwargs):
    instance._previous_stock_quantity = (
        Product.objects.filter(pk=instance.pk)
        .values_list("stock_quantity", flat=True)
        .first()
        if instance.pk
        else None
    )


@receiver(post_save, sender=Product)
def notify_product_stock(sender, instance, created, **kwargs):
    if not created:
        _notify_product_stock(
            instance,
            getattr(instance, "_previous_stock_quantity", None),
        )


def _active_variant_stock(product_id):
    return (
        ProductVariant.objects.filter(product_id=product_id, is_active=True)
        .aggregate(total=Sum("stock_quantity"))["total"]
        or 0
    )


@receiver(pre_save, sender=ProductVariant)
def remember_variant_stock(sender, instance, **kwargs):
    instance._previous_product_stock = (
        _active_variant_stock(instance.product_id)
        if instance.product_id
        else None
    )


@receiver(post_save, sender=ProductVariant)
def notify_variant_stock(sender, instance, created, **kwargs):
    previous_quantity = getattr(instance, "_previous_product_stock", None)
    if previous_quantity is None:
        return
    product = instance.product
    if product.status != Product.Status.ACTIVE:
        return
    quantity = _active_variant_stock(product.id)
    if quantity == 0 and previous_quantity > 0:
        create_staff_notification(
            Notification.Type.SYSTEM,
            "Product Out of Stock",
            f"{product.name} has no available variants.",
            related_product=product,
            action_url=f"/admin/products?product={product.id}",
        )
    elif 0 < quantity <= 10 and (
        previous_quantity > 10 or previous_quantity == 0
    ):
        create_staff_notification(
            Notification.Type.SYSTEM,
            "Low Product Stock",
            f"{product.name} has {quantity} item(s) remaining across its variants.",
            related_product=product,
            action_url=f"/admin/products?product={product.id}",
        )


@receiver(pre_save, sender=Payment)
def remember_payment_status(sender, instance, **kwargs):
    instance._previous_status = (
        Payment.objects.filter(pk=instance.pk).values_list("status", flat=True).first()
        if instance.pk
        else None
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
    previous_status = getattr(instance, "_previous_status", None)
    if instance.status == Payment.Status.FAILED and (
        created or previous_status != Payment.Status.FAILED
    ):
        create_staff_notification(
            Notification.Type.PAYMENT,
            "Payment Processing Failed",
            f"Payment for order {instance.order.order_number} failed.",
            related_order=instance.order,
            action_url="/admin/orders",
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
