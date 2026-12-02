from django.contrib import admin

from .models import Category, Collection, Product, ProductImage, ProductVariant


class ProductImageInline(admin.TabularInline):
    model = ProductImage
    extra = 1


class ProductVariantInline(admin.TabularInline):
    model = ProductVariant
    extra = 1


@admin.register(Product)
class ProductAdmin(admin.ModelAdmin):
    list_display = (
        "name",
        "sku",
        "category",
        "status",
        "stock_quantity",
        "stock_is_tracked",
        "is_featured",
        "featured_position",
    )
    list_filter = ("status", "is_featured", "category")
    search_fields = ("name", "sku", "slug")
    inlines = [ProductImageInline, ProductVariantInline]


admin.site.register(Category)
admin.site.register(Collection)
