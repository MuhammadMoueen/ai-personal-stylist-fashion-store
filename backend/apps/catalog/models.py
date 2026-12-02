from django.core.exceptions import ValidationError
from django.core.validators import MinValueValidator
from django.db import models
from django.utils.text import slugify


def validate_catalog_image(image):
    if getattr(image, "size", 0) > 5 * 1024 * 1024:
        raise ValidationError("Image size cannot exceed 5 MB.")
    content_type = getattr(image, "content_type", "")
    if content_type and content_type not in {"image/jpeg", "image/png", "image/webp"}:
        raise ValidationError("Only JPG, PNG, and WebP images are allowed.")


class Category(models.Model):
    name = models.CharField(max_length=150, unique=True)
    slug = models.SlugField(max_length=170, unique=True, blank=True)
    description = models.TextField(blank=True)
    image = models.ImageField(
        upload_to="catalog/categories/",
        blank=True,
        null=True,
        validators=[validate_catalog_image],
    )
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["name"]

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = slugify(self.name)
        super().save(*args, **kwargs)

    def __str__(self):
        return self.name


class Collection(models.Model):
    name = models.CharField(max_length=150, unique=True)
    slug = models.SlugField(max_length=170, unique=True, blank=True)
    description = models.TextField(blank=True)
    banner = models.ImageField(
        upload_to="catalog/collections/",
        blank=True,
        null=True,
        validators=[validate_catalog_image],
    )
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["name"]

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = slugify(self.name)
        super().save(*args, **kwargs)

    def __str__(self):
        return self.name


class Product(models.Model):
    class Status(models.TextChoices):
        ACTIVE = "active", "Active"
        DRAFT = "draft", "Draft"
        ARCHIVED = "archived", "Archived"

    name = models.CharField(max_length=200)
    slug = models.SlugField(max_length=220, unique=True, blank=True)
    legacy_id = models.CharField(max_length=80, unique=True, blank=True, null=True)
    description = models.TextField(blank=True)
    sku = models.CharField(max_length=80, unique=True)
    regular_price = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        validators=[MinValueValidator(0)],
    )
    sale_price = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        blank=True,
        null=True,
        validators=[MinValueValidator(0)],
    )
    category = models.ForeignKey(
        Category,
        on_delete=models.PROTECT,
        related_name="products",
        null=True,
        blank=True,
    )
    collections = models.ManyToManyField(
        Collection,
        related_name="products",
        blank=True,
    )
    colors = models.JSONField(default=list, blank=True)
    sizes = models.JSONField(default=list, blank=True)
    stock_quantity = models.PositiveIntegerField(default=0)
    stock_is_tracked = models.BooleanField(default=True)
    is_featured = models.BooleanField(default=False)
    featured_position = models.PositiveIntegerField(default=100)
    storefront_data = models.JSONField(default=dict, blank=True)
    status = models.CharField(
        max_length=10,
        choices=Status.choices,
        default=Status.DRAFT,
        db_index=True,
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["status", "is_featured"]),
            models.Index(fields=["category", "status"]),
        ]

    def clean(self):
        super().clean()
        if self.sale_price is not None and self.sale_price > self.regular_price:
            raise ValidationError({"sale_price": "Sale price cannot exceed regular price."})
        if not isinstance(self.colors, list) or not all(
            isinstance(value, str) for value in self.colors
        ):
            raise ValidationError({"colors": "Colors must be a list of strings."})
        if not isinstance(self.sizes, list) or not all(
            isinstance(value, str) for value in self.sizes
        ):
            raise ValidationError({"sizes": "Sizes must be a list of strings."})

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = slugify(self.name)
        super().save(*args, **kwargs)

    @property
    def effective_price(self):
        return self.sale_price if self.sale_price is not None else self.regular_price

    def __str__(self):
        return self.name


class ProductImage(models.Model):
    product = models.ForeignKey(
        Product,
        on_delete=models.CASCADE,
        related_name="images",
    )
    image = models.ImageField(
        upload_to="catalog/products/",
        validators=[validate_catalog_image],
    )
    alt_text = models.CharField(max_length=200, blank=True)
    position = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ["position", "id"]

    def __str__(self):
        return f"{self.product.name} image"


class ProductVariant(models.Model):
    product = models.ForeignKey(
        Product,
        on_delete=models.CASCADE,
        related_name="variants",
    )
    image = models.ForeignKey(
        ProductImage,
        on_delete=models.SET_NULL,
        related_name="variants",
        blank=True,
        null=True,
    )
    size = models.CharField(max_length=40, blank=True)
    color = models.CharField(max_length=40, blank=True)
    sku = models.CharField(max_length=100, unique=True)
    stock_quantity = models.PositiveIntegerField(default=0)
    additional_price = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        default=0,
        validators=[MinValueValidator(0)],
    )
    is_active = models.BooleanField(default=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["product", "size", "color"],
                name="unique_product_variant_option",
                condition=models.Q(is_active=True),
            )
        ]
        ordering = ["size", "color"]

    def __str__(self):
        options = " / ".join(value for value in (self.size, self.color) if value)
        return f"{self.product.name} ({options or 'Default'})"
