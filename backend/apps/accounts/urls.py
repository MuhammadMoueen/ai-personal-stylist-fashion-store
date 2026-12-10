from django.urls import path

from .views import (
    AuthStatusView,
    CSRFView,
    ChangePasswordView,
    CurrentUserView,
    GoogleOAuthCallbackView,
    GoogleOAuthStartView,
    ForgotPasswordRequestView,
    ForgotPasswordVerifyView,
    ForgotPasswordResendView,
    ForgotPasswordResetView,
    LoginView,
    LogoutView,
    ProfileView,
    RegisterView,
    SavedAddressDetailView,
    SavedAddressListView,
)

urlpatterns = [
    path("auth/csrf/", CSRFView.as_view(), name="auth-csrf"),
    path("auth/register/", RegisterView.as_view(), name="auth-register"),
    path("auth/login/", LoginView.as_view(), name="auth-login"),
    path("auth/password/forgot/", ForgotPasswordRequestView.as_view(), name="auth-password-forgot"),
    path("auth/password/verify-otp/", ForgotPasswordVerifyView.as_view(), name="auth-password-verify-otp"),
    path("auth/password/resend-otp/", ForgotPasswordResendView.as_view(), name="auth-password-resend-otp"),
    path("auth/password/reset/", ForgotPasswordResetView.as_view(), name="auth-password-reset"),
    path("auth/google/start/", GoogleOAuthStartView.as_view(), name="auth-google-start"),
    path("auth/google/callback/", GoogleOAuthCallbackView.as_view(), name="auth-google-callback"),
    path("auth/logout/", LogoutView.as_view(), name="auth-logout"),
    path("auth/me/", CurrentUserView.as_view(), name="auth-me"),
    path("auth/status/", AuthStatusView.as_view(), name="auth-status"),
    path("auth/password/", ChangePasswordView.as_view(), name="auth-password"),
    path("auth/profile/", ProfileView.as_view(), name="auth-profile"),
    path("auth/addresses/", SavedAddressListView.as_view(), name="auth-addresses"),
    path(
        "auth/addresses/<int:address_id>/",
        SavedAddressDetailView.as_view(),
        name="auth-address-detail",
    ),
]
