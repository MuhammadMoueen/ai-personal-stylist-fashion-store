from decimal import Decimal, ROUND_HALF_UP

from django.utils import timezone

from django.contrib.auth.models import User

from .models import Coupon, CouponUsage, Notification, NotificationPreference


def calculate_coupon_discount(coupon, subtotal, cart_items=None, user=None):
    now = timezone.now()
    if not coupon.is_active:
        return None, "Coupon is inactive."
    if now < coupon.start_date:
        return None, "Coupon is not yet active."
    if now > coupon.expiry_date:
        return None, "Coupon has expired."
    if subtotal < coupon.minimum_order_amount:
        return None, "Cart subtotal does not meet the coupon minimum."
    if coupon.usage_limit is not None and coupon.total_usage_count >= coupon.usage_limit:
        return None, "Coupon usage limit has been reached."
    if user is not None and coupon.per_customer_usage_limit is not None:
        user_usage = CouponUsage.objects.filter(coupon=coupon, user=user).count()
        if user_usage >= coupon.per_customer_usage_limit:
            return None, "You have reached this coupon's usage limit."

    eligible_subtotal = subtotal
    if coupon.applicable_products.exists() or coupon.applicable_categories.exists():
        if not cart_items:
            return None, "Coupon is not applicable to an empty cart."
        eligible_subtotal = Decimal("0")
        product_ids = set(coupon.applicable_products.values_list("id", flat=True))
        category_ids = set(coupon.applicable_categories.values_list("id", flat=True))
        for item in cart_items:
            product = item.product
            if product.id in product_ids or (
                product.category_id is not None
                and product.category_id in category_ids
            ):
                unit_price = product.effective_price
                if item.variant:
                    unit_price += item.variant.additional_price
                eligible_subtotal += unit_price * item.quantity

    if eligible_subtotal <= 0:
        return None, "Coupon is not applicable to the cart contents."

    if coupon.discount_type == Coupon.DiscountType.PERCENTAGE:
        discount = (
            eligible_subtotal * coupon.discount_value / Decimal("100")
        ).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
        if coupon.maximum_discount_amount is not None:
            discount = min(discount, coupon.maximum_discount_amount)
    else:
        discount = coupon.discount_value
    discount = min(discount, eligible_subtotal)
    if discount < 0:
        discount = Decimal("0")
    return discount, None


def create_notification(
    recipient,
    notification_type,
    title,
    message,
    *,
    related_order=None,
    related_product=None,
    related_review=None,
    action_url="",
    dedupe_key="",
):
    if not recipient or not recipient.is_active:
        return None
    try:
        preferences = recipient.notification_preferences
    except NotificationPreference.DoesNotExist:
        preferences = None
    if preferences:
        preference_map = {
            Notification.Type.ORDER: preferences.order_updates,
            Notification.Type.PAYMENT: preferences.payment_updates,
            Notification.Type.SHIPPING: preferences.shipping_updates,
            Notification.Type.PROMOTION: preferences.promotional_notifications,
            Notification.Type.REVIEW: preferences.review_notifications,
        }
        if notification_type in preference_map and not preference_map[notification_type]:
            return None
    values = {
        "notification_type": notification_type,
        "title": title,
        "message": message,
        "related_order": related_order,
        "related_product": related_product,
        "related_review": related_review,
        "action_url": action_url,
        "dedupe_key": dedupe_key,
    }
    if not dedupe_key:
        return Notification.objects.create(recipient=recipient, **values)

    notification, _ = Notification.objects.get_or_create(
        recipient=recipient,
        dedupe_key=dedupe_key,
        defaults=values,
    )
    return notification


def create_staff_notification(
    notification_type,
    title,
    message,
    *,
    related_order=None,
    related_product=None,
    related_review=None,
    action_url="",
    dedupe_key="",
):
    notifications = []
    staff_users = User.objects.filter(is_staff=True, is_active=True).only("id")
    for recipient in staff_users.iterator():
        notifications.append(
            create_notification(
                recipient,
                notification_type,
                title,
                message,
                related_order=related_order,
                related_product=related_product,
                related_review=related_review,
                action_url=action_url,
                dedupe_key=dedupe_key,
            )
        )
    return notifications


def release_coupon_usage(order):
    usage = getattr(order, "coupon_usage", None)
    if usage is None:
        return False

    coupon = usage.coupon
    usage.delete()
    coupon.total_usage_count = max(coupon.total_usage_count - 1, 0)
    coupon.save(update_fields=["total_usage_count", "updated_at"])
    return True
