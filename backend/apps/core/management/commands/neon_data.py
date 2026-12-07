import hashlib
import json
import tempfile
from pathlib import Path

from django.apps import apps
from django.conf import settings
from django.core import serializers
from django.core.management import BaseCommand, CommandError, call_command
from django.db import connection, connections, transaction
from django.test.utils import override_settings


DEFAULT_FIXTURE = Path(settings.BASE_DIR) / "backups" / "neon-migration.json"
DEFAULT_SOURCE_SQLITE = Path(settings.BASE_DIR) / "db.sqlite3"


def data_models(include_auto_created=False):
    return [
        model
        for model in apps.get_models(include_auto_created=include_auto_created)
        if not model._meta.proxy
        and not model._meta.abstract
        and model._meta.managed
    ]


def fixture_manifest(using):
    models = data_models(include_auto_created=True)
    counts = {
        model._meta.label_lower: model._base_manager.using(using).count()
        for model in models
    }
    primary_key_digests = {}
    relationships = {}
    for model in models:
        queryset = model._base_manager.using(using)
        primary_keys = queryset.order_by("pk").values_list("pk", flat=True)
        canonical_primary_keys = json.dumps(
            [str(primary_key) for primary_key in primary_keys],
            separators=(",", ":"),
        )
        primary_key_digests[model._meta.label_lower] = hashlib.sha256(
            canonical_primary_keys.encode("utf-8")
        ).hexdigest()
        for field in model._meta.get_fields():
            if field.concrete and (field.many_to_one or field.one_to_one):
                key = f"{model._meta.label_lower}.{field.name}"
                relationships[key] = queryset.filter(
                    **{f"{field.name}__isnull": False}
                ).count()
    return {
        "counts": counts,
        "primary_key_digests": primary_key_digests,
        "relationships": relationships,
    }


class Command(BaseCommand):
    help = (
        "Export SQLite data to a primary-key-preserving fixture, import it into "
        "an empty Neon database, or verify the imported records."
    )

    def add_arguments(self, parser):
        parser.add_argument("action", choices=("export", "import", "verify"))
        parser.add_argument(
            "--fixture",
            default=str(DEFAULT_FIXTURE),
            help="Path to the JSON fixture (stored under backend/backups by default).",
        )
        parser.add_argument(
            "--source-sqlite",
            default=str(DEFAULT_SOURCE_SQLITE),
            help="Path to the original SQLite database used by the export action.",
        )

    def handle(self, *args, **options):
        fixture_path = Path(options["fixture"]).expanduser().resolve()
        action = options["action"]
        if action == "export":
            source_path = Path(options["source_sqlite"]).expanduser().resolve()
            self.export_fixture(fixture_path, source_path)
        elif action == "import":
            self.import_fixture(fixture_path, options["verbosity"])
        else:
            self.verify_fixture(fixture_path)

    def export_fixture(self, fixture_path, source_path):
        if not source_path.is_file():
            raise CommandError(
                f"Source SQLite database not found: {source_path}"
            )
        if fixture_path.exists() or self.manifest_path(fixture_path).exists():
            raise CommandError(
                f"Fixture or manifest already exists at {fixture_path}; "
                "move it aside before exporting again."
            )

        source_alias = "migration_source"
        source_database = connections["default"].settings_dict.copy()
        source_database.update(
            {
                "ENGINE": "django.db.backends.sqlite3",
                "NAME": source_path,
                "USER": "",
                "PASSWORD": "",
                "HOST": "",
                "PORT": "",
                "OPTIONS": {},
                "CONN_MAX_AGE": 0,
                "CONN_HEALTH_CHECKS": False,
            }
        )
        connections.databases[source_alias] = source_database
        source_connection = connections[source_alias]
        with source_connection.cursor() as cursor:
            cursor.execute("PRAGMA integrity_check")
            integrity = cursor.fetchone()[0]
        if integrity != "ok":
            raise CommandError(f"SQLite integrity check failed: {integrity}")

        fixture_items = []
        for model in data_models(include_auto_created=True):
            fields = [
                field.name
                for field in model._meta.concrete_fields
                if not field.primary_key
            ]
            serialized_model = serializers.serialize(
                "json",
                model._base_manager.using(source_alias).all().iterator(),
                fields=fields,
            )
            fixture_items.extend(json.loads(serialized_model))
        fixture_json = json.dumps(fixture_items, indent=2)
        manifest = fixture_manifest(source_alias)
        source_connection.close()

        fixture_path.parent.mkdir(parents=True, exist_ok=True)
        fixture_path.write_text(fixture_json, encoding="utf-8")
        self.manifest_path(fixture_path).write_text(
            json.dumps(manifest, indent=2, sort_keys=True),
            encoding="utf-8",
        )
        self.stdout.write(
            self.style.SUCCESS(
                f"Exported {sum(manifest['counts'].values())} records across "
                f"{len(manifest['counts'])} models to {fixture_path}. "
                "The fixture contains sensitive account data; do not commit it."
            )
        )

    def import_fixture(self, fixture_path, verbosity):
        if connection.vendor != "postgresql":
            raise CommandError("Import requires a PostgreSQL DATABASE_URL.")
        if settings.DATABASE_ROLE != "direct":
            raise CommandError(
                "Import must use the direct Neon connection. Set "
                "DJANGO_DATABASE_ROLE=direct and DIRECT_URL."
            )
        manifest_path = self.manifest_path(fixture_path)
        if not fixture_path.is_file() or not manifest_path.is_file():
            raise CommandError(
                f"Both fixture and manifest are required: {fixture_path} and "
                f"{manifest_path}"
            )

        manifest = self.read_manifest(manifest_path)
        self.ensure_empty_target()

        with tempfile.TemporaryDirectory(prefix="neon-migration-media-") as media_dir:
            migration_storages = {
                name: storage.copy() for name, storage in settings.STORAGES.items()
            }
            migration_storages["default"] = {
                "BACKEND": "django.core.files.storage.FileSystemStorage",
                "OPTIONS": {"location": media_dir},
            }
            with override_settings(STORAGES=migration_storages):
                call_command(
                    "migrate",
                    database="default",
                    interactive=False,
                    verbosity=verbosity,
                )

        call_command(
            "flush",
            database="default",
            interactive=False,
            inhibit_post_migrate=True,
            verbosity=verbosity,
        )
        with transaction.atomic(using="default"):
            call_command(
                "loaddata",
                str(fixture_path),
                database="default",
                verbosity=verbosity,
            )
            self.verify_manifest(manifest)
            connection.check_constraints()

        self.stdout.write(
            self.style.SUCCESS(
                "Neon import completed; model counts, primary keys, relationship "
                "counts, and database constraints match the SQLite export."
            )
        )

    def verify_fixture(self, fixture_path):
        if connection.vendor != "postgresql":
            raise CommandError("Verification requires a PostgreSQL DATABASE_URL.")
        manifest_path = self.manifest_path(fixture_path)
        if not manifest_path.is_file():
            raise CommandError(f"Migration manifest not found: {manifest_path}")
        manifest = self.read_manifest(manifest_path)
        self.verify_manifest(manifest)
        connection.check_constraints()
        self.stdout.write(
            self.style.SUCCESS(
                "PostgreSQL model counts, primary keys, relationship counts, "
                "and database constraints match the SQLite export."
            )
        )

    def ensure_empty_target(self):
        existing_tables = set(connection.introspection.table_names())
        populated = []
        for model in data_models(include_auto_created=True):
            if model._meta.db_table not in existing_tables:
                continue
            count = model._base_manager.using("default").count()
            if count:
                populated.append(f"{model._meta.label_lower}={count}")
        if populated:
            raise CommandError(
                "Refusing to import into a non-empty Neon database. Existing "
                "records were not changed: " + ", ".join(populated)
            )

    def verify_manifest(self, expected):
        actual = fixture_manifest("default")
        for category in ("counts", "primary_key_digests", "relationships"):
            if expected.get(category) != actual[category]:
                expected_values = expected.get(category, {})
                actual_values = actual[category]
                keys = sorted(set(expected_values) | set(actual_values))
                differences = [
                    f"{key}: SQLite={expected_values.get(key, 0)}, "
                    f"PostgreSQL={actual_values.get(key, 0)}"
                    for key in keys
                    if expected_values.get(key, 0) != actual_values.get(key, 0)
                ]
                raise CommandError(
                    f"{category.capitalize()} differ: " + "; ".join(differences)
                )

    @staticmethod
    def manifest_path(fixture_path):
        return fixture_path.with_suffix(fixture_path.suffix + ".manifest.json")

    @staticmethod
    def read_manifest(manifest_path):
        try:
            return json.loads(manifest_path.read_text(encoding="utf-8"))
        except (OSError, json.JSONDecodeError) as exc:
            raise CommandError(f"Could not read migration manifest: {exc}") from exc
