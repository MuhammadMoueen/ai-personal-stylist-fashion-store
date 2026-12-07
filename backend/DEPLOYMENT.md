# Vercel, Neon, media, and Google OAuth setup

This project is configured for a Vite frontend and Django/DRF backend deployed
as separate Vercel projects. Neon PostgreSQL is the production database.
SQLite remains the local-development database when `DATABASE_URL` is unset.
The application selects PostgreSQL whenever `DATABASE_URL` is set and refuses
to start on Vercel without PostgreSQL and persistent media configuration.

Do not run a deployment as part of this setup. No production credentials are
stored in this repository.

## Local setup

1. Keep the existing `backend/db.sqlite3` and `backend/media` unchanged.
   Verified pre-migration backups are in `backend/backups/`; that directory is
   intentionally excluded from Git.
2. Copy `backend/.env.example` to `backend/.env`. Keep `DATABASE_URL` and
   `DIRECT_URL` empty for local SQLite work. Generate a local-only Django
   secret key with:

   ```powershell
   .\.venv\Scripts\python.exe -c "from django.core.management.utils import get_random_secret_key; print(get_random_secret_key())"
   ```

   Put the generated value only in `backend/.env`.
3. Copy `frontend/.env.example` to `frontend/.env.local`.
4. Install the backend requirements in the project's existing Python
   environment and install frontend dependencies using the existing lockfile.

`backend/.env` and `frontend/.env.local` are local-only and must not be
committed. The frontend Vite variables are public; never put secrets in a
`VITE_` variable.

## Environment variables

| Variable | Where | Purpose |
| --- | --- | --- |
| `DJANGO_SECRET_KEY` | Backend local `.env`; Vercel backend | Django signing key. Generate a unique strong value for each environment; never reuse the example. |
| `DJANGO_DEBUG` | Backend local `.env`; Vercel backend | `True` only for local development; must be `False` on Vercel. |
| `DJANGO_ALLOWED_HOSTS` | Backend local `.env`; Vercel backend | Comma-separated request hostnames without schemes or paths. Set the exact production API hostname and any Vercel API hostname used. |
| `DATABASE_URL` | Vercel backend; optional local | Neon **pooled** PostgreSQL URL for application requests. If present, Django uses PostgreSQL. Do not put it in frontend variables. |
| `DIRECT_URL` | Secure local backend `.env` or Vercel backend environment | Neon **direct** PostgreSQL URL for schema/data migration commands only. Keep the runtime role set to `runtime`. |
| `DJANGO_DATABASE_ROLE` | Backend process | `runtime` selects `DATABASE_URL`; set to `direct` only in the shell running migration/import/verification commands, with `DIRECT_URL` set. |
| `CORS_ALLOWED_ORIGINS` | Backend local `.env`; Vercel backend | Exact frontend origins, comma-separated, including scheme and no trailing slash. |
| `CSRF_TRUSTED_ORIGINS` | Backend local `.env`; Vercel backend | Exact trusted frontend origins, comma-separated, including scheme. Usually the same values as CORS origins. |
| `SESSION_COOKIE_SAMESITE`, `CSRF_COOKIE_SAMESITE` | Backend local `.env`; Vercel backend | Use `Lax` locally. For cross-site Vercel project domains use `None` with HTTPS; custom frontend/API domains on the same site are recommended because browser third-party-cookie blocking can prevent authentication on `*.vercel.app`. |
| `FRONTEND_URL` | Backend local `.env`; Vercel backend | Public frontend origin used by OAuth completion redirects. |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Backend local `.env`; Vercel backend | Credentials for a Google OAuth **Web application** client. Enter only after creating the client in Google Cloud. |
| `GOOGLE_REDIRECT_URI` | Backend local `.env`; Vercel backend | Exact backend callback URI registered in Google Cloud; see the OAuth section below. |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Backend local `.env`; Vercel backend | Cloudinary credentials. All three are required together to enable persistent media storage; never place them in frontend variables. |
| `COURIER_TRACKING_URL_TEMPLATE` | Backend local `.env`; Vercel backend | Optional tracking-link template used by the shipping integration. |
| `TRYON_PROVIDER_URL`, `TRYON_API_KEY`, `TRYON_TIMEOUT_SECONDS` | Backend local `.env`; Vercel backend | Configure only when the external try-on provider is enabled; never put its API key in a Vite variable. |
| `DJANGO_EMAIL_BACKEND` | Backend local `.env`; Vercel backend | Optional email backend override. The current default is Django's console backend, which is not a production email delivery service. |
| `VITE_API_BASE_URL` | Frontend `.env.local`; Vercel frontend | Required for a production build; public backend API origin ending in `/api/v1`, for example `https://<your-api-host>/api/v1`. |

`VERCEL` and `VERCEL_ENV` are platform-provided detection variables and should
not be manually set. Never set secret values in frontend project variables.

## Vercel project configuration

Create two Vercel projects from this repository:

### Frontend

- Root Directory: `frontend`
- Framework Preset: Vite
- Build Command: `npm run build`
- Output Directory: `dist`
- Set `VITE_API_BASE_URL` to the backend API URL ending with `/api/v1`.
- Production builds fail unless that variable is an absolute HTTPS URL ending
  in `/api/v1` and contains no embedded credentials.

### Backend

- Root Directory: `backend`
- Framework Preset: Django, following
  [Vercel's Django deployment configuration](https://vercel.com/docs/frameworks/full-stack/django).
  `manage.py` is in this root and `config/wsgi.py` exposes `application`.
- The committed `.python-version` selects Python 3.14, supported by
  [Vercel Python Functions](https://vercel.com/docs/functions/runtimes/python/python-version)
  and [Django 6.1](https://docs.djangoproject.com/en/6.1/releases/6.1/).
- Do not add a legacy custom Python builder configuration unless the current
  Vercel dashboard requires it.
- Configure all required backend variables listed above in the Vercel project settings.
- In the backend Vercel project's Production environment, set these exact
  values (include any additional explicitly trusted frontend origins as
  comma-separated values only when needed):

  ```text
  CORS_ALLOWED_ORIGINS=https://aifashion.live,https://www.aifashion.live
  CSRF_TRUSTED_ORIGINS=https://aifashion.live,https://www.aifashion.live
  FRONTEND_URL=https://aifashion.live
  ```

  Add these variables to Preview or Development only if those deployments
  should accept requests from the production frontend. Do not use `*` or allow
  all origins. `CorsMiddleware` is already positioned before
  `CommonMiddleware`, and credentialed CORS is enabled; the exact origin
  allowlist permits browser requests and preflights.
- Set `DJANGO_DATABASE_ROLE=runtime`; keep `DATABASE_URL` pooled and use the
  direct URL only for separately invoked migration operations.
- Set `DJANGO_ALLOWED_HOSTS` to the backend's actual hostnames, such as the
  generated API hostname plus any API custom domain.
- The runtime uses Cloudinary for persistent uploaded media. Vercel's function
  filesystem is temporary and is not a media store.
- `STATIC_ROOT` is configured. Vercel's Django integration runs
  `collectstatic` during the build and serves collected static files from its
  CDN; the `staticfiles` storage remains separate from Cloudinary media storage.

### Health endpoints

`GET /` and `GET /health/` return a small `AI Fashion API` service-status
response. The existing `GET /api/v1/health/` endpoint remains available.
These process-level checks do not test database or third-party service
connectivity.

Use HTTPS custom domains where possible, preferably frontend and API hostnames
under the same registrable domain (for example `www.example.com` and
`api.example.com`). Then set the exact frontend origin in both CORS and CSRF
settings. Separate `*.vercel.app` domains are cross-site; `SameSite=None` and
`Secure` are configured by default on Vercel, but browsers can still block
third-party cookies. Verify login and cart/session behavior in the target
browsers before production use.

## Neon schema and existing SQLite data

The original SQLite database is not modified by the migration command. The
verified SQLite backup and media archive must be retained until destination
verification and a separate recovery decision are complete. A current source
snapshot is preserved at
`backups/db.sqlite3.pre-production-config-20261205-202729.sqlite3`; the older
pre-Neon snapshot is also retained because it did not match the current source.

The prepared `neon_data` management command supports export, import, and
verification:

1. Create a Neon database. Copy its pooled connection string to a secure
   environment variable named `DATABASE_URL` and its direct connection string
   to `DIRECT_URL`. Do not paste either value into source files, chat, or shell
   history.
2. From `backend`, export the original SQLite file:

   ```powershell
   .\.venv\Scripts\python.exe manage.py neon_data export
   ```

   The export explicitly reads `backend\db.sqlite3`, even if a Neon URL has
   also been added to the environment. It checks SQLite integrity and writes
   `backups\neon-migration.json` plus a row-count/relationship manifest. It
   exports managed Django model data; Django's `django_migrations` history is
   recreated from migration files rather than copied as application data. The
   fixture contains user password hashes and other private application data.
   Keep it private and do not commit it.
3. Before any schema or data changes, create a Neon testing branch from the
   current production branch and verify its endpoint and database identity in
   Neon Console. Confirm a recoverable production restore point exists. Do
   not run migration or import commands against production before those checks.
   In a separate PowerShell session, set `DIRECT_URL` securely and select the
   direct role for the testing-branch process:

   ```powershell
   $env:DJANGO_DATABASE_ROLE = "direct"
   ```

   Ensure `DIRECT_URL` points to the testing branch through a secure local
   environment mechanism. The migration and import commands refuse pooled
   runtime connections.
4. On the testing branch only, inspect `showmigrations` and
   `migrate --plan`, then apply pending migrations. PostgreSQL skips the
   migration-time sample-product import in `catalog.0005`; SQLite retains its
   existing migration behavior. This avoids combining deferred foreign-key
   trigger work with the migration's deferred index creation.
5. Import and verify:

   ```powershell
   .\.venv\Scripts\python.exe manage.py neon_data import
   .\.venv\Scripts\python.exe manage.py neon_data verify
   ```

   The importer requires all migrations to be applied and only writes catalog
   fixture records. It reconciles collections by slug, preserves the existing
   seeded collections, creates only missing fixture collections, and remaps
   collection relationships instead of relying on matching primary keys. It
   refuses to proceed if unexpected catalog records exist. It never runs
   migrations, flushes, or deletes records. Re-running after a verified
   successful import is a no-op; an incomplete or conflicting catalog state
   stops for manual review. Verification checks catalog counts, primary-key
   fingerprints, relationships, and database constraints.

Review the testing-branch migration and import counts, images, variants, and
collection assignments before considering production. Take and verify a
production recovery point, then repeat only the approved migration/import
steps against production. The repository has no Neon management access and
cannot create or verify branches or recovery points on your behalf.

These are preparation commands only. The Django schema migration history is
created from the project's migration files; application model rows and
relationships are copied from SQLite. No Neon connection, schema migration,
or data import is performed by this guide.
After a successful import, configure Vercel's runtime `DATABASE_URL` to the
pooled URL and leave `DJANGO_DATABASE_ROLE=runtime`.

### Media migration

The verified archive `backups/media-pre-neon-20261203.zip` preserves the
current 216 local media files; its contents were checked against the current
media tree. Configure all three Cloudinary credentials before switching the
backend to Cloudinary storage. Existing database image fields contain storage
names. Restore the archive contents to `media/` under `backend`, preserving
their relative paths, then run these commands from `backend` after
setting the rotated Cloudinary credentials in the local environment:

```powershell
.\.venv\Scripts\python.exe manage.py cloudinary_media upload --dry-run
.\.venv\Scripts\python.exe manage.py cloudinary_media upload
.\.venv\Scripts\python.exe manage.py cloudinary_media verify
```

The command uploads image files under stable public IDs derived from their
media-relative paths with the image extension omitted, skips matching existing
assets, and refuses to overwrite an existing asset with different content. It
does not delete assets or alter database rows. Confirm product, collection,
profile, and review image URLs through the API, then test a new upload and
deletion before production traffic is switched. No files have been uploaded to
Cloudinary yet.

## Google OAuth configuration and verification

The existing integration uses the Django endpoints
`/api/v1/auth/google/start/` and `/api/v1/auth/google/callback/`, with the
frontend completion route `/auth/google/callback`. The backend stores and
validates OAuth state, nonce, and PKCE verifier in the session; validates
Google's verified email and ID token; links a single matching existing account
after safety checks; and redirects the frontend to the safe `next` path. The
frontend then refreshes its authenticated-user state. Provider setup is still
required before live sign-in can be verified.

In Google Cloud Console:

1. Select or create your Google Cloud project and configure the OAuth consent
   screen. Use the minimum scopes already requested by this project:
   `openid`, `email`, and `profile`. Add authorized test users while the app
   is in testing, and complete Google's publishing/verification requirements
   applicable to your audience.
2. Create an OAuth client with application type **Web application**.
3. Add these **Authorized JavaScript origins**:
   - Local: `http://127.0.0.1:5173` (also add `http://localhost:5173` if using
     that frontend origin).
   - Production: `https://aifashion.live` and
     `https://www.aifashion.live`.
4. Add these **Authorized redirect URIs** (each must exactly equal
   `GOOGLE_REDIRECT_URI` in that environment):
   - Local: `http://127.0.0.1:8000/api/v1/auth/google/callback/`
   - Production:
     `https://ai-personal-stylist-fashion-store.vercel.app/api/v1/auth/google/callback/`
5. Put the issued Client ID and Client Secret in the backend environment only.
   Set `FRONTEND_URL` to the corresponding frontend origin. Never put the
   client secret in Vite variables, source control, or browser code.
6. For the production backend, set `GOOGLE_REDIRECT_URI` to the exact
   production callback above and `FRONTEND_URL=https://aifashion.live`. Test a
   new Google login, linking to an existing account with the same
   verified email, a cancelled login, and a mismatched/expired state. Verify
   the post-login path and session remain valid when the SPA calls the backend.

Provider-side and end-to-end OAuth verification still require the production
Vercel variables and Google Cloud origins/redirect URI to match exactly.

## Admin and Django management

There is no existing staff/superuser account in the inspected local SQLite
database, and this migration preparation does not create or alter users. After
the destination is migrated and verified, create your own account interactively
from `backend` using the direct URL for the selected database:

```powershell
$env:DJANGO_DATABASE_ROLE = "direct"
.\.venv\Scripts\python.exe manage.py createsuperuser
```

Sign in through the frontend at `/login`, then use `/admin/dashboard` for the
custom storefront workflows. Django's backend `/admin/` is the framework admin
interface and remains available to staff/superusers for registered models.
Neither interface can be verified against Neon until it is configured and an
authorized admin account exists.
