from django.urls import path
from rest_framework.routers import DefaultRouter

from .views import (
    AdminCustomerViewSet,
    AdminOrderViewSet,
    CartItemDetailView,
    CartItemView,
    CartView,
    CheckoutView,
    ClearCartView,
    OrderDetailView,
    OrderListView,
)

router = DefaultRouter()
router.register("admin/customers", AdminCustomerViewSet, basename="admin-customer")
router.register("admin/orders", AdminOrderViewSet, basename="admin-order")

urlpatterns = [
    path("cart/", CartView.as_view(), name="cart"),
    path("cart/items/", CartItemView.as_view(), name="cart-add"),
    path("cart/items/<int:item_id>/", CartItemDetailView.as_view(), name="cart-item"),
    path("cart/clear/", ClearCartView.as_view(), name="cart-clear"),
    path("orders/checkout/", CheckoutView.as_view(), name="order-checkout"),
    path("orders/", OrderListView.as_view(), name="order-list"),
    path("orders/<str:order_number>/", OrderDetailView.as_view(), name="order-detail"),
]

urlpatterns += router.urls
