from django.contrib.auth.models import User
from django.core.validators import MinValueValidator
from django.db import models

from apps.catalog.models import Product


def validate_tryon_image(image):
    from django.core.exceptions import ValidationError
    if getattr(image, "size", 0) > 10 * 1024 * 1024:
        raise ValidationError("Image size cannot exceed 10 MB.")
    if getattr(image, "content_type", "") not in {"image/jpeg", "image/png"}:
        raise ValidationError("Only JPG and PNG images are allowed.")


class OutfitRecommendation(models.Model):
    user = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name="outfit_recommendations",
        null=True,
        blank=True,
    )
    preferences = models.JSONField(default=dict)
    recommendations = models.JSONField(default=list)
    fallback_used = models.BooleanField(default=True)
    provider_status = models.CharField(max_length=30, default="unavailable")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]


class SizeRecommendation(models.Model):
    user = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name="size_recommendations",
        null=True,
        blank=True,
    )
    product = models.ForeignKey(
        Product,
        on_delete=models.SET_NULL,
        related_name="size_recommendations",
        null=True,
        blank=True,
    )
    measurements = models.JSONField(default=dict)
    units = models.JSONField(default=dict)
    recommended_size = models.CharField(max_length=40, blank=True)
    confidence = models.DecimalField(
        max_digits=5,
        decimal_places=2,
        validators=[MinValueValidator(0)],
        null=True,
        blank=True,
    )
    explanation = models.TextField(blank=True)
    fallback_used = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]


class TryOnRequest(models.Model):
    class Status(models.TextChoices):
        PENDING = "pending", "Pending"
        PROCESSING = "processing", "Processing"
        COMPLETED = "completed", "Completed"
        FAILED = "failed", "Failed"
        UNAVAILABLE = "unavailable", "Unavailable"

    user = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name="tryon_requests",
    )
    product = models.ForeignKey(
        Product,
        on_delete=models.SET_NULL,
        related_name="tryon_requests",
        null=True,
        blank=True,
    )
    garment_label = models.CharField(max_length=200, blank=True)
    input_image = models.ImageField(
        upload_to="ai_tryon/uploads/",
        validators=[validate_tryon_image],
    )
    result_image = models.ImageField(
        upload_to="ai_tryon/results/",
        blank=True,
        null=True,
    )
    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.PENDING,
        db_index=True,
    )
    provider_status = models.CharField(max_length=30, default="unavailable")
    provider_reference = models.CharField(max_length=255, blank=True)
    provider_result_url = models.URLField(max_length=2048, blank=True)
    error_message = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]
