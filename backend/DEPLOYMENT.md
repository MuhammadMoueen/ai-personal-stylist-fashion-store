# Local Django backend

The backend uses Django, Django REST Framework, and the existing SQLite
database at `backend/db.sqlite3`. Database connection URLs do not change the
database engine. Do not copy a backup over the active database unless a
separate, approved recovery decision requires it.

## Local setup

1. Copy `.env.example` to `.env` and set a unique local `DJANGO_SECRET_KEY`.
   Keep `.env` private and out of source control.
2. From `backend`, install dependencies in the project's Python environment:

   ```powershell
   .\.venv\Scripts\python.exe -m pip install -r requirements.txt
   ```

3. Check configuration and run the backend:

   ```powershell
   .\.venv\Scripts\python.exe manage.py check
   .\.venv\Scripts\python.exe manage.py runserver 127.0.0.1:8000
   ```

4. Configure the frontend's `VITE_API_BASE_URL` as
   `http://127.0.0.1:8000/api/v1` for local integration.

The example environment uses local development defaults: `DEBUG=True`,
HTTP without SSL redirection, local CORS/CSRF origins, and filesystem media
storage. Keep those settings local. Configure production security deliberately
if this backend is hosted elsewhere.

## Environment variables

| Variable | Purpose |
| --- | --- |
| `DJANGO_SECRET_KEY` | Django signing key. Generate a unique value; do not commit it. |
| `DJANGO_DEBUG` | Django debug mode; keep `True` only for local development. |
| `DJANGO_ALLOWED_HOSTS` | Comma-separated request hostnames, without schemes or paths. |
| `DJANGO_SECURE_SSL_REDIRECT` | Enable HTTPS redirects only when the server is configured for HTTPS. |
| `SESSION_COOKIE_SAMESITE`, `CSRF_COOKIE_SAMESITE` | Use `None` for the HTTPS frontend/backend cross-site session; local HTTP development uses `Lax`. |
| `CORS_ALLOWED_ORIGINS` | Exact browser frontend origins, including scheme. |
| `CSRF_TRUSTED_ORIGINS` | Exact trusted origins for unsafe browser requests. |
| `FRONTEND_URL` | Frontend origin used for OAuth completion redirects. |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URI` | Existing Google OAuth integration settings. Keep the secret in the backend environment only. |
| `DJANGO_EMAIL_BACKEND` | Optional Django email backend; defaults to console output. |
| `COURIER_TRACKING_URL_TEMPLATE` | Optional tracking-link template used by shipping. |
| `DJANGO_MEDIA_STORAGE` | `local` by default. Set to `cloudinary` only to explicitly use the existing Cloudinary integration. |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Required together when `DJANGO_MEDIA_STORAGE=cloudinary`. |
| `TRYON_PROVIDER_URL`, `TRYON_API_KEY`, `TRYON_TIMEOUT_SECONDS` | Existing optional Virtual Try-On provider settings. |
| `GROQ_API_KEY`, `GROQ_MODEL`, `GROQ_VISION_MODEL` | Server-side Groq credentials and model IDs. |
| `GROQ_API_BASE_URL`, `GROQ_API_TIMEOUT_SECONDS`, `GROQ_API_MAX_RETRIES` | Groq endpoint and bounded HTTP retry settings. |

## Google OAuth callback setup

The Google OAuth client must list the backend callback URL as an authorized
redirect URI. Do not register the frontend route
`/auth/google/callback`; that route is where Django sends the browser after the
backend has completed and validated Google OAuth.

For local development, use the matching origins below and add the callback
URL to the Google OAuth client's authorized redirect URIs:

```text
FRONTEND_URL=http://localhost:5173
GOOGLE_REDIRECT_URI=http://localhost:8000/api/v1/auth/google/callback/
```

In the deployed backend environment, set `GOOGLE_REDIRECT_URI` to the exact
public HTTPS URL of the backend callback and add that exact URL to Google
Cloud Console. Set `FRONTEND_URL` to the canonical frontend domain. Keep the
OAuth client secret in the backend environment only. The repository-level
Vercel configuration builds the frontend and rewrites deep links, including
`/auth/google/callback`, to the SPA entry point.

For production, set `DJANGO_DEBUG=False`, `SESSION_COOKIE_SAMESITE=None`, and
`CSRF_COOKIE_SAMESITE=None`. With debug disabled, Django emits Secure cookies;
the session cookie remains HttpOnly. The frontend and backend are on different
sites, so `Lax` cookies are not sent with the frontend's credentialed API
fetches. Keep the session cookie host-only; do not set a cookie domain shared
with the frontend.

`DATABASE_URL`, `DIRECT_URL`, and `DJANGO_DATABASE_ROLE` are not used. Django
always opens `db.sqlite3` in this backend directory.

The already-applied catalog migration retains its historical PostgreSQL
vendor guard. It is not a database connection setting; the active Django
configuration cannot select PostgreSQL, and the migration file is retained
unchanged.

## Existing AI features and API integrations

The outfit recommendation and size recommendation services remain application
features. Groq ranks only active catalog candidates when `AI_PROVIDER=groq`
and `GROQ_API_KEY` plus `GROQ_MODEL` are configured. Virtual Try-On can call
a separately configured provider using `TRYON_PROVIDER_URL` and
`TRYON_API_KEY`; without a provider, its external image-processing result
cannot be verified locally. Do not put AI provider keys in frontend variables.

## Database and media preservation

The active SQLite database, database backups, migration fixture and manifest,
media archive, and current media tree are retained. The backups and archives
are recovery material and are not used as Django's active database. The local
media directory remains the default storage. Cloudinary is still available
only as an explicit opt-in and its upload/verify command is not run by the
local setup above.

No schema migration or database restore is needed to select SQLite: the
existing database file is already the configured database. Before any future
restore or cleanup of database/media backups, compare the affected records and
files and retain a recoverable copy.
