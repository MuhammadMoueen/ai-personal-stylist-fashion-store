from django.contrib import admin

from .models import Shipment, ShippingMethod


@admin.register(ShippingMethod)
class ShippingMethodAdmin(admin.ModelAdmin):
    list_display = ("name", "fee", "is_active", "display_order", "minimum_order_amount", "free_shipping_threshold")
    list_filter = ("is_active",)
    search_fields = ("name",)


@admin.register(Shipment)
class ShipmentAdmin(admin.ModelAdmin):
    list_display = ("order", "shipping_method", "status", "tracking_number", "courier_name", "created_at")
    list_filter = ("status",)
    search_fields = ("order__order_number", "tracking_number", "courier_name")
