from rest_framework import serializers

from .models import CMSBanner, CMSPage, StoreSetting


class CMSBannerSerializer(serializers.ModelSerializer):
    class Meta:
        model = CMSBanner
        fields = [
            "id",
            "title",
            "description",
            "placement",
            "image",
            "status",
            "start_date",
            "end_date",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["created_at", "updated_at"]

    def validate(self, attrs):
        start = attrs.get("start_date", getattr(self.instance, "start_date", None))
        end = attrs.get("end_date", getattr(self.instance, "end_date", None))
        if start and end and end < start:
            raise serializers.ValidationError(
                {"end_date": "End date must be on or after start date."}
            )
        return attrs


class CMSPageSerializer(serializers.ModelSerializer):
    class Meta:
        model = CMSPage
        fields = [
            "id",
            "title",
            "slug",
            "description",
            "body",
            "featured_image",
            "status",
            "views",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["views", "created_at", "updated_at"]

    def validate_slug(self, value):
        value = value.strip().lower().strip("/")
        if not value:
            raise serializers.ValidationError("Slug cannot be empty.")
        return value


class StoreSettingSerializer(serializers.ModelSerializer):
    class Meta:
        model = StoreSetting
        fields = ["singleton_key", "values", "updated_at"]
        read_only_fields = ["singleton_key", "updated_at"]
