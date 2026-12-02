from django.urls import path
from rest_framework.routers import DefaultRouter

from .views import CategoryViewSet, CollectionViewSet, ProductImageUploadView, ProductViewSet

router = DefaultRouter()
router.register("products", ProductViewSet, basename="product")
router.register("categories", CategoryViewSet, basename="category")
router.register("collections", CollectionViewSet, basename="collection")

urlpatterns = [
    path("products/<slug:slug>/images/", ProductImageUploadView.as_view(), name="product-image-upload"),
]
urlpatterns += router.urls
