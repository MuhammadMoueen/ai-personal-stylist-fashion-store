from django.contrib import admin

from .models import CMSBanner, CMSPage, StoreSetting


@admin.register(CMSBanner)
class CMSBannerAdmin(admin.ModelAdmin):
    list_display = ("title", "placement", "status", "start_date", "end_date")
    list_filter = ("status", "placement")
    search_fields = ("title", "description")


@admin.register(CMSPage)
class CMSPageAdmin(admin.ModelAdmin):
    list_display = ("title", "slug", "status", "views", "updated_at")
    list_filter = ("status",)
    search_fields = ("title", "slug", "body")


@admin.register(StoreSetting)
class StoreSettingAdmin(admin.ModelAdmin):
    list_display = ("singleton_key", "updated_at")
