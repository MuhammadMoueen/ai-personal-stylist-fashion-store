import hashlib
import posixpath
from pathlib import Path

import cloudinary
import cloudinary.api
import cloudinary.uploader
from cloudinary.exceptions import NotFound
from django.conf import settings
from django.core.management import BaseCommand, CommandError


IMAGE_SUFFIXES = {".jpg", ".jpeg", ".webp", ".png", ".gif", ".bmp", ".tif", ".tiff", ".ico"}


class Command(BaseCommand):
    help = (
        "Upload or verify existing media in Cloudinary without overwriting "
        "assets already stored there."
    )

    def add_arguments(self, parser):
        parser.add_argument("action", choices=("upload", "verify"))
        parser.add_argument(
            "--dry-run",
            action="store_true",
            help="List the number of source images without contacting Cloudinary.",
        )

    def handle(self, action, **options):
        if settings.STORAGES["default"]["BACKEND"] != (
            "apps.core.storage.ProjectMediaCloudinaryStorage"
        ):
            raise CommandError(
                "Configure all Cloudinary credentials before running this command."
            )
        cloudinary_settings = settings.CLOUDINARY_STORAGE
        if not all(
            cloudinary_settings.get(name)
            for name in ("CLOUD_NAME", "API_KEY", "API_SECRET")
        ):
            raise CommandError(
                "Configure all Cloudinary credentials before running this command."
            )
        cloudinary.config(
            cloud_name=cloudinary_settings["CLOUD_NAME"],
            api_key=cloudinary_settings["API_KEY"],
            api_secret=cloudinary_settings["API_SECRET"],
            secure=True,
        )

        media_root = Path(settings.MEDIA_ROOT)
        if not media_root.is_dir():
            raise CommandError(f"Media directory does not exist: {media_root}")

        paths = sorted(media_root.rglob("*"))
        if any(path.is_symlink() for path in paths):
            raise CommandError("Media directory must not contain symbolic links.")
        files = [path for path in paths if path.is_file()]
        unsupported = [path for path in files if path.suffix.lower() not in IMAGE_SUFFIXES]
        if unsupported:
            raise CommandError(
                f"Found {len(unsupported)} unsupported media file(s); only image "
                "files can be synchronized by this command."
            )

        if options["dry_run"]:
            self.stdout.write(
                self.style.WARNING(
                    f"Dry run: found {len(files)} image file(s); no network requests "
                    "or changes were made."
                )
            )
            return

        missing = []
        for path in files:
            public_id = self.public_id(path, media_root)
            if action == "upload":
                self.upload_if_missing(path, public_id)
            elif not self.matches_remote(path, public_id):
                missing.append(public_id)

        if missing:
            sample = ", ".join(missing[:5])
            raise CommandError(
                f"{len(missing)} Cloudinary image(s) are missing or differ from the "
                f"local source. Examples: {sample}"
            )

        self.stdout.write(
            self.style.SUCCESS(
                f"Verified {len(files)} image file(s) in Cloudinary."
                if action == "verify"
                else f"Uploaded or verified {len(files)} image file(s) in Cloudinary."
            )
        )

    @staticmethod
    def public_id(path, media_root):
        relative = path.relative_to(media_root).with_suffix("").as_posix()
        configured_prefix = settings.CLOUDINARY_STORAGE.get(
            "PREFIX",
            settings.MEDIA_URL,
        )
        prefix = configured_prefix.strip("/")
        return posixpath.join(prefix, relative) if prefix else relative

    def upload_if_missing(self, path, public_id):
        resource = self.get_remote_resource(public_id)
        if resource is not None:
            if self.resource_matches(path, public_id, resource):
                return
            raise CommandError(
                f"Cloudinary already contains a different asset at {public_id}; "
                "refusing to overwrite it."
            )

        with path.open("rb") as source:
            uploaded = cloudinary.uploader.upload(
                source,
                public_id=public_id,
                resource_type="image",
                tags=settings.CLOUDINARY_STORAGE.get("MEDIA_TAG", "media"),
                overwrite=False,
                unique_filename=False,
                use_filename=False,
            )
        if uploaded.get("public_id") != public_id:
            raise CommandError(
                f"Cloudinary returned an unexpected public ID for {public_id}."
            )
        if not self.resource_matches(path, public_id, uploaded):
            raise CommandError(
                f"Cloudinary upload verification failed for {public_id}."
            )
        self.stdout.write(f"Uploaded {public_id}")

    @staticmethod
    def matches_remote(path, public_id):
        resource = Command.get_remote_resource(public_id)
        return resource is not None and Command.resource_matches(
            path,
            public_id,
            resource,
        )

    @staticmethod
    def get_remote_resource(public_id):
        try:
            return cloudinary.api.resource(public_id, resource_type="image")
        except NotFound:
            return None

    @staticmethod
    def resource_matches(path, public_id, resource):
        return (
            resource.get("public_id") == public_id
            and resource.get("bytes") == path.stat().st_size
            and str(resource.get("etag", "")).strip('"') == Command.file_etag(path)
        )

    @staticmethod
    def file_etag(path):
        digest = hashlib.md5()
        with path.open("rb") as source:
            for chunk in iter(lambda: source.read(1024 * 1024), b""):
                digest.update(chunk)
        return digest.hexdigest()
