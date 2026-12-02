from django.contrib import admin

from .models import (
    Coupon,
    CouponUsage,
    Notification,
    NotificationPreference,
    NewsletterSubscription,
    ProductReview,
    ReviewImage,
)

@admin.register(NewsletterSubscription)
class NewsletterSubscriptionAdmin(admin.ModelAdmin):
    list_display = ("email", "is_active", "subscribed_at")
    list_filter = ("is_active", "subscribed_at")
    search_fields = ("email",)
    readonly_fields = ("subscribed_at",)


@admin.register(ProductReview)
class ProductReviewAdmin(admin.ModelAdmin):
    list_display = ("product", "user", "rating", "status", "verified_purchase", "created_at")
    list_filter = ("status", "rating", "verified_purchase")
    search_fields = ("title", "text", "user__username", "product__name")


@admin.register(Coupon)
class CouponAdmin(admin.ModelAdmin):
    list_display = ("code", "discount_type", "discount_value", "is_active", "total_usage_count", "expiry_date")
    list_filter = ("discount_type", "is_active")
    search_fields = ("code", "description")


@admin.register(Notification)
class NotificationAdmin(admin.ModelAdmin):
    list_display = ("recipient", "notification_type", "title", "is_read", "created_at")
    list_filter = ("notification_type", "is_read")


@admin.register(CouponUsage)
class CouponUsageAdmin(admin.ModelAdmin):
    list_display = ("coupon", "user", "order", "discount_amount", "used_at")
    list_filter = ("coupon", "used_at")
    search_fields = ("coupon__code", "user__username", "order__order_number")


@admin.register(NotificationPreference)
class NotificationPreferenceAdmin(admin.ModelAdmin):
    list_display = ("user", "order_updates", "payment_updates", "shipping_updates")
    search_fields = ("user__username", "user__email")
