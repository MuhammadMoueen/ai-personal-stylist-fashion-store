from PIL import Image
from PIL import UnidentifiedImageError
from rest_framework import serializers

from apps.catalog.models import Product

from .models import OutfitRecommendation, SizeRecommendation, TryOnRequest


MAX_TRYON_IMAGE_BYTES = 10 * 1024 * 1024
MAX_TRYON_IMAGE_PIXELS = 25_000_000


class TryOnImageField(serializers.ImageField):
    def to_internal_value(self, data):
        if getattr(data, "size", 0) > MAX_TRYON_IMAGE_BYTES:
            raise serializers.ValidationError("Image size cannot exceed 10 MB.")
        declared_type = getattr(data, "content_type", "")
        if declared_type not in {"image/jpeg", "image/png"}:
            raise serializers.ValidationError("Only JPG and PNG images are allowed.")

        image = super().to_internal_value(data)
        if image.content_type != declared_type:
            raise serializers.ValidationError(
                "The image content does not match its declared file type."
            )
        return image


class OutfitRecommendationSerializer(serializers.Serializer):
    occasion = serializers.ChoiceField(
        choices=["Casual", "Office", "Party", "Formal", "Travel"],
        required=False,
    )
    style = serializers.ChoiceField(
        choices=["Modern", "Classic", "Streetwear", "Relaxed"],
        required=False,
    )
    season = serializers.ChoiceField(
        choices=["Winter", "Spring", "Summer", "Autumn"],
        required=False,
    )
    color = serializers.ChoiceField(
        choices=["Brown", "Black", "Beige", "Olive", "White", "Burgundy", "Navy", "Red", "Gold", "Grey", "Cream", "Tan"],
        required=False,
    )
    categories = serializers.ListField(
        child=serializers.CharField(max_length=100, trim_whitespace=True),
        required=False,
        max_length=5,
    )
    budget_min = serializers.DecimalField(
        max_digits=12,
        decimal_places=2,
        min_value=0,
        required=False,
    )
    budget_max = serializers.DecimalField(
        max_digits=12,
        decimal_places=2,
        min_value=0,
        required=False,
    )

    def validate(self, attrs):
        if attrs.get("budget_min") is not None and attrs.get("budget_max") is not None:
            if attrs["budget_min"] > attrs["budget_max"]:
                raise serializers.ValidationError(
                    {"budget_max": "Maximum budget must be greater than or equal to minimum budget."}
                )
        return attrs


class OutfitHistorySerializer(serializers.ModelSerializer):
    class Meta:
        model = OutfitRecommendation
        fields = ["id", "preferences", "recommendations", "fallback_used", "provider_status", "created_at"]


class SizeRecommendationSerializer(serializers.Serializer):
    product_id = serializers.PrimaryKeyRelatedField(
        queryset=Product.objects.filter(status=Product.Status.ACTIVE),
        source="product",
        required=False,
        allow_null=True,
    )
    gender = serializers.ChoiceField(choices=["Women", "Men"], required=False)
    height = serializers.DecimalField(max_digits=6, decimal_places=1)
    weight = serializers.DecimalField(max_digits=6, decimal_places=1)
    bust = serializers.DecimalField(max_digits=6, decimal_places=1)
    waist = serializers.DecimalField(max_digits=6, decimal_places=1)
    hips = serializers.DecimalField(max_digits=6, decimal_places=1)
    heightUnit = serializers.ChoiceField(choices=["cm", "in"])
    weightUnit = serializers.ChoiceField(choices=["kg", "lb"])
    bustUnit = serializers.ChoiceField(choices=["cm", "in"])
    waistUnit = serializers.ChoiceField(choices=["cm", "in"])
    hipsUnit = serializers.ChoiceField(choices=["cm", "in"])
    fit = serializers.ChoiceField(
        choices=["Fitted", "Regular", "Relaxed"],
        required=False,
        default="Regular",
    )


class SizeHistorySerializer(serializers.ModelSerializer):
    product_name = serializers.CharField(source="product.name", read_only=True)

    class Meta:
        model = SizeRecommendation
        fields = [
            "id",
            "product",
            "product_name",
            "measurements",
            "units",
            "recommended_size",
            "confidence",
            "explanation",
            "fallback_used",
            "created_at",
        ]


class TryOnCreateSerializer(serializers.ModelSerializer):
    input_image = TryOnImageField()
    product_id = serializers.PrimaryKeyRelatedField(
        queryset=Product.objects.filter(status=Product.Status.ACTIVE),
        source="product",
        required=False,
        allow_null=True,
    )

    class Meta:
        model = TryOnRequest
        fields = ["id", "product", "product_id", "garment_label", "input_image", "status"]
        read_only_fields = ["id", "status", "product"]
        extra_kwargs = {
            "input_image": {"required": True},
            "garment_label": {"required": False, "allow_blank": True},
        }

    def validate_input_image(self, image):
        if getattr(image, "size", 0) > MAX_TRYON_IMAGE_BYTES:
            raise serializers.ValidationError("Image size cannot exceed 10 MB.")
        if image.content_type not in {"image/jpeg", "image/png"}:
            raise serializers.ValidationError("Only JPG and PNG images are allowed.")
        try:
            with Image.open(image) as opened:
                if opened.width * opened.height > MAX_TRYON_IMAGE_PIXELS:
                    raise serializers.ValidationError(
                        "Image dimensions cannot exceed 25 megapixels."
                    )
                expected_type = {
                    "JPEG": "image/jpeg",
                    "PNG": "image/png",
                }.get(opened.format)
                if expected_type != image.content_type:
                    raise serializers.ValidationError(
                        "The image content does not match its declared file type."
                    )
                opened.verify()
            image.seek(0)
            with Image.open(image) as reopened:
                if (
                    reopened.format not in {"JPEG", "PNG"}
                    or reopened.width * reopened.height > MAX_TRYON_IMAGE_PIXELS
                ):
                    raise serializers.ValidationError("The uploaded file is not a valid JPG or PNG image.")
        except serializers.ValidationError:
            raise
        except (
            Image.DecompressionBombError,
            OSError,
            SyntaxError,
            UnidentifiedImageError,
            ValueError,
        ) as exc:
            raise serializers.ValidationError("The uploaded file is not a valid image.") from exc
        return image


class TryOnHistorySerializer(serializers.ModelSerializer):
    result_url = serializers.SerializerMethodField()

    class Meta:
        model = TryOnRequest
        fields = [
            "id",
            "product",
            "garment_label",
            "status",
            "provider_status",
            "provider_reference",
            "error_message",
            "result_url",
            "created_at",
            "updated_at",
        ]

    def get_result_url(self, obj):
        if obj.provider_result_url:
            return obj.provider_result_url
        if obj.result_image:
            request = self.context.get("request")
            return request.build_absolute_uri(f"/api/v1/ai/try-on/{obj.id}/result/")
        return None
