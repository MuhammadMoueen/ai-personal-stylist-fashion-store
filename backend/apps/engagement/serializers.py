from rest_framework import serializers

from apps.catalog.models import Category, Product

from .models import (
    Coupon,
    Notification,
    NotificationPreference,
    NewsletterSubscription,
    ProductReview,
    ReviewImage,
)


class NewsletterSubscribeSerializer(serializers.Serializer):
    email = serializers.EmailField(max_length=254)

    def validate_email(self, value):
        return value.strip().casefold()


class NewsletterSubscriptionAdminSerializer(serializers.ModelSerializer):
    class Meta:
        model = NewsletterSubscription
        fields = ["id", "email", "is_active", "subscribed_at"]
        read_only_fields = fields


class ReviewImageSerializer(serializers.ModelSerializer):
    class Meta:
        model = ReviewImage
        fields = ["id", "image", "uploaded_at"]
        read_only_fields = ["uploaded_at"]


class ProductReviewSerializer(serializers.ModelSerializer):
    images = ReviewImageSerializer(many=True, read_only=True)
    customer_name = serializers.SerializerMethodField()

    class Meta:
        model = ProductReview
        fields = [
            "id",
            "product",
            "customer_name",
            "rating",
            "title",
            "text",
            "status",
            "verified_purchase",
            "images",
            "created_at",
            "updated_at",
        ]
        read_only_fields = [
            "id",
            "user",
            "status",
            "verified_purchase",
            "created_at",
            "updated_at",
        ]

    def get_customer_name(self, review):
        profile = getattr(review.user, "profile", None)
        name = profile.full_name if profile else ""
        if not name:
            name = review.user.get_full_name()
        return name or "Customer"

    def validate_rating(self, value):
        if value < 1 or value > 5:
            raise serializers.ValidationError("Rating must be between 1 and 5.")
        return value

    def validate_product(self, value):
        request = self.context.get("request")
        user = self.instance.user if self.instance else getattr(request, "user", None)
        if user and user.is_authenticated:
            matching_reviews = ProductReview.objects.filter(product=value, user=user)
            if self.instance:
                matching_reviews = matching_reviews.exclude(pk=self.instance.pk)
            if matching_reviews.exists():
                raise serializers.ValidationError(
                    "You have already reviewed this product."
                )
        return value

    def validate_text(self, value):
        value = value.strip()
        if not value:
            raise serializers.ValidationError("Review text is required.")
        if len(value) > 4000:
            raise serializers.ValidationError(
                "Review text cannot exceed 4000 characters."
            )
        return value


class AdminProductReviewSerializer(ProductReviewSerializer):
    product_name = serializers.CharField(source="product.name", read_only=True)
    product_slug = serializers.CharField(source="product.slug", read_only=True)
    customer_email = serializers.EmailField(source="user.email", read_only=True)

    class Meta(ProductReviewSerializer.Meta):
        fields = ProductReviewSerializer.Meta.fields + [
            "product_name",
            "product_slug",
            "customer_email",
        ]


class RatingSummarySerializer(serializers.Serializer):
    average_rating = serializers.FloatField()
    approved_review_count = serializers.IntegerField()
    distribution = serializers.DictField(child=serializers.IntegerField())


class CouponSerializer(serializers.ModelSerializer):
    usage_count = serializers.IntegerField(source="total_usage_count", read_only=True)

    class Meta:
        model = Coupon
        fields = [
            "id",
            "code",
            "description",
            "discount_type",
            "discount_value",
            "minimum_order_amount",
            "maximum_discount_amount",
            "start_date",
            "expiry_date",
            "is_active",
            "usage_limit",
            "per_customer_usage_limit",
            "total_usage_count",
            "usage_count",
            "applicable_products",
            "applicable_categories",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["total_usage_count", "usage_count", "created_at", "updated_at"]

    def validate_code(self, value):
        value = value.strip().upper()
        if len(value) < 3:
            raise serializers.ValidationError("Coupon code must contain at least 3 characters.")
        return value

    def validate(self, attrs):
        start = attrs.get("start_date", getattr(self.instance, "start_date", None))
        expiry = attrs.get("expiry_date", getattr(self.instance, "expiry_date", None))
        if start and expiry and expiry <= start:
            raise serializers.ValidationError(
                {"expiry_date": "Expiry date must be after start date."}
            )
        discount_type = attrs.get(
            "discount_type",
            getattr(self.instance, "discount_type", None),
        )
        discount_value = attrs.get(
            "discount_value",
            getattr(self.instance, "discount_value", None),
        )
        if discount_value is not None:
            if discount_value <= 0:
                raise serializers.ValidationError(
                    {"discount_value": "Discount value must be greater than 0."}
                )
            if discount_type == Coupon.DiscountType.PERCENTAGE and discount_value > 100:
                raise serializers.ValidationError(
                    {"discount_value": "Percentage discount cannot exceed 100."}
                )
        return attrs


class CouponValidateSerializer(serializers.Serializer):
    code = serializers.CharField(max_length=50)


class NotificationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Notification
        fields = [
            "id",
            "notification_type",
            "title",
            "message",
            "related_order",
            "related_product",
            "related_review",
            "action_url",
            "is_read",
            "created_at",
            "read_at",
        ]
        read_only_fields = [
            "notification_type",
            "title",
            "message",
            "related_order",
            "related_product",
            "related_review",
            "action_url",
            "is_read",
            "created_at",
            "read_at",
        ]


class NotificationPreferenceSerializer(serializers.ModelSerializer):
    class Meta:
        model = NotificationPreference
        fields = [
            "order_updates",
            "payment_updates",
            "shipping_updates",
            "promotional_notifications",
            "review_notifications",
            "updated_at",
        ]
        read_only_fields = ["updated_at"]
