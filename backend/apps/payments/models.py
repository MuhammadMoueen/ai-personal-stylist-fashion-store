from django.contrib.auth.models import User
from django.core.validators import MinValueValidator
from django.db import models

from apps.commerce.models import Order


class Payment(models.Model):
    class Method(models.TextChoices):
        COD = "COD", "Cash on Delivery"
        SAFEPAY = "Safepay", "Safepay"

    class Status(models.TextChoices):
        PENDING = "Pending", "Pending"
        PROCESSING = "Processing", "Processing"
        PAID = "Paid", "Paid"
        FAILED = "Failed", "Failed"
        CANCELLED = "Cancelled", "Cancelled"
        REFUNDED = "Refunded", "Refunded"

    order = models.OneToOneField(
        Order,
        on_delete=models.PROTECT,
        related_name="payment",
    )
    method = models.CharField(max_length=20, choices=Method.choices)
    amount = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        validators=[MinValueValidator(0)],
    )
    currency = models.CharField(max_length=10, default="PKR")
    status = models.CharField(
        max_length=12,
        choices=Status.choices,
        default=Status.PENDING,
        db_index=True,
    )
    provider_transaction_id = models.CharField(max_length=255, blank=True)
    provider_session_id = models.CharField(max_length=255, blank=True)
    provider_checkout_url = models.URLField(blank=True)
    inventory_reserved = models.BooleanField(default=False)
    failure_reason = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    paid_at = models.DateTimeField(blank=True, null=True)

    class Meta:
        ordering = ["-created_at"]
        constraints = [
            models.UniqueConstraint(
                fields=["provider_transaction_id"],
                condition=~models.Q(provider_transaction_id=""),
                name="unique_nonempty_payment_provider_transaction",
            )
        ]

    def __str__(self):
        return f"{self.order.order_number} - {self.method} - {self.status}"


class PaymentWebhookEvent(models.Model):
    event_id = models.CharField(max_length=255, unique=True)
    event_type = models.CharField(max_length=100, blank=True)
    payment = models.ForeignKey(
        Payment,
        on_delete=models.SET_NULL,
        related_name="webhook_events",
        blank=True,
        null=True,
    )
    payload = models.JSONField(default=dict)
    processed_at = models.DateTimeField(auto_now_add=True)
