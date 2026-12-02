from decimal import Decimal

from django.contrib.auth.models import User
from rest_framework import serializers

from apps.catalog.models import Product, ProductVariant

from .models import Cart, CartItem, Order, OrderItem


class CartItemWriteSerializer(serializers.Serializer):
    product_id = serializers.PrimaryKeyRelatedField(
        queryset=Product.objects.filter(status=Product.Status.ACTIVE),
        source="product",
    )
    variant_id = serializers.PrimaryKeyRelatedField(
        queryset=ProductVariant.objects.filter(is_active=True),
        source="variant",
        required=False,
        allow_null=True,
    )
    size = serializers.CharField(required=False, allow_blank=True, default="")
    color = serializers.CharField(required=False, allow_blank=True, default="")
    quantity = serializers.IntegerField(min_value=1, default=1)


class CartItemSerializer(serializers.ModelSerializer):
    product_name = serializers.CharField(source="product.name", read_only=True)
    product_slug = serializers.CharField(source="product.slug", read_only=True)
    product_image_url = serializers.SerializerMethodField()
    product_image_alt = serializers.SerializerMethodField()
    effective_unit_price = serializers.SerializerMethodField()
    line_total = serializers.SerializerMethodField()

    class Meta:
        model = CartItem
        fields = [
            "id",
            "product",
            "product_name",
            "product_slug",
            "product_image_url",
            "product_image_alt",
            "variant",
            "size",
            "color",
            "quantity",
            "effective_unit_price",
            "unit_price_snapshot",
            "line_total",
        ]
        read_only_fields = ["unit_price_snapshot"]

    def get_effective_unit_price(self, obj):
        price = obj.product.effective_price
        if obj.variant:
            price += obj.variant.additional_price
        return price

    def get_product_image_url(self, obj):
        image = obj.variant.image if obj.variant and obj.variant.image_id else None
        image = image or obj.product.images.first()
        if not image:
            return None
        try:
            url = image.image.url
        except ValueError:
            return None
        request = self.context.get("request")
        return request.build_absolute_uri(url) if request else url

    def get_product_image_alt(self, obj):
        image = obj.variant.image if obj.variant and obj.variant.image_id else None
        image = image or obj.product.images.first()
        return image.alt_text if image else ""

    def get_line_total(self, obj):
        return obj.quantity * self.get_effective_unit_price(obj)


class CartSerializer(serializers.ModelSerializer):
    items = CartItemSerializer(many=True, read_only=True)
    subtotal = serializers.SerializerMethodField()

    class Meta:
        model = Cart
        fields = ["id", "items", "subtotal", "created_at", "updated_at"]

    def get_subtotal(self, obj):
        return sum(
            (item.quantity * item.product.effective_price
             + (item.variant.additional_price * item.quantity if item.variant else 0)
             for item in obj.items.all()),
            Decimal("0"),
        )


class OrderItemSerializer(serializers.ModelSerializer):
    product_image_url = serializers.SerializerMethodField()
    product_image_alt = serializers.SerializerMethodField()

    class Meta:
        model = OrderItem
        fields = [
            "id",
            "product",
            "product_name",
            "sku",
            "variant",
            "size",
            "color",
            "quantity",
            "unit_price",
            "line_total",
            "product_image_url",
            "product_image_alt",
        ]

    def _get_product_image(self, obj):
        image = obj.variant.image if obj.variant and obj.variant.image_id else None
        return image or obj.product.images.first()

    def get_product_image_url(self, obj):
        image = self._get_product_image(obj)
        if not image:
            return None
        try:
            url = image.image.url
        except ValueError:
            return None
        request = self.context.get("request")
        return request.build_absolute_uri(url) if request else url

    def get_product_image_alt(self, obj):
        image = self._get_product_image(obj)
        return image.alt_text if image else ""


class CheckoutSerializer(serializers.Serializer):
    full_name = serializers.CharField(max_length=150)
    email = serializers.EmailField()
    phone = serializers.CharField(max_length=30)
    shipping_address = serializers.CharField()
    city = serializers.CharField(max_length=100)
    province = serializers.CharField(max_length=100)
    postal_code = serializers.CharField(max_length=20)
    country = serializers.CharField(max_length=100, required=False, default="Pakistan")
    payment_method = serializers.ChoiceField(
        choices=["COD", "Cash on Delivery"],
        default="Cash on Delivery",
    )
    shipping_method_id = serializers.IntegerField(required=False, allow_null=True)
    coupon_code = serializers.CharField(max_length=50, required=False, allow_blank=True)
    idempotency_key = serializers.CharField(
        max_length=100,
        required=False,
        allow_blank=True,
    )


class OrderSerializer(serializers.ModelSerializer):
    items = OrderItemSerializer(many=True, read_only=True)
    shipping_method_name = serializers.CharField(
        source="shipping_method.name",
        read_only=True,
        allow_null=True,
    )
    payment_status = serializers.CharField(
        source="payment.status",
        read_only=True,
        allow_null=True,
    )
    payment_reference = serializers.CharField(
        source="payment.provider_transaction_id",
        read_only=True,
        allow_null=True,
    )
    shipment_status = serializers.CharField(
        source="shipment.status",
        read_only=True,
        allow_null=True,
    )
    tracking_number = serializers.CharField(
        source="shipment.tracking_number",
        read_only=True,
        allow_null=True,
    )
    courier_name = serializers.CharField(
        source="shipment.courier_name",
        read_only=True,
        allow_null=True,
    )
    tracking_url = serializers.URLField(
        source="shipment.tracking_url",
        read_only=True,
        allow_null=True,
    )
    dispatched_at = serializers.DateTimeField(
        source="shipment.dispatched_at",
        read_only=True,
        allow_null=True,
    )
    delivered_at = serializers.DateTimeField(
        source="shipment.delivered_at",
        read_only=True,
        allow_null=True,
    )

    class Meta:
        model = Order
        fields = [
            "id",
            "order_number",
            "status",
            "full_name",
            "email",
            "phone",
            "shipping_address",
            "city",
            "province",
            "postal_code",
            "country",
            "payment_method",
            "shipping_method",
            "shipping_method_name",
            "payment_status",
            "payment_reference",
            "shipment_status",
            "tracking_number",
            "courier_name",
            "tracking_url",
            "dispatched_at",
            "delivered_at",
            "subtotal",
            "shipping_cost",
            "coupon_code",
            "discount_amount",
            "total",
            "items",
            "created_at",
            "updated_at",
        ]
        read_only_fields = fields


class AdminOrderStatusSerializer(serializers.ModelSerializer):
    class Meta:
        model = Order
        fields = ["status"]

    def validate_status(self, value):
        if value not in Order.Status.values:
            raise serializers.ValidationError("Invalid order status.")
        return value


class AdminCustomerSerializer(serializers.ModelSerializer):
    full_name = serializers.CharField(source="profile.full_name", read_only=True)
    order_count = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = [
            "id",
            "username",
            "email",
            "first_name",
            "last_name",
            "full_name",
            "is_active",
            "is_staff",
            "date_joined",
            "order_count",
        ]

    def get_order_count(self, obj):
        return obj.orders.count()
