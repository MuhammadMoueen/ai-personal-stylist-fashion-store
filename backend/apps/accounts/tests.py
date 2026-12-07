from django.contrib.auth.models import User
from django.core import serializers
from django.core.management import call_command
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import TestCase, override_settings
from PIL import Image
import io
import tempfile
from pathlib import Path
from unittest.mock import patch
from rest_framework.test import APIClient, APITestCase

from .models import SavedAddress


class UserProfileFixtureTests(TestCase):
    def test_loading_user_and_profile_fixture_does_not_create_duplicate_profile(self):
        user = User.objects.create_user(
            username="fixture-customer",
            email="fixture@example.com",
            password="SecurePassword!123",
        )
        user_id = user.pk
        profile_id = user.profile.pk
        user.profile.full_name = "Fixture Customer"
        user.profile.save(update_fields=["full_name"])
        fixture_json = serializers.serialize("json", [user, user.profile])

        with tempfile.TemporaryDirectory() as temp_dir:
            fixture_path = Path(temp_dir) / "accounts.json"
            fixture_path.write_text(fixture_json, encoding="utf-8")
            user.delete()
            call_command("loaddata", str(fixture_path), verbosity=0)

        self.assertTrue(User.objects.filter(pk=user_id).exists())
        self.assertEqual(
            User.objects.get(pk=user_id).profile.pk,
            profile_id,
        )
        self.assertEqual(
            User.objects.get(pk=user_id).profile.full_name,
            "Fixture Customer",
        )


class AccountAPITests(APITestCase):
    def test_registration_login_status_profile_and_password_change(self):
        register = self.client.post(
            "/api/v1/auth/register/",
            {
                "full_name": "Test Customer",
                "email": "customer@example.com",
                "password": "StrongPass!482",
            },
            format="json",
        )
        self.assertEqual(register.status_code, 201)
        self.assertTrue(register.data["user"]["is_staff"] is False)

        status = self.client.get("/api/v1/auth/status/")
        self.assertTrue(status.data["authenticated"])

        profile = self.client.patch(
            "/api/v1/auth/profile/",
            {"phone": "+92 300 1234567", "city": "Lahore"},
            format="json",
        )
        self.assertEqual(profile.status_code, 200)
        self.assertEqual(profile.data["city"], "Lahore")

        password = self.client.post(
            "/api/v1/auth/password/",
            {
                "old_password": "StrongPass!482",
                "new_password": "AnotherStrong!482",
                "confirm_password": "AnotherStrong!482",
            },
            format="json",
        )
        self.assertEqual(password.status_code, 200)

        self.client.post("/api/v1/auth/logout/")
        status = self.client.get("/api/v1/auth/status/")
        self.assertFalse(status.data["authenticated"])

        login = self.client.post(
            "/api/v1/auth/login/",
            {"email": "customer@example.com", "password": "AnotherStrong!482"},
            format="json",
        )
        self.assertEqual(login.status_code, 200)

    def test_password_change_rejects_mismatched_confirmation(self):
        self.client.post(
            "/api/v1/auth/register/",
            {
                "full_name": "Test Customer",
                "email": "customer@example.com",
                "password": "StrongPass!482",
            },
            format="json",
        )
        response = self.client.post(
            "/api/v1/auth/password/",
            {
                "old_password": "StrongPass!482",
                "new_password": "AnotherStrong!482",
                "confirm_password": "DifferentStrong!482",
            },
            format="json",
        )
        self.assertEqual(response.status_code, 400)
        self.assertIn("confirm_password", response.data["error"]["errors"])


class GoogleOAuthAPITests(APITestCase):
    callback_path = "/api/v1/auth/google/callback/"

    def set_oauth_session(self, *, next_path="/"):
        session = self.client.session
        session["google_oauth_state"] = "expected-state"
        session["google_oauth_code_verifier"] = "test-code-verifier"
        session["google_oauth_nonce"] = "expected-nonce"
        session["google_oauth_next"] = next_path
        session.save()

    @override_settings(
        GOOGLE_CLIENT_ID="test-client-id",
        GOOGLE_CLIENT_SECRET="test-client-secret",
        GOOGLE_REDIRECT_URI="http://127.0.0.1:8000/api/v1/auth/google/callback/",
    )
    @patch(
        "apps.accounts.views.create_google_authorization",
        return_value=(
            "https://accounts.google.com/o/oauth2/v2/auth?state=test-state",
            "test-state",
            "test-verifier",
            "test-nonce",
        ),
    )
    def test_oauth_start_saves_state_and_safe_return_path(self, _create_authorization):
        response = self.client.get(
            "/api/v1/auth/google/start/",
            {"next": "/checkout?step=shipping"},
        )
        self.assertEqual(response.status_code, 302)
        self.assertEqual(
            response["Location"],
            "https://accounts.google.com/o/oauth2/v2/auth?state=test-state",
        )
        session = self.client.session
        self.assertEqual(session["google_oauth_state"], "test-state")
        self.assertEqual(session["google_oauth_code_verifier"], "test-verifier")
        self.assertEqual(session["google_oauth_nonce"], "test-nonce")
        self.assertEqual(session["google_oauth_next"], "/checkout?step=shipping")

    @override_settings(
        GOOGLE_CLIENT_ID="",
        GOOGLE_CLIENT_SECRET="",
        GOOGLE_REDIRECT_URI="",
    )
    def test_oauth_start_reports_missing_server_configuration(self):
        response = self.client.get("/api/v1/auth/google/start/")
        self.assertEqual(response.status_code, 302)
        self.assertIn("error=not_configured", response["Location"])

    @patch(
        "apps.accounts.views.exchange_google_code",
        return_value={
            "sub": "google-user-123",
            "email": "Google@example.com",
            "email_verified": True,
            "name": "Google Customer",
            "given_name": "Google",
            "family_name": "Customer",
        },
    )
    def test_verified_google_user_is_created_and_logged_in(self, exchange):
        self.set_oauth_session(next_path="/checkout")
        response = self.client.get(
            self.callback_path,
            {"state": "expected-state", "code": "authorization-code"},
        )
        self.assertEqual(response.status_code, 302)
        self.assertIn("next=%2Fcheckout", response["Location"])
        self.assertEqual(User.objects.count(), 1)
        user = User.objects.get(email="google@example.com")
        self.assertFalse(user.has_usable_password())
        self.assertEqual(user.profile.google_subject, "google-user-123")
        self.assertTrue(self.client.get("/api/v1/auth/status/").data["authenticated"])
        exchange.assert_called_once_with(
            "authorization-code",
            "expected-state",
            "test-code-verifier",
            "expected-nonce",
        )

    @patch(
        "apps.accounts.views.exchange_google_code",
        return_value={
            "sub": "google-user-123",
            "email": "customer@example.com",
            "email_verified": True,
            "name": "Existing Customer",
        },
    )
    def test_verified_google_email_links_to_existing_password_account(self, _exchange):
        user = User.objects.create_user(
            username="customer@example.com",
            email="customer@example.com",
            password="StrongPass!482",
        )
        self.set_oauth_session()
        response = self.client.get(
            self.callback_path,
            {"state": "expected-state", "code": "authorization-code"},
        )
        self.assertEqual(response.status_code, 302)
        self.assertEqual(User.objects.count(), 1)
        user.refresh_from_db()
        self.assertTrue(user.check_password("StrongPass!482"))
        self.assertEqual(user.profile.google_subject, "google-user-123")
        self.assertTrue(self.client.get("/api/v1/auth/status/").data["authenticated"])

    @patch(
        "apps.accounts.views.exchange_google_code",
        return_value={
            "sub": "unverified-google-user",
            "email": "unverified@example.com",
            "email_verified": False,
        },
    )
    def test_unverified_google_email_does_not_create_an_account(self, _exchange):
        self.set_oauth_session()
        response = self.client.get(
            self.callback_path,
            {"state": "expected-state", "code": "authorization-code"},
        )
        self.assertIn("error=account_conflict", response["Location"])
        self.assertEqual(User.objects.count(), 0)

    @patch("apps.accounts.views.exchange_google_code")
    def test_invalid_oauth_state_is_rejected_before_token_exchange(self, exchange):
        self.set_oauth_session()
        response = self.client.get(
            self.callback_path,
            {"state": "attacker-controlled-state", "code": "authorization-code"},
        )
        self.assertIn("error=invalid_state", response["Location"])
        exchange.assert_not_called()
        self.assertEqual(User.objects.count(), 0)

    @patch("apps.accounts.views.exchange_google_code")
    def test_google_cancellation_is_reported_without_creating_a_user(self, exchange):
        self.set_oauth_session()
        response = self.client.get(
            self.callback_path,
            {"state": "expected-state", "error": "access_denied"},
        )
        self.assertIn("error=cancelled", response["Location"])
        exchange.assert_not_called()
        self.assertEqual(User.objects.count(), 0)

class AccountProfileAPITests(APITestCase):
    def test_profile_email_change_keeps_email_login_working(self):
        self.client.post(
            "/api/v1/auth/register/",
            {
                "full_name": "Test Customer",
                "email": "customer@example.com",
                "password": "StrongPass!482",
            },
            format="json",
        )
        updated = self.client.patch(
            "/api/v1/auth/profile/",
            {"email": "updated@example.com"},
            format="json",
        )
        self.assertEqual(updated.status_code, 200, updated.data)
        self.client.post("/api/v1/auth/logout/")
        login = self.client.post(
            "/api/v1/auth/login/",
            {
                "email": "updated@example.com",
                "password": "StrongPass!482",
            },
            format="json",
        )
        self.assertEqual(login.status_code, 200)

    def test_profile_update_persists_profile_fields_and_avatar(self):
        self.client.post(
            "/api/v1/auth/register/",
            {
                "full_name": "Test Customer",
                "email": "customer@example.com",
                "password": "StrongPass!482",
            },
            format="json",
        )
        image_buffer = io.BytesIO()
        Image.new("RGB", (20, 20), color="red").save(image_buffer, format="JPEG")
        profile = self.client.patch(
            "/api/v1/auth/profile/",
            {
                "phone": "+92 300 1234567",
                "date_of_birth": "2003-05-14",
                "gender": "Male",
                "body_type": "Athletic",
                "style_preference": "Casual",
                "top_size": "M",
                "bottom_size": "L",
                "color_preferences": ["#1e1c21", "#d5bd9a", "#ff00a9", "#36c2a4"],
            },
            format="json",
        )
        self.assertEqual(profile.status_code, 200, profile.data)
        avatar = SimpleUploadedFile(
            "avatar.jpg",
            image_buffer.getvalue(),
            content_type="image/jpeg",
        )
        with tempfile.TemporaryDirectory() as media_root, override_settings(
            MEDIA_ROOT=media_root
        ):
            response = self.client.patch(
                "/api/v1/auth/profile/",
                {"avatar": avatar},
                format="multipart",
            )
        self.assertEqual(response.status_code, 200, response.data)
        self.assertEqual(profile.data["date_of_birth"], "2003-05-14")
        self.assertEqual(
            profile.data["color_preferences"],
            ["#1e1c21", "#d5bd9a", "#ff00a9", "#36c2a4"],
        )
        self.assertTrue(response.data["avatar"].endswith("avatar.jpg"))

    def test_color_preferences_are_private_to_each_user(self):
        colors = ["#1a2b3c", "#ff00a9", "#36c2a4", "#fedcba"]
        first_user = self.client.post(
            "/api/v1/auth/register/",
            {
                "full_name": "First Customer",
                "email": "first@example.com",
                "password": "StrongPass!482",
            },
            format="json",
        )
        self.assertEqual(first_user.status_code, 201)
        saved = self.client.patch(
            "/api/v1/auth/profile/",
            {"color_preferences": colors},
            format="json",
        )
        self.assertEqual(saved.status_code, 200)
        self.assertEqual(saved.data["color_preferences"], colors)

        self.client.post("/api/v1/auth/logout/")
        second_user = self.client.post(
            "/api/v1/auth/register/",
            {
                "full_name": "Second Customer",
                "email": "second@example.com",
                "password": "StrongPass!482",
            },
            format="json",
        )
        self.assertEqual(second_user.status_code, 201)
        second_profile = self.client.get("/api/v1/auth/profile/")
        self.assertEqual(second_profile.status_code, 200)
        self.assertEqual(second_profile.data["color_preferences"], [])

    def test_saved_addresses_are_private_and_default_is_unique(self):
        self.client.post(
            "/api/v1/auth/register/",
            {
                "full_name": "Test Customer",
                "email": "customer@example.com",
                "password": "StrongPass!482",
            },
            format="json",
        )
        first = self.client.post(
            "/api/v1/auth/addresses/",
            {
                "label": "Home",
                "full_address": "12 Test Street",
                "city": "Lahore",
                "province": "Punjab",
                "postal_code": "54000",
                "is_default": True,
            },
            format="json",
        )
        second = self.client.post(
            "/api/v1/auth/addresses/",
            {
                "label": "Work",
                "full_address": "34 Office Road",
                "city": "Lahore",
                "province": "Punjab",
                "postal_code": "54000",
                "is_default": True,
            },
            format="json",
        )
        self.assertEqual(first.status_code, 201)
        self.assertEqual(second.status_code, 201)
        self.assertFalse(SavedAddress.objects.get(pk=first.data["id"]).is_default)
        self.assertTrue(SavedAddress.objects.get(pk=second.data["id"]).is_default)

        other_user = User.objects.create_user(
            username="other@example.com",
            email="other@example.com",
            password="StrongPass!482",
        )
        other_client = APIClient()
        other_client.force_authenticate(user=other_user)
        self.assertEqual(other_client.get("/api/v1/auth/addresses/").data, [])
        self.assertEqual(
            other_client.patch(
                f"/api/v1/auth/addresses/{second.data['id']}/",
                {"label": "Not theirs"},
                format="json",
            ).status_code,
            404,
        )

    def test_invalid_registration_password_and_duplicate_email(self):
        duplicate = User.objects.create_user(
            username="customer@example.com",
            email="customer@example.com",
            password="StrongPass!482",
        )
        response = self.client.post(
            "/api/v1/auth/register/",
            {
                "full_name": "Duplicate Customer",
                "email": "customer@example.com",
                "password": "StrongPass!482",
            },
            format="json",
        )
        self.assertEqual(response.status_code, 400)

        weak = self.client.post(
            "/api/v1/auth/register/",
            {
                "full_name": "Weak Customer",
                "email": "weak@example.com",
                "password": "123",
            },
            format="json",
        )
        self.assertEqual(weak.status_code, 400)
