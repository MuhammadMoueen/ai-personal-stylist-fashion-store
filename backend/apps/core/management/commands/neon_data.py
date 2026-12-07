import hashlib
import json
import tempfile
from copy import deepcopy
from pathlib import Path

from django.apps import apps
from django.conf import settings
from django.core import serializers
from django.core.management import BaseCommand, CommandError, call_command
from django.db import connection, connections, transaction
from django.db.migrations.executor import MigrationExecutor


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


def fixture_manifest_from_items(fixture_items):
    items_by_model = {}
    for item in fixture_items:
        items_by_model.setdefault(item["model"], []).append(item)

    counts = {}
    primary_key_digests = {}
    relationships = {}
    for model in data_models(include_auto_created=True):
        label = model._meta.label_lower
        items = items_by_model.get(label, [])
        counts[label] = len(items)
        canonical_primary_keys = json.dumps(
            [str(pk) for pk in sorted(item["pk"] for item in items)],
            separators=(",", ":"),
        )
        primary_key_digests[label] = hashlib.sha256(
            canonical_primary_keys.encode("utf-8")
        ).hexdigest()
        for field in model._meta.get_fields():
            if field.concrete and (field.many_to_one or field.one_to_one):
                key = f"{label}.{field.name}"
                relationships[key] = sum(
                    item["fields"].get(field.name) is not None for item in items
                )
    return {
        "counts": counts,
        "primary_key_digests": primary_key_digests,
        "relationships": relationships,
    }


class Command(BaseCommand):
    help = (
        "Export SQLite data, safely import it into a migrated Neon database, "
        "or verify the imported records."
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
        self.import_fixture_into_database(
            fixture_path,
            manifest,
            using="default",
            verbosity=verbosity,
        )

    def import_fixture_into_database(
        self,
        fixture_path,
        manifest,
        *,
        using,
        verbosity=0,
    ):
        fixture_items = self.read_fixture(fixture_path)
        self.ensure_migrations_applied(using)
        mappings, complete = self.resolve_reference_mappings(
            fixture_items,
            using=using,
            create_missing_collections=False,
        )
        if complete and not self.manifest_differences(
            manifest,
            fixture_items,
            mappings,
            using=using,
        ):
            self.stdout.write(
                self.style.SUCCESS(
                    "Neon catalog already matches the SQLite fixture; "
                    "no records changed."
                )
            )
            return

        self.ensure_importable_target(fixture_items, using=using)
        with transaction.atomic(using=using):
            mappings, complete = self.resolve_reference_mappings(
                fixture_items,
                using=using,
                create_missing_collections=True,
            )
            if not complete:
                raise CommandError(
                    "Could not map every fixture collection and framework record."
                )
            self.load_fixture_items(
                fixture_items,
                mappings,
                using=using,
                verbosity=verbosity,
            )
            connections[using].check_constraints()
            self.verify_manifest(
                manifest,
                fixture_items,
                mappings,
                using=using,
            )

        self.stdout.write(
            self.style.SUCCESS(
                "Neon catalog import completed; catalog counts, primary keys, "
                "relationships, and database constraints match the fixture."
            )
        )

    def verify_fixture(self, fixture_path):
        if connection.vendor != "postgresql":
            raise CommandError("Verification requires a PostgreSQL DATABASE_URL.")
        manifest_path = self.manifest_path(fixture_path)
        if not manifest_path.is_file():
            raise CommandError(f"Migration manifest not found: {manifest_path}")
        manifest = self.read_manifest(manifest_path)
        fixture_items = self.read_fixture(fixture_path)
        self.ensure_migrations_applied("default")
        mappings, complete = self.resolve_reference_mappings(
            fixture_items,
            using="default",
            create_missing_collections=False,
        )
        if not complete:
            raise CommandError(
                "Could not map every fixture collection and framework record."
            )
        self.verify_manifest(
            manifest,
            fixture_items,
            mappings,
            using="default",
        )
        connections["default"].check_constraints()
        self.stdout.write(
            self.style.SUCCESS(
                "PostgreSQL catalog counts, primary keys, relationships, and "
                "database constraints match the SQLite fixture."
            )
        )

    def ensure_migrations_applied(self, using):
        executor = MigrationExecutor(connections[using])
        pending = executor.migration_plan(executor.loader.graph.leaf_nodes())
        if pending:
            first = pending[0][0]
            raise CommandError(
                "Apply all migrations before importing the fixture; pending "
                f"migration: {first.app_label}.{first.name}"
            )

    def ensure_importable_target(self, fixture_items, using):
        collection_model = apps.get_model("catalog", "Collection")
        fixture_collection_slugs = {
            item["fields"].get("slug")
            for item in fixture_items
            if item["model"] == "catalog.collection"
        }
        existing_slugs = set(
            collection_model.objects.using(using).values_list("slug", flat=True)
        )
        required_seed_slugs = {
            "winter-collection",
            "summer-collection",
            "ethnic-collection",
            "casual-collection",
        }
        if not required_seed_slugs.issubset(existing_slugs):
            raise CommandError(
                "Refusing to import: one or more migration-seeded collections "
                "are missing."
            )
        if not existing_slugs.issubset(fixture_collection_slugs):
            raise CommandError(
                "Refusing to import: Neon contains a collection not present in "
                "the verified fixture."
            )

        existing_tables = set(connections[using].introspection.table_names())
        populated = []
        for model in data_models(include_auto_created=True):
            if (
                model._meta.app_label != "catalog"
                or model._meta.model_name == "collection"
            ):
                continue
            if model._meta.db_table not in existing_tables:
                continue
            count = model._base_manager.using(using).count()
            if count:
                populated.append(f"{model._meta.label_lower}={count}")
        if populated:
            raise CommandError(
                "Refusing to import into a database with unexpected application "
                "records. Existing records were not changed: "
                + ", ".join(populated)
            )

    def resolve_reference_mappings(
        self,
        fixture_items,
        *,
        using,
        create_missing_collections,
    ):
        mappings = {}
        complete = True
        collection_model = apps.get_model("catalog", "Collection")
        collection_mapping = {}
        collection_items = [
            item for item in fixture_items if item["model"] == "catalog.collection"
        ]
        seen_slugs = set()
        for item in collection_items:
            fields = item["fields"]
            slug = fields.get("slug")
            if not slug:
                raise CommandError("Fixture collection is missing its stable slug.")
            if slug in seen_slugs:
                raise CommandError(f"Fixture contains a duplicate collection slug: {slug}")
            seen_slugs.add(slug)
            existing = collection_model.objects.using(using).filter(slug=slug).first()
            if existing is None:
                same_name = collection_model.objects.using(using).filter(
                    name=fields.get("name")
                )
                if same_name.exists():
                    raise CommandError(
                        f"Collection name conflicts with a different slug: "
                        f"{fields.get('name')}"
                    )
                if not create_missing_collections:
                    complete = False
                    continue
                deserialized = next(
                    serializers.deserialize(
                        "json",
                        json.dumps([item]),
                        using=using,
                    )
                )
                deserialized.object.pk = None
                deserialized.object.save(using=using, force_insert=True)
                existing = deserialized.object
            elif existing.name != fields.get("name"):
                raise CommandError(
                    f"Collection slug is already assigned to another name: {slug}"
                )
            collection_mapping[str(item["pk"])] = existing.pk
        if collection_items:
            mappings["catalog.collection"] = collection_mapping

        return mappings, complete

    def load_fixture_items(self, fixture_items, mappings, *, using, verbosity):
        remapped_items = deepcopy(fixture_items)
        load_items = []
        for item in remapped_items:
            model_label = item["model"]
            model = apps.get_model(model_label)
            if (
                model._meta.app_label != "catalog"
                or model._meta.model_name == "collection"
            ):
                continue
            for field in model._meta.get_fields():
                if not field.concrete or not (field.many_to_one or field.one_to_one):
                    continue
                reference_mapping = mappings.get(
                    field.remote_field.model._meta.label_lower
                )
                source_pk = item["fields"].get(field.name)
                if reference_mapping is not None and source_pk is not None:
                    target_pk = reference_mapping.get(str(source_pk))
                    if target_pk is None:
                        raise CommandError(
                            f"Missing stable-key mapping for "
                            f"{field.remote_field.model._meta.label_lower} "
                            f"primary key {source_pk}."
                        )
                    item["fields"][field.name] = target_pk
            load_items.append(item)

        with tempfile.TemporaryDirectory(prefix="neon-fixture-import-") as temp_dir:
            staged_fixture = Path(temp_dir) / "fixture.json"
            staged_fixture.write_text(json.dumps(load_items), encoding="utf-8")
            call_command(
                "loaddata",
                str(staged_fixture),
                database=using,
                verbosity=verbosity,
            )

    def manifest_differences(self, expected, fixture_items, mappings, *, using):
        actual = fixture_manifest(using)
        transformed = {
            category: {
                key: value
                for key, value in expected.get(category, {}).items()
                if key == "catalog" or key.startswith("catalog.")
            }
            for category in ("counts", "primary_key_digests", "relationships")
        }
        items_by_model = {}
        for item in fixture_items:
            items_by_model.setdefault(item["model"], []).append(item)
        for model_label, mapping in mappings.items():
            if model_label not in transformed.get("primary_key_digests", {}):
                continue
            mapped_pks = [
                mapping.get(str(item["pk"]))
                for item in items_by_model.get(model_label, [])
            ]
            if any(pk is None for pk in mapped_pks):
                raise CommandError(
                    f"Incomplete primary-key mapping for {model_label}."
                )
            canonical_primary_keys = json.dumps(
                [str(pk) for pk in sorted(mapped_pks)],
                separators=(",", ":"),
            )
            transformed["primary_key_digests"][model_label] = hashlib.sha256(
                canonical_primary_keys.encode("utf-8")
            ).hexdigest()

        for category in ("counts", "primary_key_digests", "relationships"):
            expected_values = transformed.get(category, {})
            actual_values = {
                key: value
                for key, value in actual[category].items()
                if key == "catalog" or key.startswith("catalog.")
            }
            differences = [
                f"{key}: SQLite={value}, PostgreSQL={actual_values.get(key, 0)}"
                for key, value in expected_values.items()
                if actual_values.get(key) != value
            ]
            if differences:
                return differences
        return []

    def verify_manifest(self, expected, fixture_items, mappings, *, using):
        differences = self.manifest_differences(
            expected,
            fixture_items,
            mappings,
            using=using,
        )
        if differences:
            raise CommandError(
                "Fixture verification failed: " + "; ".join(differences)
            )

    @staticmethod
    def read_fixture(fixture_path):
        try:
            fixture_items = json.loads(fixture_path.read_text(encoding="utf-8"))
        except (OSError, json.JSONDecodeError) as exc:
            raise CommandError(f"Could not read fixture: {exc}") from exc
        if not isinstance(fixture_items, list):
            raise CommandError("Fixture must contain a JSON list.")
        return fixture_items

    @staticmethod
    def manifest_path(fixture_path):
        return fixture_path.with_suffix(fixture_path.suffix + ".manifest.json")

    @staticmethod
    def read_manifest(manifest_path):
        try:
            return json.loads(manifest_path.read_text(encoding="utf-8"))
        except (OSError, json.JSONDecodeError) as exc:
            raise CommandError(f"Could not read migration manifest: {exc}") from exc
