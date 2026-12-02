import base64
import json
import os
import urllib.error
import urllib.request
from decimal import Decimal
from urllib.parse import urlsplit

from django.db.models import Q

from apps.catalog.models import Product


def outfit_recommendations(preferences):
    occasion = str(preferences.get("occasion", "")).strip()
    style = str(preferences.get("style", "")).strip()
    season = str(preferences.get("season", "")).strip()
    preferred_color = str(preferences.get("color", "")).strip()
    categories = preferences.get("categories") or []
    min_budget = preferences.get("budget_min")
    max_budget = preferences.get("budget_max")

    if isinstance(categories, str):
        categories = [categories]

    queryset = (
        Product.objects.filter(status=Product.Status.ACTIVE)
        .filter(Q(stock_is_tracked=False) | Q(stock_quantity__gt=0))
        .select_related("category")
        .prefetch_related("images", "variants")
    )

    if categories:
        queryset = queryset.filter(
            Q(category__name__in=categories) | Q(category__slug__in=categories)
        ).distinct()
    if preferred_color:
        matching_ids = [
            product.id
            for product in queryset
            if preferred_color.lower()
            in [value.lower() for value in product.colors]
        ]
        queryset = queryset.filter(id__in=matching_ids)
    if min_budget is not None:
        queryset = queryset.filter(regular_price__gte=Decimal(str(min_budget)))
    if max_budget is not None:
        queryset = queryset.filter(regular_price__lte=Decimal(str(max_budget)))

    products = list(queryset[:24])

    def score(product):
        tags = product.storefront_data.get("tags", [])
        text = " ".join(
            [
                product.name,
                product.description,
                product.category.name if product.category else "",
                " ".join(tags),
                occasion,
                style,
                season,
                preferred_color,
            ]
        ).lower()
        points = 0
        for preference in (occasion, style, season, preferred_color):
            if preference and preference.lower() in text:
                points += 1
        if product.is_featured:
            points += 1
        return points

    products.sort(key=lambda product: (-score(product), product.effective_price))
    organized = []
    for product in products[:8]:
        first_image = product.images.first()
        organized.append(
            {
                "product_id": product.id,
                "legacy_id": product.legacy_id,
                "name": product.name,
                "slug": product.slug,
                "description": product.description,
                "category": product.category.name if product.category else None,
                "colors": product.colors,
                "sizes": product.sizes,
                "tags": product.storefront_data.get("tags", []),
                "regular_price": str(product.regular_price),
                "sale_price": str(product.sale_price) if product.sale_price is not None else None,
                "effective_price": str(product.effective_price),
                "stock_quantity": product.stock_quantity,
                "stock_is_tracked": product.stock_is_tracked,
                "image": first_image.image.url if first_image else None,
                "explanation": (
                    f"Selected from active, in-stock catalog data"
                    f"{' matching ' + preferred_color if preferred_color else ''}."
                ),
            }
        )
    return organized


def normalize_measurement(value, unit, family):
    value = Decimal(str(value))
    if family == "height" and unit.lower() == "in":
        return value * Decimal("2.54")
    if family == "weight" and unit.lower() == "lb":
        return value * Decimal("0.45359237")
    if family in {"bust", "waist", "hips"} and unit.lower() == "in":
        return value * Decimal("2.54")
    return value


def size_recommendation(measurements, units, fit_preference="Regular", product=None):
    required = ["height", "weight", "bust", "waist", "hips"]
    normalized = {}
    for field in required:
        raw = measurements.get(field)
        unit = units.get(f"{field}Unit", "cm" if field != "weight" else "kg")
        if raw in (None, ""):
            return None, "Missing required measurement.", 0
        try:
            value = Decimal(str(raw))
        except Exception:
            return None, f"{field.title()} must be a valid number.", 0
        if value <= 0:
            return None, f"{field.title()} must be a positive number.", 0
        normalized[field] = normalize_measurement(value, unit, field)

    height = float(normalized["height"])
    weight = float(normalized["weight"])
    bust = float(normalized["bust"])
    waist = float(normalized["waist"])
    hips = float(normalized["hips"])

    ranges = {
        "height": (100, 230),
        "weight": (25, 250),
        "bust": (60, 180),
        "waist": (40, 180),
        "hips": (50, 200),
    }
    for field, (minimum, maximum) in ranges.items():
        raw_normalized = normalized[field]
        if float(raw_normalized) < minimum or float(raw_normalized) > maximum:
            return None, f"{field.title()} is outside the supported reasonable range.", 0

    available_sizes = []
    if product:
        available_sizes = list(product.sizes)
        if not available_sizes:
            available_sizes = list(
                dict.fromkeys(
                    variant.size
                    for variant in product.variants.filter(is_active=True)
                    if variant.size
                )
            )
    if available_sizes:
        size_order = ["XS", "S", "M", "L", "XL", "XXL", "2XL", "3XL"]
        def sort_key(size):
            upper = size.upper()
            return size_order.index(upper) if upper in size_order else 99

        chest = max(bust, hips)
        thresholds = {
            "XS": 78,
            "S": 86,
            "M": 96,
            "L": 106,
            "XL": 116,
            "XXL": 126,
            "2XL": 126,
            "3XL": 136,
        }
        estimated = "XS"
        for size_name, threshold in thresholds.items():
            if chest >= threshold:
                estimated = size_name
        ranked = sorted(available_sizes, key=sort_key)
        nearest = min(
            ranked,
            key=lambda size: abs(thresholds.get(size.upper(), chest) - chest),
        )
        recommended = nearest
        confidence = Decimal("55")
        explanation = (
            f"The estimate is based on supplied bust/hip measurements and the "
            f"{fit_preference.lower()} fit preference. Available product sizes: "
            f"{', '.join(ranked)}."
        )
    else:
        largest = max(bust, waist, hips)
        if largest >= 116:
            recommended = "XL"
        elif largest >= 106:
            recommended = "L"
        elif largest >= 96:
            recommended = "M"
        elif largest >= 86:
            recommended = "S"
        else:
            recommended = "XS"
        confidence = Decimal("45")
        explanation = (
            "This is a basic measurement estimate only. No verified product size chart "
            "was available, so it is not a guarantee."
        )

    return recommended, explanation, confidence


class TryOnProvider:
    def __init__(self):
        self.url = os.getenv("TRYON_PROVIDER_URL", "").strip()
        self.api_key = os.getenv("TRYON_API_KEY", "").strip()
        self.timeout = float(os.getenv("TRYON_TIMEOUT_SECONDS", "20"))

    def configured(self):
        return bool(self.url)

    def generate(self, input_image_path, garment_name="", garment_image_url=""):
        if not self.configured():
            return {
                "status": "unavailable",
                "provider_status": "unavailable",
                "error": "Actual virtual try-on requires a configured AI provider.",
            }

        with open(input_image_path, "rb") as image_file:
            encoded = base64.b64encode(image_file.read()).decode("ascii")
        payload = json.dumps(
            {
                "person_image": encoded,
                "garment_name": garment_name,
                "garment_image_url": garment_image_url,
            }
        ).encode("utf-8")
        request = urllib.request.Request(
            self.url,
            data=payload,
            headers={
                "Content-Type": "application/json",
                "Accept": "application/json",
                **({"Authorization": f"Bearer {self.api_key}"} if self.api_key else {}),
            },
            method="POST",
        )
        try:
            with urllib.request.urlopen(request, timeout=self.timeout) as response:
                data = json.loads(response.read().decode("utf-8"))
        except urllib.error.HTTPError as exc:
            return {
                "status": "failed",
                "provider_status": "provider_error",
                "error": f"Try-on provider returned HTTP {exc.code}.",
            }
        except (urllib.error.URLError, TimeoutError) as exc:
            return {
                "status": "failed",
                "provider_status": "timeout_or_network_error",
                "error": "Try-on provider could not be reached.",
            }
        except (json.JSONDecodeError, UnicodeDecodeError):
            return {
                "status": "failed",
                "provider_status": "invalid_provider_response",
                "error": "Try-on provider returned an invalid response.",
            }

        if not isinstance(data, dict):
            return {
                "status": "failed",
                "provider_status": "invalid_provider_response",
                "error": "Try-on provider returned an invalid response.",
            }
        result_url = data.get("result_url") or data.get("output_url")
        reference = data.get("provider_reference") or data.get("id")
        if not isinstance(result_url, str):
            return {
                "status": "failed",
                "provider_status": "invalid_provider_response",
                "error": "Try-on provider did not return a result image reference.",
            }
        try:
            parsed_result_url = urlsplit(result_url)
        except ValueError:
            parsed_result_url = None
        if (
            not parsed_result_url
            or parsed_result_url.scheme not in {"http", "https"}
            or not parsed_result_url.netloc
            or parsed_result_url.username
            or parsed_result_url.password
        ):
            return {
                "status": "failed",
                "provider_status": "invalid_provider_response",
                "error": "Try-on provider did not return a valid result image URL.",
            }
        return {
            "status": "completed",
            "provider_status": "completed",
            "result_url": result_url,
            "provider_reference": str(reference or ""),
        }
