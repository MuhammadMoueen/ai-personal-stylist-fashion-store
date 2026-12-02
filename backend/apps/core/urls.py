from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views import (
    AdminStoreSettingView,
    CMSBannerViewSet,
    CMSPageViewSet,
    HealthView,
    PublicStoreSettingView,
)

router = DefaultRouter()
router.register("cms/banners", CMSBannerViewSet, basename="cms-banner")
router.register("cms/pages", CMSPageViewSet, basename="cms-page")

urlpatterns = [
    path('health/', HealthView.as_view(), name='health'),
    path("cms/settings/public/", PublicStoreSettingView.as_view(), name="cms-settings-public"),
    path("admin/cms/settings/", AdminStoreSettingView.as_view(), name="cms-settings-admin"),
    path('', include('apps.accounts.urls')),
    path('', include('apps.catalog.urls')),
    path('', include('apps.commerce.urls')),
    path('', include('apps.ai_features.urls')),
    path('', include('apps.shipping.urls')),
    path('', include('apps.analytics.urls')),
    path('', include('apps.engagement.urls')),
]
urlpatterns += router.urls
