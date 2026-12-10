import base64
import json
import logging
import time
import urllib.error
import urllib.request
from decimal import Decimal, InvalidOperation
from urllib.parse import urlsplit

from django.conf import settings
from django.db.models import Q
from django.db.models.functions import Coalesce

from apps.catalog.models import Product

from .providers import GroqProviderError, GroqTextProvider


logger = logging.getLogger(__name__)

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
        .annotate(_recommendation_price=Coalesce("sale_price", "regular_price"))
        .select_related("category")
        .prefetch_related("images", "variants")
    )

    if categories:
        category_filter = Q()
        for category in categories:
            category_filter |= Q(category__name__iexact=category) | Q(
                category__slug__iexact=category
            )
        queryset = queryset.filter(category_filter).distinct()
    if min_budget is not None:
        queryset = queryset.filter(
            _recommendation_price__gte=Decimal(str(min_budget))
        )
    if max_budget is not None:
        queryset = queryset.filter(
            _recommendation_price__lte=Decimal(str(max_budget))
        )

    products = list(queryset.order_by("-is_featured", "-created_at")[:250])
    ranked_products = []
    preferences_to_match = [
        ("occasion", occasion),
        ("style", style),
        ("season", season),
        ("color", preferred_color),
    ]
    has_preferences = bool(
        occasion or style or season or preferred_color or categories
    )

    for product in products:
        colors = [
            value.strip()
            for value in product.colors
            if isinstance(value, str) and value.strip()
        ]
        if preferred_color and not any(
            preferred_color.casefold() == color.casefold() for color in colors
        ):
            continue

        storefront_data = (
            product.storefront_data
            if isinstance(product.storefront_data, dict)
            else {}
        )
        raw_tags = storefront_data.get("tags", [])
        tags = [
            tag.strip()
            for tag in raw_tags
            if isinstance(tag, str) and tag.strip()
        ] if isinstance(raw_tags, list) else []
        text = " ".join(
            [
                product.name,
                product.description,
                product.category.name if product.category else "",
                " ".join(tags),
                " ".join(colors),
            ]
        ).lower()
        matching_reasons = []
        for label, preference in preferences_to_match:
            if preference and preference.casefold() in text:
                matching_reasons.append(f"{label.title()}: {preference}")
        if categories:
            matching_reasons.append(
                f"Category: {product.category.name if product.category else ''}"
            )
        if has_preferences and not matching_reasons:
            continue
        if not matching_reasons:
            matching_reasons.append("Available catalog product")

        ranked_products.append(
            (
                product,
                matching_reasons,
                Decimal(str(product._recommendation_price)),
                tags,
            )
        )

    ranked_products.sort(
        key=lambda item: (
            -len(item[1]),
            -int(item[0].is_featured),
            item[2],
            item[0].id,
        )
    )
    organized = []
    for product, matching_reasons, _, tags in ranked_products[:8]:
        first_image = product.images.first()
        try:
            image_url = first_image.image.url if first_image else None
        except (ValueError, NotImplementedError):
            image_url = None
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
                "tags": tags,
                "regular_price": str(product.regular_price),
                "sale_price": str(product.sale_price) if product.sale_price is not None else None,
                "effective_price": str(product.effective_price),
                "stock_quantity": product.stock_quantity,
                "stock_is_tracked": product.stock_is_tracked,
                "image": image_url,
                "matching_reasons": matching_reasons,
                "explanation": "Matches " + "; ".join(matching_reasons) + ".",
            }
        )
    return organized


def recommend_outfits(preferences):
    catalog_products = outfit_recommendations(preferences)
    if settings.AI_TEXT_PROVIDER != "groq":
        return catalog_products, "catalog_only", True
    if not catalog_products:
        return catalog_products, "no_catalog_matches", True

    provider = GroqTextProvider()
    configuration_status = provider.configuration_status()
    if configuration_status != "configured":
        return catalog_products, configuration_status, True

    try:
        ranked = provider.rank_products(preferences, catalog_products)
    except GroqProviderError as exc:
        logger.warning("Groq recommendation provider failed: %s", exc.code)
        return catalog_products, exc.code, True

    products_by_id = {
        product["product_id"]: product for product in catalog_products
    }
    return [
        {
            **products_by_id[item["product_id"]],
            "explanation": item["explanation"],
        }
        for item in ranked
    ], "completed", False


def normalize_measurement(value, unit, family):
    try:
        value = Decimal(str(value))
    except (InvalidOperation, TypeError, ValueError) as exc:
        raise ValueError("Measurement must be a valid number.") from exc
    if not value.is_finite():
        raise ValueError("Measurement must be a finite number.")

    normalized_unit = unit.lower()
    if family in {"height", "bust", "waist", "hips"}:
        if normalized_unit == "in":
            return value * Decimal("2.54")
        if normalized_unit == "cm":
            return value
    elif family == "weight":
        if normalized_unit == "lb":
            return value * Decimal("0.45359237")
        if normalized_unit == "kg":
            return value
    raise ValueError("Unsupported measurement unit.")


_SIZE_CHART_FIELDS = ("bust", "waist", "hips")
_SIZE_ORDER = (
    "XS",
    "S",
    "M",
    "L",
    "XL",
    "XXL",
    "2XL",
    "XXXL",
    "3XL",
    "4XL",
    "5XL",
)
_SIZE_THRESHOLDS = {
    "XS": Decimal("78"),
    "S": Decimal("86"),
    "M": Decimal("96"),
    "L": Decimal("106"),
    "XL": Decimal("116"),
    "XXL": Decimal("126"),
    "3XL": Decimal("136"),
}
_SIZE_THRESHOLD_BY_LABEL = {
    **_SIZE_THRESHOLDS,
    "2XL": Decimal("126"),
    "XXXL": Decimal("136"),
}


def _available_product_sizes(product):
    if not product:
        return []
    sizes = [
        size.strip()
        for size in product.sizes
        if isinstance(size, str) and size.strip()
    ]
    if not sizes:
        sizes = [
            variant.size.strip()
            for variant in product.variants.filter(is_active=True)
            if variant.size and variant.size.strip()
        ]
    return list(dict.fromkeys(sizes))


def _read_product_size_chart(product, available_sizes):
    if not product or not isinstance(product.storefront_data, dict):
        return None, False
    chart = product.storefront_data.get("size_chart")
    if chart is None:
        return None, False
    if not isinstance(chart, dict):
        return None, True

    unit = chart.get("unit", "cm")
    if unit not in {"cm", "in"}:
        return None, True
    chart_sizes = chart.get("sizes")
    if not isinstance(chart_sizes, dict) or not chart_sizes:
        return None, True

    available_by_key = {
        size.casefold(): size for size in available_sizes
    }
    parsed_chart = []
    for chart_size, dimensions in chart_sizes.items():
        if not isinstance(chart_size, str) or not isinstance(dimensions, dict):
            return None, True
        if available_by_key and chart_size.casefold() not in available_by_key:
            continue

        parsed_dimensions = {}
        for field in _SIZE_CHART_FIELDS:
            bounds = dimensions.get(field)
            if not isinstance(bounds, dict):
                return None, True
            try:
                minimum = Decimal(str(bounds["min"]))
                maximum = Decimal(str(bounds["max"]))
            except (KeyError, InvalidOperation, TypeError, ValueError):
                return None, True
            if (
                not minimum.is_finite()
                or not maximum.is_finite()
                or minimum <= 0
                or maximum < minimum
            ):
                return None, True
            if unit == "in":
                minimum *= Decimal("2.54")
                maximum *= Decimal("2.54")
            parsed_dimensions[field] = (minimum, maximum)
        parsed_chart.append(
            (available_by_key.get(chart_size.casefold(), chart_size), parsed_dimensions)
        )

    if not parsed_chart:
        return None, True
    return parsed_chart, False


def _size_order_key(size):
    upper = size.upper()
    try:
        return _SIZE_ORDER.index(upper), upper
    except ValueError:
        return len(_SIZE_ORDER), upper


def _chart_size_recommendation(chart, normalized, fit_preference):
    def deviation(dimensions):
        total = Decimal("0")
        for field in _SIZE_CHART_FIELDS:
            value = normalized[field]
            minimum, maximum = dimensions[field]
            if value < minimum:
                total += minimum - value
            elif value > maximum:
                total += value - maximum
        return total

    ordered_chart = sorted(chart, key=lambda item: _size_order_key(item[0]))
    exact_matches = [
        item
        for item in ordered_chart
        if deviation(item[1]) == 0
    ]
    candidates = exact_matches or ordered_chart
    best_deviation = min(deviation(item[1]) for item in candidates)
    closest = [
        item
        for item in candidates
        if deviation(item[1]) == best_deviation
    ]
    if fit_preference == "Fitted":
        selected = closest[0]
    elif fit_preference == "Relaxed":
        selected = closest[-1]
    else:
        selected = closest[len(closest) // 2]

    if exact_matches:
        explanation = (
            "The supplied bust, waist, and hip measurements fall within this "
            "product's size-chart ranges. Fit preference was used only to break "
            "a tie; confirm the garment fit before purchase."
        )
        confidence = Decimal("85")
    else:
        explanation = (
            "No size-chart range contains all supplied bust, waist, and hip "
            "measurements. This is the closest chart entry; review the brand's "
            "fit guidance before purchase."
        )
        confidence = Decimal("60")
    return selected[0], explanation, confidence


def size_recommendation(measurements, units, fit_preference="Regular", product=None):
    required = ["height", "weight", "bust", "waist", "hips"]
    normalized = {}
    for field in required:
        raw = measurements.get(field)
        unit = units.get(f"{field}Unit", "cm" if field != "weight" else "kg")
        if raw in (None, ""):
            return None, "Missing required measurement.", 0, "invalid_measurements"
        try:
            value = normalize_measurement(raw, unit, field)
        except ValueError:
            return (
                None,
                f"{field.title()} must be a valid number with a supported unit.",
                0,
                "invalid_measurements",
            )
        if value <= 0:
            return (
                None,
                f"{field.title()} must be a positive number.",
                0,
                "invalid_measurements",
            )
        normalized[field] = value

    ranges = {
        "height": (Decimal("100"), Decimal("230")),
        "weight": (Decimal("25"), Decimal("250")),
        "bust": (Decimal("60"), Decimal("180")),
        "waist": (Decimal("40"), Decimal("180")),
        "hips": (Decimal("50"), Decimal("200")),
    }
    for field, (minimum, maximum) in ranges.items():
        if normalized[field] < minimum or normalized[field] > maximum:
            return (
                None,
                f"{field.title()} is outside the supported reasonable range.",
                0,
                "invalid_measurements",
            )

    available_sizes = _available_product_sizes(product)
    chart, invalid_chart = _read_product_size_chart(product, available_sizes)
    if chart:
        recommended, explanation, confidence = _chart_size_recommendation(
            chart,
            normalized,
            fit_preference,
        )
        return recommended, explanation, confidence, "product_size_chart"

    if available_sizes:
        known_sizes = [
            size
            for size in available_sizes
            if size.upper() in _SIZE_THRESHOLD_BY_LABEL
        ]
        if not known_sizes:
            return (
                None,
                "This product uses non-standard sizes and has no valid product "
                "size chart. A reliable estimate is unavailable.",
                0,
                "missing_product_size_chart",
            )

    chest = max(normalized["bust"], normalized["hips"])
    estimated = "XS"
    for size_name, threshold in _SIZE_THRESHOLDS.items():
        if chest >= threshold:
            estimated = size_name

    if available_sizes:
        ranked_sizes = sorted(known_sizes, key=_size_order_key)
        nearest = min(
            ranked_sizes,
            key=lambda size: abs(
                    _SIZE_THRESHOLD_BY_LABEL[size.upper()] - chest
            ),
        )
        selected_index = ranked_sizes.index(nearest)
        if fit_preference == "Fitted":
            selected_index = max(0, selected_index - 1)
        elif fit_preference == "Relaxed":
            selected_index = min(len(ranked_sizes) - 1, selected_index + 1)
        recommended = ranked_sizes[selected_index]
        explanation = (
            f"No valid product-specific size chart is available. The estimate uses "
            f"bust/hip measurements and the available catalog sizes "
            f"({', '.join(ranked_sizes)}); fit preference adjusts the nearest "
            "standard alpha size by at most one step. This is not a guarantee."
        )
        confidence = Decimal("45")
        source = (
            "invalid_chart_fallback"
            if invalid_chart
            else "catalog_size_estimate"
        )
    else:
        size_order = list(_SIZE_THRESHOLDS)
        estimated_index = size_order.index(estimated)
        if fit_preference == "Fitted":
            estimated_index = max(0, estimated_index - 1)
        elif fit_preference == "Relaxed":
            estimated_index = min(len(size_order) - 1, estimated_index + 1)
        recommended = size_order[estimated_index]
        explanation = (
            "This is a basic bust/hip measurement estimate. Height and weight "
            "were validated but do not determine the size; no verified product "
            "size chart was available. This is not a guarantee."
        )
        confidence = Decimal("35")
        source = (
            "invalid_chart_fallback"
            if invalid_chart
            else "generic_measurement_estimate"
        )
    return recommended, explanation, confidence, source


class TryOnProvider:
    def __init__(self):
        self.url = settings.TRYON_PROVIDER_URL
        self.api_key = settings.TRYON_API_KEY
        self.timeout = settings.TRYON_TIMEOUT_SECONDS
        self.max_retries = settings.TRYON_MAX_RETRIES

    def configured(self):
        if not self.url:
            return False
        try:
            parsed_url = urlsplit(self.url)
        except ValueError:
            return False
        local_http = (
            settings.DEBUG
            and parsed_url.scheme == "http"
            and parsed_url.hostname in {"localhost", "127.0.0.1", "::1"}
        )
        return bool(
            parsed_url.hostname
            and (
                parsed_url.scheme == "https"
                or local_http
            )
            and not parsed_url.username
            and not parsed_url.password
            and not parsed_url.query
            and not parsed_url.fragment
        )

    def result_url_is_allowed(self, result_url):
        try:
            parsed_result_url = urlsplit(result_url)
            provider_host = urlsplit(self.url).hostname
        except ValueError:
            return False
        allowed_hosts = set(settings.TRYON_ALLOWED_RESULT_HOSTS) or {
            provider_host,
        }
        local_http_result = (
            settings.DEBUG
            and parsed_result_url.scheme == "http"
            and parsed_result_url.hostname in {"localhost", "127.0.0.1", "::1"}
        )
        return bool(
            parsed_result_url.hostname
            and (
                parsed_result_url.scheme == "https"
                or local_http_result
            )
            and not parsed_result_url.username
            and not parsed_result_url.password
            and parsed_result_url.hostname.lower() in allowed_hosts
        )

    def generate(self, input_image_path, garment_name="", garment_image_url=""):
        if not self.url:
            return {
                "status": "unavailable",
                "provider_status": "unavailable",
                "error": "Actual virtual try-on requires a configured AI provider.",
            }
        if not self.configured():
            return {
                "status": "failed",
                "provider_status": "invalid_configuration",
                "error": "Try-on provider URL must use HTTPS and a valid host.",
            }

        try:
            with open(input_image_path, "rb") as image_file:
                encoded = base64.b64encode(image_file.read()).decode("ascii")
        except OSError:
            return {
                "status": "failed",
                "provider_status": "input_image_unavailable",
                "error": "The uploaded image could not be read for processing.",
            }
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
        data = self._request(request)
        if isinstance(data, dict) and "error" in data:
            return data
        if not isinstance(data, dict):
            return {
                "status": "failed",
                "provider_status": "invalid_provider_response",
                "error": "Try-on provider returned an invalid response.",
            }
        result_url = data.get("result_url") or data.get("output_url")
        reference = data.get("provider_reference") or data.get("id")
        if not isinstance(result_url, str) or len(result_url) > 2048:
            return {
                "status": "failed",
                "provider_status": "invalid_provider_response",
                "error": "Try-on provider did not return a result image reference.",
            }
        if not self.result_url_is_allowed(result_url):
            return {
                "status": "failed",
                "provider_status": "invalid_provider_response",
                "error": "Try-on provider did not return a valid result image URL.",
            }
        return {
            "status": "completed",
            "provider_status": "completed",
            "result_url": result_url,
            "provider_reference": str(reference or "")[:255],
        }

    def _request(self, request):
        for attempt in range(self.max_retries + 1):
            try:
                with urllib.request.urlopen(
                    request,
                    timeout=self.timeout,
                ) as response:
                    body = response.read(1_000_001)
                if len(body) > 1_000_000:
                    return {
                        "status": "failed",
                        "provider_status": "invalid_provider_response",
                        "error": "Try-on provider returned an oversized response.",
                    }
                data = json.loads(body.decode("utf-8"))
                if isinstance(data, dict) and "error" in data:
                    return {
                        "status": "failed",
                        "provider_status": "provider_error",
                        "error": "Try-on provider could not complete the request.",
                    }
                return data
            except urllib.error.HTTPError as exc:
                if exc.code in {429, 500, 502, 503, 504} and attempt < self.max_retries:
                    time.sleep(min(0.25 * (2**attempt), 1.0))
                    continue
                provider_status = "rate_limited" if exc.code == 429 else "provider_error"
                return {
                    "status": "failed",
                    "provider_status": provider_status,
                    "error": (
                        "Try-on provider is rate limited."
                        if exc.code == 429
                        else "Try-on provider could not complete the request."
                    ),
                }
            except (urllib.error.URLError, TimeoutError, OSError) as exc:
                if attempt < self.max_retries:
                    time.sleep(min(0.25 * (2**attempt), 1.0))
                    continue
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
        return {
            "status": "failed",
            "provider_status": "timeout_or_network_error",
            "error": "Try-on provider could not be reached.",
        }
