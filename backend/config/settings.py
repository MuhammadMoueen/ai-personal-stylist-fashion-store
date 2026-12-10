
import os
import math
from pathlib import Path

from dotenv import load_dotenv
from django.core.exceptions import ImproperlyConfigured

# Build paths inside the project like this: BASE_DIR / 'subdir'.
BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR / ".env")

# SECURITY WARNING: keep the secret key used in production secret!
SECRET_KEY = os.getenv("DJANGO_SECRET_KEY", "").strip()
if not SECRET_KEY:
    SECRET_KEY = "django-insecure-development-only-change-before-production"

# SECURITY WARNING: don't run with debug turned on in production!
DEBUG = os.getenv("DJANGO_DEBUG", "True").lower() == "true"

# Hosts explicitly configured by the project owner.
ALLOWED_HOSTS = [
    host.strip().lower()
    for host in os.getenv(
        "DJANGO_ALLOWED_HOSTS",
        "127.0.0.1,localhost,testserver",
    ).split(",")
    if host.strip()
]

# Application definition

INSTALLED_APPS = [
    'django.contrib.admin',
    'django.contrib.auth',
    'django.contrib.contenttypes',
    'django.contrib.sessions',
    'django.contrib.messages',
    'django.contrib.staticfiles',
    'cloudinary_storage',
    'cloudinary',
    'corsheaders',
    'rest_framework',
    'django_filters',
    'drf_spectacular',
    'apps.core.apps.CoreConfig',
    'apps.accounts.apps.AccountsConfig',
    'apps.catalog.apps.CatalogConfig',
    'apps.commerce.apps.CommerceConfig',
    'apps.ai_features.apps.AIFeaturesConfig',
    'apps.payments.apps.PaymentsConfig',
    'apps.shipping.apps.ShippingConfig',
    'apps.analytics.apps.AnalyticsConfig',
    'apps.engagement.apps.EngagementConfig',
]

MIDDLEWARE = [
    'django.middleware.security.SecurityMiddleware',
    'django.contrib.sessions.middleware.SessionMiddleware',
    'corsheaders.middleware.CorsMiddleware',
    'django.middleware.common.CommonMiddleware',
    'django.middleware.csrf.CsrfViewMiddleware',
    'django.contrib.auth.middleware.AuthenticationMiddleware',
    'django.contrib.messages.middleware.MessageMiddleware',
    'django.middleware.clickjacking.XFrameOptionsMiddleware',
]

ROOT_URLCONF = 'config.urls'

TEMPLATES = [
    {
        'BACKEND': 'django.template.backends.django.DjangoTemplates',
        'DIRS': [],
        'APP_DIRS': True,
        'OPTIONS': {
            'context_processors': [
                'django.template.context_processors.request',
                'django.contrib.auth.context_processors.auth',
                'django.contrib.messages.context_processors.messages',
            ],
        },
    },
]

WSGI_APPLICATION = 'config.wsgi.application'


DATABASES = {
    "default": {
        "ENGINE": "django.db.backends.sqlite3",
        "NAME": BASE_DIR / "db.sqlite3",
    }
}


# Password validation

AUTH_PASSWORD_VALIDATORS = [
    {
        'NAME': 'django.contrib.auth.password_validation.UserAttributeSimilarityValidator',
    },
    {
        'NAME': 'django.contrib.auth.password_validation.MinimumLengthValidator',
    },
    {
        'NAME': 'django.contrib.auth.password_validation.CommonPasswordValidator',
    },
    {
        'NAME': 'django.contrib.auth.password_validation.NumericPasswordValidator',
    },
]


# Internationalization

LANGUAGE_CODE = 'en-us'
TIME_ZONE = 'UTC'
USE_I18N = True
USE_TZ = True


# Static files and media

STATIC_URL = 'static/'
STATIC_ROOT = BASE_DIR / 'staticfiles'
MEDIA_URL = '/media/'
MEDIA_ROOT = BASE_DIR / 'media'

STORAGES = {
    "default": {
        "BACKEND": "django.core.files.storage.FileSystemStorage",
    },
    "staticfiles": {
        "BACKEND": "django.contrib.staticfiles.storage.StaticFilesStorage",
    },
}

CLOUDINARY_CLOUD_NAME = os.getenv("CLOUDINARY_CLOUD_NAME", "").strip()
CLOUDINARY_API_KEY = os.getenv("CLOUDINARY_API_KEY", "").strip()
CLOUDINARY_API_SECRET = os.getenv("CLOUDINARY_API_SECRET", "").strip()

MEDIA_STORAGE = os.getenv("DJANGO_MEDIA_STORAGE", "local").strip().lower()
if MEDIA_STORAGE not in {"local", "cloudinary"}:
    raise ImproperlyConfigured(
        "DJANGO_MEDIA_STORAGE must be 'local' or 'cloudinary'."
    )

if MEDIA_STORAGE == "cloudinary":
    if not all((CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET)):
        raise ImproperlyConfigured(
            "Cloudinary storage requires CLOUDINARY_CLOUD_NAME, "
            "CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET."
        )
    CLOUDINARY_STORAGE = {
        "CLOUD_NAME": CLOUDINARY_CLOUD_NAME,
        "API_KEY": CLOUDINARY_API_KEY,
        "API_SECRET": CLOUDINARY_API_SECRET,
        "PREFIX": "media",
        "SECURE": True,
    }
    STORAGES["default"] = {
        "BACKEND": "apps.core.storage.ProjectMediaCloudinaryStorage",
    }


# CORS and CSRF

CORS_ALLOWED_ORIGINS = [
    origin.strip()
    for origin in os.getenv(
        "CORS_ALLOWED_ORIGINS",
        "http://127.0.0.1:5173,http://localhost:5173",
    ).split(",")
    if origin.strip()
]

CORS_ALLOW_CREDENTIALS = True

CSRF_TRUSTED_ORIGINS = [
    origin.strip()
    for origin in os.getenv(
        "CSRF_TRUSTED_ORIGINS",
        ",".join(CORS_ALLOWED_ORIGINS),
    ).split(",")
    if origin.strip()
]


# Production security

SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https")
SECURE_SSL_REDIRECT = (
    os.getenv("DJANGO_SECURE_SSL_REDIRECT", "False").lower() == "true"
)
SESSION_COOKIE_SECURE = not DEBUG
CSRF_COOKIE_SECURE = not DEBUG

SESSION_COOKIE_SAMESITE = os.getenv(
    "SESSION_COOKIE_SAMESITE",
    "Lax" if DEBUG else "None",
)

CSRF_COOKIE_SAMESITE = os.getenv(
    "CSRF_COOKIE_SAMESITE",
    "Lax" if DEBUG else "None",
)

if not DEBUG and (
    SESSION_COOKIE_SAMESITE != "None" or CSRF_COOKIE_SAMESITE != "None"
):
    raise ImproperlyConfigured(
        "HTTPS deployments require SESSION_COOKIE_SAMESITE=None and "
        "CSRF_COOKIE_SAMESITE=None for cross-site frontend API requests."
    )

SESSION_COOKIE_HTTPONLY = True
CSRF_COOKIE_HTTPONLY = False


# Django REST Framework

REST_FRAMEWORK = {
    'DEFAULT_AUTHENTICATION_CLASSES': [
        'rest_framework.authentication.SessionAuthentication',
        'rest_framework.authentication.BasicAuthentication',
    ],
    'DEFAULT_PERMISSION_CLASSES': [
        'rest_framework.permissions.AllowAny',
    ],
    'DEFAULT_SCHEMA_CLASS': 'drf_spectacular.openapi.AutoSchema',
    'EXCEPTION_HANDLER': 'apps.core.exceptions.json_exception_handler',
    'DEFAULT_PAGINATION_CLASS': 'rest_framework.pagination.PageNumberPagination',
    'PAGE_SIZE': 12,
    'DEFAULT_FILTER_BACKENDS': [
        'django_filters.rest_framework.DjangoFilterBackend',
        'rest_framework.filters.SearchFilter',
        'rest_framework.filters.OrderingFilter',
    ],
    'DEFAULT_THROTTLE_RATES': {
        'ai_public': '60/hour',
        'ai_history': '120/hour',
        'ai_tryon': '10/hour',
    },
}

AI_TEXT_PROVIDER = os.getenv(
    "AI_TEXT_PROVIDER",
    os.getenv("AI_PROVIDER", "catalog"),
).strip().lower()
if AI_TEXT_PROVIDER not in {"catalog", "groq"}:
    raise ImproperlyConfigured(
        "AI_TEXT_PROVIDER/AI_PROVIDER must be 'catalog' or 'groq'."
    )

GROQ_API_KEY = os.getenv("GROQ_API_KEY", "").strip()
GROQ_MODEL = os.getenv("GROQ_MODEL", "").strip()
GROQ_VISION_MODEL = os.getenv("GROQ_VISION_MODEL", "").strip()
GROQ_API_BASE_URL = os.getenv(
    "GROQ_API_BASE_URL",
    "https://api.groq.com/openai/v1",
).strip().rstrip("/")

try:
    GROQ_API_TIMEOUT_SECONDS = float(os.getenv("GROQ_API_TIMEOUT_SECONDS", "20"))
    GROQ_API_MAX_RETRIES = int(os.getenv("GROQ_API_MAX_RETRIES", "1"))
    TRYON_TIMEOUT_SECONDS = float(os.getenv("TRYON_TIMEOUT_SECONDS", "20"))
    TRYON_MAX_RETRIES = int(os.getenv("TRYON_MAX_RETRIES", "1"))
except ValueError as exc:
    raise ImproperlyConfigured(
        "AI provider timeouts and retry counts must be valid numbers."
    ) from exc

if not math.isfinite(GROQ_API_TIMEOUT_SECONDS) or not 1 <= GROQ_API_TIMEOUT_SECONDS <= 120:
    raise ImproperlyConfigured(
        "GROQ_API_TIMEOUT_SECONDS must be between 1 and 120."
    )
if not math.isfinite(TRYON_TIMEOUT_SECONDS) or not 1 <= TRYON_TIMEOUT_SECONDS <= 120:
    raise ImproperlyConfigured(
        "TRYON_TIMEOUT_SECONDS must be between 1 and 120."
    )
if not 0 <= GROQ_API_MAX_RETRIES <= 2:
    raise ImproperlyConfigured("GROQ_API_MAX_RETRIES must be between 0 and 2.")
if not 0 <= TRYON_MAX_RETRIES <= 2:
    raise ImproperlyConfigured("TRYON_MAX_RETRIES must be between 0 and 2.")

TRYON_PROVIDER_URL = os.getenv("TRYON_PROVIDER_URL", "").strip()
TRYON_API_KEY = os.getenv("TRYON_API_KEY", "").strip()
TRYON_ALLOWED_RESULT_HOSTS = [
    host.strip().lower()
    for host in os.getenv("TRYON_ALLOWED_RESULT_HOSTS", "").split(",")
    if host.strip()
]


# API Documentation

SPECTACULAR_SETTINGS = {
    'TITLE': 'AI Fashion API',
    'DESCRIPTION': 'REST API foundation for AI Personal Stylist and Smart Fashion Store.',
    'VERSION': '1.0.0',
    'SERVE_INCLUDE_SCHEMA': False,
}


# Email

EMAIL_BACKEND = os.getenv(
    "EMAIL_BACKEND",
    os.getenv(
        "DJANGO_EMAIL_BACKEND",
        "django.core.mail.backends.console.EmailBackend",
    ),
)
EMAIL_HOST = os.getenv("EMAIL_HOST", "").strip()
EMAIL_PORT = int(os.getenv("EMAIL_PORT", "587"))
EMAIL_USE_TLS = os.getenv("EMAIL_USE_TLS", "True").lower() == "true"
EMAIL_USE_SSL = os.getenv("EMAIL_USE_SSL", "False").lower() == "true"
EMAIL_HOST_USER = os.getenv("EMAIL_HOST_USER", "").strip()
EMAIL_HOST_PASSWORD = os.getenv("EMAIL_HOST_PASSWORD", "")
DEFAULT_FROM_EMAIL = os.getenv(
    "DEFAULT_FROM_EMAIL",
    EMAIL_HOST_USER or "webmaster@localhost",
).strip()


# Frontend and Google OAuth

FRONTEND_URL = os.getenv(
    "FRONTEND_URL",
    "http://127.0.0.1:5173",
).rstrip("/")

GOOGLE_CLIENT_ID = os.getenv("GOOGLE_CLIENT_ID", "").strip()
GOOGLE_CLIENT_SECRET = os.getenv("GOOGLE_CLIENT_SECRET", "").strip()
GOOGLE_REDIRECT_URI = os.getenv("GOOGLE_REDIRECT_URI", "").strip()
