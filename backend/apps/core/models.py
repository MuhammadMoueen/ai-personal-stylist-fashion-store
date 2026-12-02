from django.db import models
from django.utils.text import slugify


class CMSBanner(models.Model):
    class Status(models.TextChoices):
        DRAFT = "Draft", "Draft"
        ACTIVE = "Active", "Active"

    title = models.CharField(max_length=200)
    description = models.TextField()
    placement = models.CharField(max_length=50, default="Home Hero")
    image = models.ImageField(upload_to="cms/banners/")
    status = models.CharField(max_length=10, choices=Status.choices, default=Status.DRAFT)
    start_date = models.DateField(blank=True, null=True)
    end_date = models.DateField(blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]

    def clean(self):
        from django.core.exceptions import ValidationError
        if self.start_date and self.end_date and self.end_date < self.start_date:
            raise ValidationError({"end_date": "End date must be on or after start date."})


class CMSPage(models.Model):
    class Status(models.TextChoices):
        DRAFT = "Draft", "Draft"
        PUBLISHED = "Published", "Published"

    title = models.CharField(max_length=200)
    slug = models.SlugField(max_length=220, unique=True)
    description = models.TextField(blank=True)
    body = models.TextField()
    featured_image = models.ImageField(upload_to="cms/pages/", blank=True, null=True)
    status = models.CharField(max_length=10, choices=Status.choices, default=Status.DRAFT)
    views = models.PositiveIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]

    def save(self, *args, **kwargs):
        if self.slug:
            self.slug = self.slug.strip().lower().strip("/")
        elif self.title:
            self.slug = slugify(self.title)
        super().save(*args, **kwargs)


class StoreSetting(models.Model):
    singleton_key = models.CharField(max_length=32, unique=True, default="default")
    values = models.JSONField(default=dict)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return self.singleton_key
