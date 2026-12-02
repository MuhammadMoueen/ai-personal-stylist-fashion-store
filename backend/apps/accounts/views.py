import secrets
from urllib.parse import urlencode, urlsplit

from django.contrib.auth import login, logout
from django.conf import settings
from django.db import IntegrityError
from django.http import HttpResponseRedirect
from django.shortcuts import get_object_or_404
from django.middleware.csrf import get_token
from django.utils.decorators import method_decorator
from django.views.decorators.csrf import ensure_csrf_cookie
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .serializers import (
    ChangePasswordSerializer,
    CurrentUserSerializer,
    LoginSerializer,
    ProfileSerializer,
    RegisterSerializer,
    SavedAddressSerializer,
)
from .models import SavedAddress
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
