from django.db import transaction
from rest_framework import serializers

from .models import Category, Collection, Product, ProductImage, ProductVariant


class CategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = ["id", "name", "slug", "description", "image", "is_active", "created_at", "updated_at"]
        read_only_fields = ["slug", "created_at", "updated_at"]


class CollectionSerializer(serializers.ModelSerializer):
    product_ids = serializers.PrimaryKeyRelatedField(
        source="products",
        queryset=Product.objects.all(),
        many=True,
        required=False,
    )

    class Meta:
        model = Collection
        fields = [
            "id",
            "name",
            "slug",
            "description",
            "banner",
            "is_active",
            "product_ids",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["slug", "created_at", "updated_at"]

    def to_internal_value(self, data):
        if hasattr(data, "getlist"):
            product_ids = data.getlist("product_ids")
            if product_ids == [""]:
                data = data.copy()
                data.setlist("product_ids", [])
        return super().to_internal_value(data)


class ProductImageSerializer(serializers.ModelSerializer):
    class Meta:
        model = ProductImage
        fields = ["id", "image", "alt_text", "position"]


class ProductVariantSerializer(serializers.ModelSerializer):
    id = serializers.IntegerField(required=False)
    sku = serializers.CharField(validators=[])
    image = ProductImageSerializer(read_only=True)
    image_id = serializers.PrimaryKeyRelatedField(
        source="image",
        queryset=ProductImage.objects.all(),
        required=False,
        allow_null=True,
        write_only=True,
    )

    class Meta:
        model = ProductVariant
        validators = []
        fields = [
            "id",
            "size",
            "color",
            "sku",
            "stock_quantity",
            "additional_price",
            "is_active",
            "image",
            "image_id",
        ]


class ProductWriteSerializer(serializers.ModelSerializer):
    images = ProductImageSerializer(many=True, required=False)
    variants = ProductVariantSerializer(many=True, required=False)

    class Meta:
        model = Product
        fields = [
            "id",
            "name",
            "slug",
            "legacy_id",
            "description",
            "sku",
            "regular_price",
            "sale_price",
            "category",
            "collections",
            "colors",
            "sizes",
            "storefront_data",
            "stock_quantity",
            "stock_is_tracked",
            "is_featured",
            "featured_position",
            "status",
            "images",
            "variants",
            "created_at",
            "updated_at",
        ]
        read_only_fields = [
            "slug",
            "legacy_id",
            "created_at",
            "updated_at",
        ]

    def validate(self, attrs):
        regular_price = attrs.get("regular_price", getattr(self.instance, "regular_price", None))
        sale_price = attrs.get("sale_price", getattr(self.instance, "sale_price", None))
        if sale_price is not None and regular_price is not None and sale_price > regular_price:
            raise serializers.ValidationError({"sale_price": "Sale price cannot exceed regular price."})
        variants = attrs.get("variants")
        if variants is not None:
            existing_variants = {
                variant.id: variant for variant in self.instance.variants.all()
            } if self.instance else {}
            seen_ids = set()
            seen_skus = set()
            seen_options = set()
            for variant in variants:
                variant_id = variant.get("id")
                if variant_id is not None:
                    if variant_id in seen_ids:
                        raise serializers.ValidationError(
                            {"variants": "A variant can only be included once."}
                        )
                    if variant_id not in existing_variants:
                        raise serializers.ValidationError(
                            {"variants": "A variant must belong to this product."}
                        )
                    seen_ids.add(variant_id)
                elif self.instance is None:
                    raise serializers.ValidationError(
                        {"variants": "Variant IDs cannot be supplied when creating a product."}
                    )

                sku = variant.get("sku", "").strip()
                if sku in seen_skus:
                    raise serializers.ValidationError(
                        {"variants": f"Variant SKU {sku} is duplicated."}
                    )
                seen_skus.add(sku)
                if ProductVariant.objects.filter(sku=sku).exclude(
                    pk=variant_id
                ).exists():
                    raise serializers.ValidationError(
                        {"variants": f"Variant SKU {sku} is already in use."}
                    )

                is_active = variant.get(
                    "is_active",
                    existing_variants.get(variant_id).is_active
                    if variant_id in existing_variants
                    else True,
                )
                if is_active:
                    option_key = (
                        variant.get("size", "").strip().casefold(),
                        variant.get("color", "").strip().casefold(),
                    )
                    if option_key in seen_options:
                        raise serializers.ValidationError(
                            {"variants": "Active variant size and color combinations must be unique."}
                        )
                    seen_options.add(option_key)

                image = variant.get("image")
                if image and self.instance and image.product_id != self.instance.id:
                    raise serializers.ValidationError(
                        {"variants": "Variant images must belong to this product."}
                    )
        return attrs

    def validate_colors(self, value):
        if not isinstance(value, list) or not all(isinstance(item, str) for item in value):
            raise serializers.ValidationError("Colors must be a list of strings.")
        return value

    def validate_sizes(self, value):
        if not isinstance(value, list) or not all(isinstance(item, str) for item in value):
            raise serializers.ValidationError("Sizes must be a list of strings.")
        return value

    def create(self, validated_data):
        images = validated_data.pop("images", [])
        variants = validated_data.pop("variants", [])
        collections = validated_data.pop("collections", [])
        product = Product.objects.create(**validated_data)
        product.collections.set(collections)
        for image in images:
            ProductImage.objects.create(product=product, **image)
        for variant in variants:
            ProductVariant.objects.create(product=product, **variant)
        return product

    @transaction.atomic
    def update(self, instance, validated_data):
        images = validated_data.pop("images", None)
        variants = validated_data.pop("variants", None)
        collections = validated_data.pop("collections", None)
        for field, value in validated_data.items():
            setattr(instance, field, value)
        instance.save()
        if collections is not None:
            instance.collections.set(collections)
        if images is not None:
            instance.images.all().delete()
            for image in images:
                ProductImage.objects.create(product=instance, **image)
        if variants is not None:
            existing_variants = {
                variant.id: variant for variant in instance.variants.all()
            }
            submitted_ids = {
                variant_data["id"]
                for variant_data in variants
                if variant_data.get("id") is not None
            }
            for variant_id, variant in existing_variants.items():
                if variant_id not in submitted_ids and variant.is_active:
                    variant.is_active = False
                    variant.save(update_fields=["is_active"])

            for variant_data in variants:
                variant_id = variant_data.pop("id", None)
                if variant_id is None:
                    ProductVariant.objects.create(product=instance, **variant_data)
                    continue
                variant = existing_variants[variant_id]
                for field, value in variant_data.items():
                    setattr(variant, field, value)
                variant.save()
        return instance


class ProductReadSerializer(serializers.ModelSerializer):
    category = CategorySerializer(read_only=True)
    collections = CollectionSerializer(many=True, read_only=True)
    images = ProductImageSerializer(many=True, read_only=True)
    variants = ProductVariantSerializer(many=True, read_only=True)
    effective_price = serializers.DecimalField(max_digits=12, decimal_places=2, read_only=True)
    average_rating = serializers.FloatField(read_only=True, allow_null=True)
    review_count = serializers.IntegerField(read_only=True)

    class Meta:
        model = Product
        fields = [
            "id",
            "name",
            "slug",
            "legacy_id",
            "description",
            "sku",
            "regular_price",
            "sale_price",
            "effective_price",
            "category",
            "collections",
            "colors",
            "sizes",
            "stock_quantity",
            "stock_is_tracked",
            "is_featured",
            "featured_position",
            "storefront_data",
            "average_rating",
            "review_count",
            "status",
            "images",
            "variants",
            "created_at",
            "updated_at",
        ]
