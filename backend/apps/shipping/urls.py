from django.urls import path
from rest_framework.routers import DefaultRouter

from .views import (
    CustomerShipmentView,
    PublicShippingMethodViewSet,
    ShippingCalculateView,
    ShippingMethodViewSet,
    ShipmentViewSet,
)

admin_router = DefaultRouter()
admin_router.register("admin/shipping-methods", ShippingMethodViewSet, basename="admin-shipping-method")
admin_router.register("admin/shipments", ShipmentViewSet, basename="admin-shipment")

public_router = DefaultRouter()
public_router.register("shipping-methods", PublicShippingMethodViewSet, basename="shipping-method")

urlpatterns = [
    path("shipping/calculate/", ShippingCalculateView.as_view(), name="shipping-calculate"),
    path(
        "orders/<str:order_number>/shipment/",
        CustomerShipmentView.as_view(),
        name="customer-shipment",
    ),
]
urlpatterns += public_router.urls
urlpatterns += admin_router.urls
