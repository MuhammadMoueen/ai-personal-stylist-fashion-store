from django.contrib.auth.models import User
from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models
from django.db.models.functions import Lower
from PIL import Image, UnidentifiedImageError

from apps.catalog.models import Category, Product
from apps.commerce.models import Order


class NewsletterSubscription(models.Model):
    email = models.EmailField(max_length=254)
    is_active = models.BooleanField(default=True, db_index=True)
    subscribed_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-subscribed_at"]
        constraints = [
            models.UniqueConstraint(
                Lower("email"),
                name="unique_newsletter_email_case_insensitive",
            )
        ]

    def save(self, *args, **kwargs):
        self.email = self.email.strip().casefold()
        super().save(*args, **kwargs)

    def __str__(self):
        return self.email


def validate_review_image(image):
    from django.core.exceptions import ValidationError

    if getattr(image, "size", 0) > 5 * 1024 * 1024:
        raise ValidationError("Review image size cannot exceed 5 MB.")

    content_type = getattr(image, "content_type", "")
    if content_type and content_type not in {"image/jpeg", "image/png", "image/webp"}:
        raise ValidationError("Only JPG, PNG, and WebP review images are allowed.")
    try:
        image.seek(0)
        with Image.open(image) as uploaded_image:
            if uploaded_image.format not in {"JPEG", "PNG", "WEBP"}:
                raise ValidationError("Only JPG, PNG, and WebP review images are allowed.")
            uploaded_image.verify()
    except (OSError, UnidentifiedImageError, ValueError) as exc:
        raise ValidationError("The uploaded file is not a valid image.") from exc
    finally:
        image.seek(0)


class ProductReview(models.Model):
    class Status(models.TextChoices):
        PENDING = "Pending", "Pending"
        APPROVED = "Approved", "Approved"
        REJECTED = "Rejected", "Rejected"

    product = models.ForeignKey(
        Product,
        on_delete=models.CASCADE,
        related_name="reviews",
    )
    user = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name="product_reviews",
    )
    rating = models.PositiveSmallIntegerField(
        validators=[MinValueValidator(1), MaxValueValidator(5)],
    )
    title = models.CharField(max_length=150, blank=True)
    text = models.TextField()
    status = models.CharField(
        max_length=10,
        choices=Status.choices,
        default=Status.PENDING,
        db_index=True,
    )
    verified_purchase = models.BooleanField(default=False, editable=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]
        constraints = [
            models.UniqueConstraint(
                fields=["product", "user"],
                name="unique_customer_product_review",
            )
        ]

    def __str__(self):
        return f"{self.product.name} - {self.user.username} - {self.rating}"


class ReviewImage(models.Model):
    review = models.ForeignKey(
        ProductReview,
        on_delete=models.CASCADE,
        related_name="images",
    )
    image = models.ImageField(
        upload_to="engagement/reviews/",
        validators=[validate_review_image],
    )
    uploaded_at = models.DateTimeField(auto_now_add=True)


class Coupon(models.Model):
    class DiscountType(models.TextChoices):
        PERCENTAGE = "Percentage", "Percentage"
        FIXED = "Fixed", "Fixed"

    code = models.CharField(max_length=50, unique=True)
    description = models.TextField(blank=True)
    discount_type = models.CharField(
        max_length=12,
        choices=DiscountType.choices,
    )
    discount_value = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        validators=[MinValueValidator(0)],
    )
    minimum_order_amount = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        default=0,
        validators=[MinValueValidator(0)],
    )
    maximum_discount_amount = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        blank=True,
        null=True,
        validators=[MinValueValidator(0)],
    )
    start_date = models.DateTimeField()
    expiry_date = models.DateTimeField()
    is_active = models.BooleanField(default=True)
    usage_limit = models.PositiveIntegerField(blank=True, null=True)
    per_customer_usage_limit = models.PositiveIntegerField(blank=True, null=True)
    total_usage_count = models.PositiveIntegerField(default=0)
    applicable_products = models.ManyToManyField(
        Product,
        blank=True,
        related_name="coupons",
    )
    applicable_categories = models.ManyToManyField(
        Category,
        blank=True,
        related_name="coupons",
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]

    def save(self, *args, **kwargs):
        self.code = self.code.strip().upper()
        super().save(*args, **kwargs)

    def clean(self):
        from django.core.exceptions import ValidationError
        if self.expiry_date <= self.start_date:
            raise ValidationError(
                {"expiry_date": "Expiry date must be after start date."}
            )
        if self.discount_type == self.DiscountType.PERCENTAGE:
            if self.discount_value <= 0 or self.discount_value > 100:
                raise ValidationError(
                    {"discount_value": "Percentage discount must be between 0 and 100."}
                )
        elif self.discount_value <= 0:
            raise ValidationError(
                {"discount_value": "Fixed discount must be greater than 0."}
            )

    def __str__(self):
        return self.code


class CouponUsage(models.Model):
    coupon = models.ForeignKey(
        Coupon,
        on_delete=models.PROTECT,
        related_name="usages",
    )
    user = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name="coupon_usages",
    )
    order = models.OneToOneField(
        Order,
        on_delete=models.PROTECT,
        related_name="coupon_usage",
    )
    discount_amount = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        validators=[MinValueValidator(0)],
    )
    used_at = models.DateTimeField(auto_now_add=True)


class Notification(models.Model):
    class Type(models.TextChoices):
        ORDER = "order", "Order"
        PAYMENT = "payment", "Payment"
        SHIPPING = "shipping", "Shipping"
        REVIEW = "review", "Review"
        PROMOTION = "promotion", "Promotion"
        SYSTEM = "system", "System"

    recipient = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name="notifications",
    )
    notification_type = models.CharField(
        max_length=20,
        choices=Type.choices,
        default=Type.SYSTEM,
        db_index=True,
    )
    title = models.CharField(max_length=200)
    message = models.TextField()
    related_order = models.ForeignKey(
        Order,
        on_delete=models.SET_NULL,
        related_name="+",
        blank=True,
        null=True,
    )
    related_product = models.ForeignKey(
        Product,
        on_delete=models.SET_NULL,
        related_name="+",
        blank=True,
        null=True,
    )
    related_review = models.ForeignKey(
        ProductReview,
        on_delete=models.SET_NULL,
        related_name="notifications",
        blank=True,
        null=True,
    )
    action_url = models.CharField(max_length=255, blank=True)
    dedupe_key = models.CharField(max_length=255, blank=True)
    is_read = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    read_at = models.DateTimeField(blank=True, null=True)

    class Meta:
        ordering = ["-created_at"]
        constraints = [
            models.UniqueConstraint(
                fields=["recipient", "dedupe_key"],
                condition=~models.Q(dedupe_key=""),
                name="unique_user_notification_dedupe",
            )
        ]


class NotificationPreference(models.Model):
    user = models.OneToOneField(
        User,
        on_delete=models.CASCADE,
        related_name="notification_preferences",
    )
    order_updates = models.BooleanField(default=True)
    payment_updates = models.BooleanField(default=True)
    shipping_updates = models.BooleanField(default=True)
    promotional_notifications = models.BooleanField(default=True)
    review_notifications = models.BooleanField(default=True)
    updated_at = models.DateTimeField(auto_now=True)
