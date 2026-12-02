from rest_framework import serializers

from apps.commerce.models import Order

from .models import Shipment, ShippingMethod


class ShippingMethodSerializer(serializers.ModelSerializer):
    class Meta:
        model = ShippingMethod
        fields = [
            "id",
            "name",
            "description",
            "fee",
            "estimated_delivery",
            "is_active",
            "display_order",
            "minimum_order_amount",
            "free_shipping_threshold",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["created_at", "updated_at"]

    def validate_fee(self, value):
        if value < 0:
            raise serializers.ValidationError("Shipping fee cannot be negative.")
        return value

    def validate(self, attrs):
        minimum = attrs.get(
            "minimum_order_amount",
            getattr(self.instance, "minimum_order_amount", 0),
        )
        threshold = attrs.get(
            "free_shipping_threshold",
            getattr(self.instance, "free_shipping_threshold", None),
        )
        if minimum < 0:
            raise serializers.ValidationError(
                {"minimum_order_amount": "Minimum order amount cannot be negative."}
            )
        if threshold is not None and threshold < 0:
            raise serializers.ValidationError(
                {"free_shipping_threshold": "Free shipping threshold cannot be negative."}
            )
        return attrs


class ShippingCalculateSerializer(serializers.Serializer):
    subtotal = serializers.DecimalField(
        max_digits=12,
        decimal_places=2,
        min_value=0,
        required=False,
    )
    shipping_method_id = serializers.PrimaryKeyRelatedField(
        queryset=ShippingMethod.objects.filter(is_active=True),
        source="shipping_method",
    )
    province = serializers.CharField(max_length=100, required=False, allow_blank=True)
    city = serializers.CharField(max_length=100, required=False, allow_blank=True)
    country = serializers.CharField(max_length=100, required=False, default="Pakistan")


class ShipmentSerializer(serializers.ModelSerializer):
    tracking_url = serializers.SerializerMethodField()

    class Meta:
        model = Shipment
        fields = [
            "id",
            "order",
            "shipping_method",
            "status",
            "tracking_number",
            "courier_name",
            "tracking_url",
            "admin_notes",
            "dispatched_at",
            "delivered_at",
            "created_at",
            "updated_at",
        ]
        read_only_fields = [
            "created_at",
            "updated_at",
            "delivered_at",
            "dispatched_at",
        ]

    def get_tracking_url(self, obj):
        if obj.tracking_url:
            return obj.tracking_url
        return None


class ShipmentStatusSerializer(serializers.ModelSerializer):
    class Meta:
        model = Shipment
        fields = [
            "status",
            "tracking_number",
            "courier_name",
            "tracking_url",
            "admin_notes",
        ]
