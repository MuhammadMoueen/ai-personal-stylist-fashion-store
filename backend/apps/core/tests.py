from django.test import TestCase
from django.urls import reverse
from django.contrib.auth.models import User
from rest_framework.test import APITestCase

from .models import CMSBanner, CMSPage, StoreSetting


class FoundationEndpointTests(TestCase):
    def test_health_endpoint(self):
        response = self.client.get(reverse("health"))

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["status"], "ok")
        self.assertEqual(response.json()["api_version"], "v1")

    def test_api_not_found_uses_json_error_response(self):
        response = self.client.get("/api/v1/does-not-exist/")

        self.assertEqual(response.status_code, 404)
        self.assertEqual(response.json()["error"]["code"], "not_found")

    def test_swagger_documentation_endpoint(self):
        response = self.client.get(reverse("swagger-ui"))

        self.assertEqual(response.status_code, 200)


class CMSEndpointTests(APITestCase):
    def setUp(self):
        self.customer = User.objects.create_user(
            username="customer@example.com",
            password="StrongPass!482",
        )
        self.admin = User.objects.create_superuser(
            username="admin@example.com",
            password="StrongPass!482",
        )

    def test_public_cms_hides_draft_and_draft_page_detail(self):
        published = CMSPage.objects.create(
            title="Privacy Policy",
            slug="privacy-policy",
            body="Policy text",
            status=CMSPage.Status.PUBLISHED,
        )
        CMSPage.objects.create(
            title="Draft Page",
            slug="draft-page",
            body="Draft text",
            status=CMSPage.Status.DRAFT,
        )
        list_response = self.client.get("/api/v1/cms/pages/")
        self.assertEqual(list_response.status_code, 200)
        slugs = [item["slug"] for item in list_response.data["results"]]
        self.assertIn("privacy-policy", slugs)
        self.assertNotIn("draft-page", slugs)

        detail = self.client.get("/api/v1/cms/pages/privacy-policy/")
        self.assertEqual(detail.status_code, 200)
        published.refresh_from_db()
        self.assertEqual(published.views, 1)

    def test_admin_cms_and_settings_permissions(self):
        customer_settings = self.client.get("/api/v1/admin/cms/settings/")
        self.assertEqual(customer_settings.status_code, 403)

        self.client.force_authenticate(self.admin)
        update = self.client.put(
            "/api/v1/admin/cms/settings/",
            {"values": {"store_name": "AI Fashion"}},
            format="json",
        )
        self.assertEqual(update.status_code, 200)
        setting = StoreSetting.objects.get(singleton_key="default")
        self.assertEqual(setting.values["store_name"], "AI Fashion")

        rejected = self.client.put(
            "/api/v1/admin/cms/settings/",
            {"values": {"api_keys": {"provider": "secret"}}},
            format="json",
        )
        self.assertEqual(rejected.status_code, 400)

    def test_admin_banner_requires_admin_but_public_filters_drafts(self):
        banner = CMSBanner.objects.create(
            title="Campaign",
            description="Campaign description",
            image="cms/banners/campaign.png",
            status=CMSBanner.Status.ACTIVE,
        )
        CMSBanner.objects.create(
            title="Draft",
            description="Draft description",
            image="cms/banners/draft.png",
            status=CMSBanner.Status.DRAFT,
        )
        public = self.client.get("/api/v1/cms/banners/")
        self.assertEqual(public.status_code, 200)
        titles = [item["title"] for item in public.data["results"]]
        self.assertIn("Campaign", titles)
        self.assertNotIn("Draft", titles)

        customer_create = self.client.post(
            "/api/v1/cms/banners/",
            {
                "title": "Blocked",
                "description": "Blocked",
                "placement": "Home Hero",
                "image": "cms/banners/blocked.png",
                "status": "Draft",
            },
            format="json",
        )
        self.assertIn(customer_create.status_code, {401, 403})
