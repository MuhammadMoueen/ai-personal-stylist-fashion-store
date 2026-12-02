from django.contrib import admin

from .models import Payment, PaymentWebhookEvent


@admin.register(Payment)
class PaymentAdmin(admin.ModelAdmin):
    list_display = ("order", "method", "amount", "currency", "status", "provider_transaction_id", "created_at")
    list_filter = ("method", "status", "currency")
    search_fields = ("order__order_number", "provider_transaction_id", "provider_session_id")


@admin.register(PaymentWebhookEvent)
class PaymentWebhookEventAdmin(admin.ModelAdmin):
    list_display = ("event_id", "event_type", "payment", "processed_at")
    search_fields = ("event_id", "event_type")
