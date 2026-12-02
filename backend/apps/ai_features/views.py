from django.http import FileResponse, Http404
from django.db.models import Q
from rest_framework import permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.catalog.models import Product

from .models import OutfitRecommendation, SizeRecommendation, TryOnRequest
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
    outfit_recommendations,
    size_recommendation,
)


class OutfitRecommendationView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        serializer = OutfitRecommendationSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        preferences = {
            key: (str(value) if hasattr(value, "as_tuple") else value)
            for key, value in serializer.validated_data.items()
        }
        recommendations = outfit_recommendations(preferences)
        record = OutfitRecommendation.objects.create(
            user=request.user if request.user.is_authenticated else None,
            preferences=preferences,
            recommendations=recommendations,
            fallback_used=True,
            provider_status="unavailable",
        )
        return Response(
            {
                "status": "success",
                "provider_status": "unavailable",
                "fallback_used": True,
                "message": (
                    "Recommendations were generated from active, in-stock product data. "
                    "An external AI provider is not required for this fallback."
                ),
                "recommendations": recommendations,
                "count": len(recommendations),
                "preference_record_id": record.id,
            },
            status=status.HTTP_200_OK,
        )


class OutfitHistoryView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        records = OutfitRecommendation.objects.filter(user=request.user)
        return Response(OutfitHistorySerializer(records, many=True).data)


class ProductRecommendationView(APIView):
    permission_classes = [permissions.AllowAny]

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
        recommendations = outfit_recommendations(preferences)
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
            }
        )


class SizeRecommendationView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        serializer = SizeRecommendationSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        product = data.pop("product", None)
        fit = data.pop("fit", "Regular")
        gender = data.pop("gender", None)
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
        recommended, explanation, confidence = size_recommendation(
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
            fallback_used=True,
        )
        return Response(
            {
                "status": "success",
                "recommended_size": recommended,
                "confidence": float(confidence),
                "explanation": explanation,
                "fit": fit,
                "fallback_used": True,
                "record_id": record.id,
            }
        )


class SizeHistoryView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        records = SizeRecommendation.objects.filter(user=request.user)
        return Response(SizeHistorySerializer(records, many=True).data)


class AIStatusView(APIView):
    permission_classes = [permissions.AllowAny]

    def get(self, request):
        tryon_configured = TryOnProvider().configured()
        return Response(
            {
                "outfit_recommendations": {
                    "status": "available",
                    "mode": "catalog_fallback",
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

    def post(self, request):
        serializer = TryOnCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        tryon = serializer.save(user=request.user)

        tryon.status = TryOnRequest.Status.PROCESSING
        tryon.save(update_fields=["status", "updated_at"])
        garment_image_url = ""
        if tryon.product:
            first_image = tryon.product.images.first()
            if first_image:
                garment_image_url = request.build_absolute_uri(first_image.image.url)

        try:
            result = TryOnProvider().generate(
                tryon.input_image.path,
                garment_name=tryon.garment_label,
                garment_image_url=garment_image_url,
            )
        finally:
            tryon.input_image.delete(save=False)
            tryon.save(update_fields=["input_image", "updated_at"])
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

    def get(self, request):
        records = TryOnRequest.objects.filter(user=request.user)
        return Response(TryOnHistorySerializer(records, many=True, context={"request": request}).data)


class TryOnDetailView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, pk):
        record = TryOnRequest.objects.filter(pk=pk, user=request.user).first()
        if not record:
            raise Http404
        return Response(TryOnHistorySerializer(record, context={"request": request}).data)


class TryOnResultView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, pk):
        record = TryOnRequest.objects.filter(pk=pk, user=request.user).first()
        if not record or not record.result_image:
            raise Http404
        return FileResponse(record.result_image.open("rb"), content_type="image/jpeg")
