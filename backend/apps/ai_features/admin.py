from django.contrib import admin

from .models import OutfitRecommendation, SizeRecommendation, TryOnRequest


@admin.register(OutfitRecommendation)
class OutfitRecommendationAdmin(admin.ModelAdmin):
    list_display = ("id", "user", "provider_status", "fallback_used", "created_at")
    list_filter = ("provider_status", "fallback_used")


@admin.register(SizeRecommendation)
class SizeRecommendationAdmin(admin.ModelAdmin):
    list_display = ("id", "user", "product", "recommended_size", "confidence", "created_at")
    list_filter = ("fallback_used",)


@admin.register(TryOnRequest)
class TryOnRequestAdmin(admin.ModelAdmin):
    list_display = ("id", "user", "status", "provider_status", "product", "created_at")
    list_filter = ("status", "provider_status")
