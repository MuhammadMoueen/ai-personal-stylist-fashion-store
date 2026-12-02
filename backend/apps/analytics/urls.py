from django.urls import path

from .views import (
    CustomerAnalyticsView,
    DashboardOverviewView,
    OrderAnalyticsView,
    PaymentAnalyticsView,
    ProductAnalyticsView,
    SalesAnalyticsView,
    ShippingAnalyticsView,
)

urlpatterns = [
    path("admin/analytics/overview/", DashboardOverviewView.as_view(), name="analytics-overview"),
    path("admin/analytics/sales/", SalesAnalyticsView.as_view(), name="analytics-sales"),
    path("admin/analytics/products/", ProductAnalyticsView.as_view(), name="analytics-products"),
    path("admin/analytics/customers/", CustomerAnalyticsView.as_view(), name="analytics-customers"),
    path("admin/analytics/orders/", OrderAnalyticsView.as_view(), name="analytics-orders"),
    path("admin/analytics/payments/", PaymentAnalyticsView.as_view(), name="analytics-payments"),
    path("admin/analytics/shipping/", ShippingAnalyticsView.as_view(), name="analytics-shipping"),
]
