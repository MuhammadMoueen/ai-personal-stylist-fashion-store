import logging
import mimetypes
import tempfile
from pathlib import Path

from django.conf import settings
from django.db.models import Q
from django.http import FileResponse, Http404, HttpResponseRedirect
from rest_framework import permissions, status
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView

from apps.catalog.models import Product

from .models import OutfitRecommendation, SizeRecommendation, TryOnRequest
from .providers import GroqTextProvider
from .serializers import (
    OutfitHistorySerializer,
    OutfitRecommendationSerializer,
    SizeHistorySerializer,
    SizeRecommendationSerializer,
    TryOnCreateSerializer,
    TryOnHistorySerializer,
)
from .services import (
    TryOnProvider,
    recommend_outfits,
    size_recommendation,
)


logger = logging.getLogger(__name__)


class OutfitRecommendationView(APIView):
    permission_classes = [permissions.AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "ai_public"

    def post(self, request):
        serializer = OutfitRecommendationSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        preferences = {
            key: (str(value) if hasattr(value, "as_tuple") else value)
            for key, value in serializer.validated_data.items()
        }
        recommendations, provider_status, fallback_used = recommend_outfits(
            preferences
        )
        record = OutfitRecommendation.objects.create(
            user=request.user if request.user.is_authenticated else None,
            preferences=preferences,
            recommendations=recommendations,
            fallback_used=fallback_used,
            provider_status=provider_status,
        )
        return Response(
            {
                "status": "success",
                "provider_status": provider_status,
                "fallback_used": fallback_used,
                "message": _recommendation_message(provider_status, fallback_used),
                "recommendations": recommendations,
                "count": len(recommendations),
                "preference_record_id": record.id,
            },
            status=status.HTTP_200_OK,
        )


class OutfitHistoryView(APIView):
    permission_classes = [permissions.IsAuthenticated]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "ai_history"

    def get(self, request):
        records = OutfitRecommendation.objects.filter(user=request.user)
        return Response(OutfitHistorySerializer(records, many=True).data)


class OutfitHistoryDetailView(APIView):
    permission_classes = [permissions.IsAuthenticated]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "ai_history"

    def delete(self, request, pk):
        record = OutfitRecommendation.objects.filter(pk=pk, user=request.user).first()
        if not record:
            raise Http404
        record.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class ProductRecommendationView(APIView):
    permission_classes = [permissions.AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "ai_public"

    def get(self, request, slug):
        product = Product.objects.filter(
            slug=slug,
            status=Product.Status.ACTIVE,
        ).filter(
            Q(stock_is_tracked=False) | Q(stock_quantity__gt=0)
        ).first()
        if not product:
            return Response(
                {"detail": "The product was not found or is unavailable."},
                status=status.HTTP_404_NOT_FOUND,
            )
        preferences = {
            "color": product.colors[0] if product.colors else "",
            "categories": [
                product.category.name if product.category else "",
            ],
            "budget_max": product.effective_price,
        }
        recommendations, provider_status, fallback_used = recommend_outfits(
            preferences
        )
        recommendations = [
            item for item in recommendations if item["product_id"] != product.id
        ]
        return Response(
            {
                "status": "success",
                "base_product": {
                    "id": product.id,
                    "name": product.name,
                    "slug": product.slug,
                    "effective_price": str(product.effective_price),
                },
                "recommendations": recommendations,
                "count": len(recommendations),
                "provider_status": provider_status,
                "fallback_used": fallback_used,
            }
        )


class SizeRecommendationView(APIView):
    permission_classes = [permissions.AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "ai_public"

    def post(self, request):
        serializer = SizeRecommendationSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        product = data.pop("product", None)
        fit = data.pop("fit", "Regular")
        units = {
            "heightUnit": data["heightUnit"],
            "weightUnit": data["weightUnit"],
            "bustUnit": data["bustUnit"],
            "waistUnit": data["waistUnit"],
            "hipsUnit": data["hipsUnit"],
        }
        measurement_values = {
            field: data[field]
            for field in ("height", "weight", "bust", "waist", "hips")
        }
        recommended, explanation, confidence, data_source = size_recommendation(
            measurement_values,
            units,
            fit_preference=fit,
            product=product,
        )
        if recommended is None:
            return Response(
                {
                    "status": "unavailable",
                    "recommended_size": None,
                    "confidence": None,
                    "explanation": explanation,
                    "data_source": data_source,
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        record = SizeRecommendation.objects.create(
            user=request.user if request.user.is_authenticated else None,
            product=product,
            measurements={key: str(value) for key, value in measurement_values.items()},
            units=units,
            recommended_size=recommended,
            confidence=confidence,
            explanation=explanation,
            fallback_used=data_source != "product_size_chart",
        )
        return Response(
            {
                "status": "success",
                "recommended_size": recommended,
                "confidence": float(confidence),
                "explanation": explanation,
                "fit": fit,
                "fallback_used": data_source != "product_size_chart",
                "data_source": data_source,
                "record_id": record.id,
            }
        )


class SizeHistoryView(APIView):
    permission_classes = [permissions.IsAuthenticated]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "ai_history"

    def get(self, request):
        records = SizeRecommendation.objects.filter(user=request.user)
        return Response(SizeHistorySerializer(records, many=True).data)


class AIStatusView(APIView):
    permission_classes = [permissions.AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "ai_public"

    def get(self, request):
        tryon_configured = TryOnProvider().configured()
        groq_provider = GroqTextProvider()
        groq_status = (
            groq_provider.configuration_status()
            if settings.AI_TEXT_PROVIDER == "groq"
            else "catalog_only"
        )
        groq_configured = groq_status == "configured"
        return Response(
            {
                "outfit_recommendations": {
                    "status": "available",
                    "mode": "groq_ranked_catalog" if groq_configured else "catalog_fallback",
                    "provider_status": (
                        "configured"
                        if groq_configured
                        else groq_status
                    ),
                },
                "size_recommendations": {
                    "status": "available",
                    "mode": "measurement_fallback",
                },
                "virtual_try_on": {
                    "status": "configured" if tryon_configured else "unavailable",
                    "mode": "provider" if tryon_configured else "not_configured",
                },
            }
        )


class TryOnView(APIView):
    permission_classes = [permissions.IsAuthenticated]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "ai_tryon"

    def post(self, request):
        serializer = TryOnCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        uploaded_image = serializer.validated_data["input_image"]
        tryon = serializer.save(user=request.user, input_image="")

        tryon.status = TryOnRequest.Status.PROCESSING
        tryon.save(update_fields=["status", "updated_at"])
        garment_image_url = ""
        if tryon.product:
            first_image = tryon.product.images.first()
            if first_image:
                garment_image_url = request.build_absolute_uri(first_image.image.url)

        result = {
            "status": "failed",
            "provider_status": "processing_error",
            "error": "The uploaded image could not be processed.",
        }
        try:
            with tempfile.TemporaryDirectory(prefix="ai-tryon-") as temp_dir:
                temp_image_path = Path(temp_dir) / "person-image"
                with temp_image_path.open("wb") as destination:
                    for chunk in uploaded_image.chunks():
                        destination.write(chunk)
                result = TryOnProvider().generate(
                    str(temp_image_path),
                    garment_name=tryon.garment_label,
                    garment_image_url=garment_image_url,
                )
        except OSError:
            logger.exception(
                "Try-on image processing failed",
                extra={"tryon_request_id": tryon.id},
            )
        tryon.status = result["status"]
        tryon.provider_status = result["provider_status"]
        tryon.error_message = result.get("error", "")
        tryon.provider_reference = result.get("provider_reference", "")
        tryon.provider_result_url = result.get("result_url", "")
        tryon.save(
            update_fields=[
                "status",
                "provider_status",
                "error_message",
                "provider_reference",
                "provider_result_url",
                "updated_at",
            ]
        )
        return Response(
            TryOnHistorySerializer(tryon, context={"request": request}).data,
            status=status.HTTP_202_ACCEPTED
            if tryon.status in {TryOnRequest.Status.PROCESSING, TryOnRequest.Status.PENDING}
            else status.HTTP_200_OK,
        )


class TryOnHistoryView(APIView):
    permission_classes = [permissions.IsAuthenticated]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "ai_history"

    def get(self, request):
        records = TryOnRequest.objects.filter(user=request.user)
        return Response(TryOnHistorySerializer(records, many=True, context={"request": request}).data)


class TryOnDetailView(APIView):
    permission_classes = [permissions.IsAuthenticated]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "ai_history"

    def get(self, request, pk):
        record = TryOnRequest.objects.filter(pk=pk, user=request.user).first()
        if not record:
            raise Http404
        return Response(TryOnHistorySerializer(record, context={"request": request}).data)


class TryOnResultView(APIView):
    permission_classes = [permissions.IsAuthenticated]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "ai_history"

    def get(self, request, pk):
        record = TryOnRequest.objects.filter(pk=pk, user=request.user).first()
        if not record:
            raise Http404
        if record.result_image:
            content_type = mimetypes.guess_type(record.result_image.name)[0]
            return FileResponse(
                record.result_image.open("rb"),
                content_type=content_type or "application/octet-stream",
            )
        if (
            record.provider_result_url
            and TryOnProvider().result_url_is_allowed(record.provider_result_url)
        ):
            return HttpResponseRedirect(record.provider_result_url)
        raise Http404


def _recommendation_message(provider_status, fallback_used):
    if not fallback_used:
        return "Groq ranked relevant products from the active catalog."
    if provider_status == "catalog_only":
        return (
            "Recommendations use active, in-stock catalog data; no external "
            "text provider is enabled."
        )
    if provider_status == "not_configured":
        return (
            "Groq is selected but not configured; catalog recommendations were used."
        )
    if provider_status == "no_catalog_matches":
        return "No active, in-stock catalog products matched these preferences."
    return (
        "The text provider was unavailable; catalog recommendations were used."
    )
