from django.urls import path
from rest_framework.routers import DefaultRouter

from .views import (
    CouponValidateView,
    CouponViewSet,
    NewsletterSubscribeView,
    NewsletterSubscriptionAdminViewSet,
    NotificationPreferenceView,
    NotificationViewSet,
    ProductRatingSummaryView,
    ProductReviewViewSet,
)

router = DefaultRouter()
router.register("reviews", ProductReviewViewSet, basename="review")
router.register("admin/coupons", CouponViewSet, basename="admin-coupon")
router.register(
    "admin/newsletter/subscribers",
    NewsletterSubscriptionAdminViewSet,
    basename="admin-newsletter-subscriber",
)
router.register("notifications", NotificationViewSet, basename="notification")

urlpatterns = [
    path(
        "newsletter/subscribe/",
        NewsletterSubscribeView.as_view(),
        name="newsletter-subscribe",
    ),
    path(
        "products/<slug:slug>/rating-summary/",
        ProductRatingSummaryView.as_view(),
        name="product-rating-summary",
    ),
    path("coupons/validate/", CouponValidateView.as_view(), name="coupon-validate"),
    path(
        "notifications/preferences/",
        NotificationPreferenceView.as_view(),
        name="notification-preferences",
    ),
]
urlpatterns += router.urls
