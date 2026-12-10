import secrets

from django.conf import settings
from django.contrib.auth.models import User
from django.db import IntegrityError, transaction
from django.db.models import Q
from google.auth.exceptions import GoogleAuthError
from google.auth.transport.requests import Request
from google.oauth2 import id_token
from google_auth_oauthlib.flow import Flow
from oauthlib.oauth2.rfc6749.errors import OAuth2Error
from requests.exceptions import RequestException

from .models import UserProfile

GOOGLE_SCOPES = [
    "openid",
    "https://www.googleapis.com/auth/userinfo.email",
    "https://www.googleapis.com/auth/userinfo.profile",
]


class GoogleOAuthConfigurationError(Exception):
    pass


class GoogleOAuthError(Exception):
    pass


class GoogleIdentityError(Exception):
    pass


def _client_configured():
    return all(
        (
            settings.GOOGLE_CLIENT_ID,
            settings.GOOGLE_CLIENT_SECRET,
            settings.GOOGLE_REDIRECT_URI,
        )
    )


def _build_flow(state, code_verifier):
    if not _client_configured():
        raise GoogleOAuthConfigurationError

    flow = Flow.from_client_config(
        {
            "web": {
                "client_id": settings.GOOGLE_CLIENT_ID,
                "client_secret": settings.GOOGLE_CLIENT_SECRET,
                "auth_uri": "https://accounts.google.com/o/oauth2/v2/auth",
                "token_uri": "https://oauth2.googleapis.com/token",
                "redirect_uris": [settings.GOOGLE_REDIRECT_URI],
            }
        },
        scopes=GOOGLE_SCOPES,
        state=state,
        redirect_uri=settings.GOOGLE_REDIRECT_URI,
    )
    flow.code_verifier = code_verifier
    return flow


def create_google_authorization():
    state = secrets.token_urlsafe(32)
    nonce = secrets.token_urlsafe(32)
    code_verifier = secrets.token_urlsafe(64)
    flow = _build_flow(state, code_verifier)
    authorization_url, returned_state = flow.authorization_url(
        access_type="online",
        prompt="select_account",
        nonce=nonce,
        code_challenge_method="S256",
    )
    return authorization_url, returned_state, code_verifier, nonce


def exchange_google_code(code, state, code_verifier, expected_nonce):
    try:
        flow = _build_flow(state, code_verifier)
        flow.fetch_token(code=code)
        token = flow.credentials.id_token
        if not token:
            raise GoogleOAuthError("Google did not return an ID token.")
        claims = id_token.verify_oauth2_token(
            token,
            Request(),
            settings.GOOGLE_CLIENT_ID,
        )
    except GoogleOAuthError:
        raise
    except (GoogleAuthError, OAuth2Error, RequestException, ValueError) as exc:
        raise GoogleOAuthError("Google authentication could not be verified.") from exc

    nonce = claims.get("nonce")
    if not isinstance(nonce, str) or not secrets.compare_digest(
        nonce,
        expected_nonce,
    ):
        raise GoogleOAuthError("Google authentication could not be verified.")
    return claims


@transaction.atomic
def get_or_create_google_user(claims):
    email = claims.get("email")
    subject = claims.get("sub")
    if (
        not isinstance(email, str)
        or not email.strip()
        or claims.get("email_verified") is not True
        or not isinstance(subject, str)
        or not subject
    ):
        raise GoogleIdentityError("Google must provide a verified email address.")

    email = email.strip().lower()
    profile = (
        UserProfile.objects.select_for_update()
        .select_related("user")
        .filter(google_subject=subject)
        .first()
    )
    if profile:
        if not profile.user.is_active:
            raise GoogleIdentityError("This account is inactive.")
        return profile.user

    matching_users = list(
        User.objects.select_for_update()
        .filter(Q(email__iexact=email) | Q(username__iexact=email))
        .order_by("pk")[:2]
    )
    if len(matching_users) > 1:
        raise GoogleIdentityError(
            "This email is associated with more than one existing account."
        )

    is_new_user = not matching_users
    if is_new_user:
        full_name = str(claims.get("name") or "").strip()[:150]
        given_name = str(claims.get("given_name") or "").strip()[:150]
        family_name = str(claims.get("family_name") or "").strip()[:150]
        if not given_name and full_name:
            name_parts = full_name.split(maxsplit=1)
            given_name = name_parts[0]
            family_name = family_name or (name_parts[1] if len(name_parts) > 1 else "")
        user = User.objects.create_user(
            username=email,
            email=email,
            password=None,
            first_name=given_name,
            last_name=family_name,
        )
        profile = user.profile
    else:
        user = matching_users[0]
        if not user.is_active:
            raise GoogleIdentityError("This account is inactive.")
        profile = UserProfile.objects.select_for_update().get(user=user)
        if profile.google_subject and profile.google_subject != subject:
            raise GoogleIdentityError(
                "This account is already linked to another Google account."
            )

    profile.google_subject = subject
    if not profile.full_name:
        profile.full_name = str(claims.get("name") or "").strip()[:150]
    try:
        profile.save(update_fields=["google_subject", "full_name"])
    except IntegrityError as exc:
        raise GoogleIdentityError(
            "This Google account is already linked to another user."
        ) from exc

    return user
