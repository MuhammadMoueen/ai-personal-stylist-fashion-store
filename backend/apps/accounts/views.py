import hashlib
import secrets
from urllib.parse import urlencode, urlsplit

from django.contrib.auth import login, logout
from django.contrib.auth.models import User
from django.conf import settings
from django.core.mail import send_mail
from django.core.cache import cache
from django.db import IntegrityError
from django.http import HttpResponseRedirect
from django.shortcuts import get_object_or_404
from django.middleware.csrf import get_token
from django.utils import timezone
from django.db import transaction
from django.utils.decorators import method_decorator
from django.views.decorators.csrf import ensure_csrf_cookie
from django.core.validators import validate_email
from django.core.exceptions import ValidationError as DjangoValidationError
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework import serializers
from rest_framework.response import Response
from rest_framework.views import APIView

from .serializers import (
    ChangePasswordSerializer,
    CurrentUserSerializer,
    ForgotPasswordRequestSerializer,
    ForgotPasswordResendSerializer,
    ForgotPasswordResetSerializer,
    ForgotPasswordVerifySerializer,
    LoginSerializer,
    ProfileSerializer,
    RegisterSerializer,
    SavedAddressSerializer,
)
from .models import PasswordResetOTP, SavedAddress
from .google_oauth import (
    GoogleIdentityError,
    GoogleOAuthConfigurationError,
    GoogleOAuthError,
    create_google_authorization,
    exchange_google_code,
    get_or_create_google_user,
)


def _google_callback_redirect(*, error="", next_path=""):
    params = {"error": error} if error else {"next": next_path}
    callback_url = f"{settings.FRONTEND_URL}/auth/google/callback"
    return HttpResponseRedirect(f"{callback_url}?{urlencode(params)}")


def _safe_next_path(value):
    if not value:
        return ""
    parsed = urlsplit(value)
    if (
        parsed.scheme
        or parsed.netloc
        or not parsed.path.startswith("/")
        or parsed.path.startswith("//")
    ):
        return ""
    return value


class GoogleOAuthStartView(APIView):
    authentication_classes = []
    permission_classes = [AllowAny]

    def get(self, request):
        try:
            authorization_url, state, code_verifier, nonce = (
                create_google_authorization()
            )
        except GoogleOAuthConfigurationError:
            return _google_callback_redirect(error="not_configured")

        request.session["google_oauth_state"] = state
        request.session["google_oauth_code_verifier"] = code_verifier
        request.session["google_oauth_nonce"] = nonce
        request.session["google_oauth_next"] = _safe_next_path(
            request.query_params.get("next", "")
        )
        return HttpResponseRedirect(authorization_url)


class GoogleOAuthCallbackView(APIView):
    authentication_classes = []
    permission_classes = [AllowAny]

    def get(self, request):
        expected_state = request.session.pop("google_oauth_state", "")
        code_verifier = request.session.pop("google_oauth_code_verifier", "")
        expected_nonce = request.session.pop("google_oauth_nonce", "")
        next_path = request.session.pop("google_oauth_next", "")
        received_state = request.query_params.get("state", "")

        if (
            not isinstance(expected_state, str)
            or not expected_state
            or not isinstance(received_state, str)
            or not received_state
            or not secrets.compare_digest(expected_state, received_state)
        ):
            return _google_callback_redirect(error="invalid_state")

        provider_error = request.query_params.get("error", "")
        if provider_error:
            return _google_callback_redirect(
                error="cancelled" if provider_error == "access_denied" else "oauth_failed"
            )

        code = request.query_params.get("code", "")
        if not code or not code_verifier or not expected_nonce:
            return _google_callback_redirect(error="oauth_failed")

        try:
            claims = exchange_google_code(
                code,
                expected_state,
                code_verifier,
                expected_nonce,
            )
            user = get_or_create_google_user(claims)
        except GoogleOAuthConfigurationError:
            return _google_callback_redirect(error="not_configured")
        except GoogleOAuthError:
            return _google_callback_redirect(error="oauth_failed")
        except (GoogleIdentityError, IntegrityError):
            return _google_callback_redirect(error="account_conflict")

        login(
            request,
            user,
            backend="django.contrib.auth.backends.ModelBackend",
        )
        if not next_path:
            next_path = "/admin/dashboard" if user.is_staff else "/"
        return _google_callback_redirect(next_path=_safe_next_path(next_path) or "/")


def _otp_hash(value):
    return hashlib.sha256(str(value).encode("utf-8")).hexdigest()


def _forgot_password_request_allowed(request, email):
    ip = request.META.get("REMOTE_ADDR", "unknown")
    ip_key = f"password-reset-ip:{ip}"
    email_key = f"password-reset-email:{email.lower()}"
    ip_count = cache.get(ip_key, 0)
    email_count = cache.get(email_key, 0)
    if ip_count >= 5 or email_count >= 5:
        return False
    cache.set(ip_key, ip_count + 1, timeout=3600)
    cache.set(email_key, email_count + 1, timeout=3600)
    return True


def _create_password_reset_otp(user):
    now = timezone.now()
    PasswordResetOTP.objects.filter(
        user=user,
        used_at__isnull=True,
    ).update(used_at=now)
    code = f"{secrets.randbelow(1000000):06d}"
    reset = PasswordResetOTP.objects.create(
        user=user,
        code_hash=_otp_hash(code),
        expires_at=now + timezone.timedelta(minutes=5),
        resend_available_at=now + timezone.timedelta(seconds=60),
    )
    send_mail(
        subject="Your AI Fashion password reset code",
        message=(
            f"Use this six-digit code to reset your AI Fashion password:\n\n"
            f"{code}\n\nThis code expires in 5 minutes."
        ),
        from_email=settings.DEFAULT_FROM_EMAIL,
        recipient_list=[user.email],
        fail_silently=False,
    )
    return reset


class ForgotPasswordRequestView(APIView):
    authentication_classes = []
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = ForgotPasswordRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        email = serializer.validated_data["email"].lower()
        if not _forgot_password_request_allowed(request, email):
            return Response(
                {"detail": "If this email is registered, a reset code will be sent shortly."},
                status=429,
            )

        user = User.objects.filter(email__iexact=email, is_active=True).first()
        if user:
            try:
                _create_password_reset_otp(user)
            except Exception:
                return Response(
                    {"detail": "Email delivery is temporarily unavailable. Please try again."},
                    status=503,
                )
        return Response(
            {"detail": "If this email is registered, a reset code will be sent shortly."}
        )


class ForgotPasswordVerifyView(APIView):
    authentication_classes = []
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = ForgotPasswordVerifySerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        email = serializer.validated_data["email"].lower()
        otp = serializer.validated_data["otp"]
        user = User.objects.filter(email__iexact=email, is_active=True).first()
        if not user:
            raise serializers.ValidationError({"otp": ["Invalid or expired reset code."]})
        reset = PasswordResetOTP.objects.filter(
            user=user,
            used_at__isnull=True,
        ).first()
        if not reset or reset.expires_at <= timezone.now():
            raise serializers.ValidationError({"otp": ["Invalid or expired reset code."]})
        if reset.incorrect_attempts >= 5:
            raise serializers.ValidationError(
                {"otp": ["Maximum incorrect attempts reached. Request a new code."]}
            )
        if _otp_hash(otp) != reset.code_hash:
            reset.incorrect_attempts += 1
            if reset.incorrect_attempts >= 5:
                reset.used_at = timezone.now()
            reset.save(update_fields=["incorrect_attempts", "used_at"])
            raise serializers.ValidationError({"otp": ["Invalid reset code."]})

        reset_token = secrets.token_urlsafe(32)
        reset.verified_at = timezone.now()
        reset.authorization_token_hash = _otp_hash(reset_token)
        reset.save(update_fields=["verified_at", "authorization_token_hash"])
        return Response({"reset_token": reset_token})


class ForgotPasswordResendView(APIView):
    authentication_classes = []
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = ForgotPasswordResendSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        email = serializer.validated_data["email"].lower()
        user = User.objects.filter(email__iexact=email, is_active=True).first()
        now = timezone.now()
        if user:
            reset = PasswordResetOTP.objects.filter(user=user, used_at__isnull=True).first()
            if reset and reset.resend_available_at > now:
                seconds = int((reset.resend_available_at - now).total_seconds())
                return Response(
                    {"detail": "Please wait before requesting another code.", "retry_after": max(seconds, 1)}
                )
            try:
                _create_password_reset_otp(user)
            except Exception:
                return Response(
                    {"detail": "Email delivery is temporarily unavailable. Please try again."},
                    status=503,
                )
        return Response(
            {"detail": "If this email is registered, a new reset code will be sent shortly."}
        )


class ForgotPasswordResetView(APIView):
    authentication_classes = []
    permission_classes = [AllowAny]

    @transaction.atomic
    def post(self, request):
        serializer = ForgotPasswordResetSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        email = serializer.validated_data["email"].lower()
        user = User.objects.select_for_update().filter(
            email__iexact=email,
            is_active=True,
        ).first()
        if not user:
            raise serializers.ValidationError({"reset_token": ["Invalid or expired reset authorization."]})
        reset = PasswordResetOTP.objects.select_for_update().filter(
            user=user,
            used_at__isnull=True,
        ).first()
        if (
            not reset
            or not reset.verified_at
            or reset.expires_at <= timezone.now()
            or not reset.authorization_token_hash
            or reset.authorization_token_hash != _otp_hash(serializer.validated_data["reset_token"])
        ):
            raise serializers.ValidationError({"reset_token": ["Invalid or expired reset authorization."]})

        user.set_password(serializer.validated_data["new_password"])
        user.save(update_fields=["password"])
        reset.used_at = timezone.now()
        reset.save(update_fields=["used_at"])
        return Response({"detail": "Password reset successfully."})


@method_decorator(ensure_csrf_cookie, name="dispatch")
class CSRFView(APIView):
    authentication_classes = []
    permission_classes = [AllowAny]

    def get(self, request):
        return Response({"csrfToken": get_token(request)})


class RegisterView(APIView):
    authentication_classes = []
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = RegisterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        login(request, user)
        return Response(
            {
                "detail": "Account created.",
                "user": CurrentUserSerializer(
                    user,
                    context={"request": request},
                ).data,
            },
            status=201,
        )


class LoginView(APIView):
    authentication_classes = []
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = LoginSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.validated_data["user"]
        login(request, user)
        return Response(
            {
                "detail": "Login successful.",
                "user": CurrentUserSerializer(
                    user,
                    context={"request": request},
                ).data,
            }
        )


class LogoutView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        logout(request)
        return Response({"detail": "Logout successful."})


class CurrentUserView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        return Response(
            CurrentUserSerializer(
                request.user,
                context={"request": request},
            ).data
        )


class AuthStatusView(APIView):
    permission_classes = [AllowAny]

    def get(self, request):
        if request.user.is_authenticated:
            return Response(
                {
                    "authenticated": True,
                    "user": CurrentUserSerializer(
                        request.user,
                        context={"request": request},
                    ).data,
                }
            )
        return Response({"authenticated": False, "user": None})


class ProfileView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        return Response(ProfileSerializer(request.user.profile, context={"request": request}).data)

    def patch(self, request):
        serializer = ProfileSerializer(
            request.user.profile,
            data=request.data,
            partial=True,
            context={"request": request},
        )
        serializer.is_valid(raise_exception=True)
        profile = serializer.save()
        return Response(ProfileSerializer(profile, context={"request": request}).data)


class ChangePasswordView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = ChangePasswordSerializer(
            data=request.data,
            context={"request": request},
        )
        serializer.is_valid(raise_exception=True)
        user = request.user
        user.set_password(serializer.validated_data["new_password"])
        user.save(update_fields=["password"])
        login(request, user)
        return Response({"detail": "Password changed successfully."})


class SavedAddressListView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        addresses = SavedAddress.objects.filter(user=request.user)
        return Response(SavedAddressSerializer(addresses, many=True).data)

    def post(self, request):
        serializer = SavedAddressSerializer(
            data=request.data,
            context={"request": request},
        )
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data, status=201)


class SavedAddressDetailView(APIView):
    permission_classes = [IsAuthenticated]

    def patch(self, request, address_id):
        address = get_object_or_404(
            SavedAddress,
            pk=address_id,
            user=request.user,
        )
        serializer = SavedAddressSerializer(
            address,
            data=request.data,
            partial=True,
            context={"request": request},
        )
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)

    def delete(self, request, address_id):
        address = get_object_or_404(
            SavedAddress,
            pk=address_id,
            user=request.user,
        )
        address.delete()
        return Response(status=204)
