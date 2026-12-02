from django.urls import path

from .views import (
    AuthStatusView,
    CSRFView,
    ChangePasswordView,
    CurrentUserView,
    GoogleOAuthCallbackView,
    GoogleOAuthStartView,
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
