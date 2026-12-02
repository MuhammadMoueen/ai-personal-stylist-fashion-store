from django.http import JsonResponse
from drf_spectacular.utils import OpenApiResponse, extend_schema
from django.db.models import Q
from django.utils import timezone
from rest_framework import permissions, viewsets
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import CMSBanner, CMSPage, StoreSetting
from .serializers import CMSBannerSerializer, CMSPageSerializer, StoreSettingSerializer


FORBIDDEN_SETTING_KEYS = {"payment_secrets", "api_keys", "credentials"}


def public_setting_values(values):
    if not isinstance(values, dict):
        return {}
    return {
        key: value
        for key, value in values.items()
        if key not in FORBIDDEN_SETTING_KEYS
    }


class HealthView(APIView):
    authentication_classes = []
    permission_classes = []

    @extend_schema(
        responses={
            200: OpenApiResponse(description="Backend health status."),
        },
    )
    def get(self, request):
        return Response(
            {
                "status": "ok",
                "service": "AI Fashion API",
                "api_version": "v1",
            }
        )


def django_not_found(request, exception=None):
    return JsonResponse(
        {
            "error": {
                "code": "not_found",
                "message": "The requested resource was not found.",
            }
        },
        status=404,
    )


class CMSBannerViewSet(viewsets.ModelViewSet):
    queryset = CMSBanner.objects.all()
    serializer_class = CMSBannerSerializer
    permission_classes = [permissions.AllowAny]

    def get_permissions(self):
        if self.action in {"list", "retrieve"}:
            return [permissions.AllowAny()]
        return [permissions.IsAdminUser()]

    def get_queryset(self):
        queryset = super().get_queryset()
        if self.action in {"list", "retrieve"} and not (
            self.request.user and self.request.user.is_staff
        ):
            today = timezone.localdate()
            queryset = queryset.filter(status=CMSBanner.Status.ACTIVE).filter(
                Q(start_date__isnull=True) | Q(start_date__lte=today)
            ).filter(
                Q(end_date__isnull=True) | Q(end_date__gte=today)
            )
        return queryset


class CMSPageViewSet(viewsets.ModelViewSet):
    queryset = CMSPage.objects.all()
    serializer_class = CMSPageSerializer
    lookup_field = "slug"
    permission_classes = [permissions.AllowAny]

    def get_permissions(self):
        if self.action in {"list", "retrieve"}:
            return [permissions.AllowAny()]
        return [permissions.IsAdminUser()]

    def get_queryset(self):
        queryset = super().get_queryset()
        if not (self.request.user and self.request.user.is_staff):
            queryset = queryset.filter(status=CMSPage.Status.PUBLISHED)
        return queryset

    def retrieve(self, request, *args, **kwargs):
        instance = self.get_object()
        if not (request.user and request.user.is_staff):
            instance.views += 1
            instance.save(update_fields=["views", "updated_at"])
        serializer = self.get_serializer(instance)
        return Response(serializer.data)


class PublicStoreSettingView(APIView):
    permission_classes = [permissions.AllowAny]

    def get(self, request):
        setting, _ = StoreSetting.objects.get_or_create(
            singleton_key="default",
            defaults={"values": {}},
        )
        public_values = public_setting_values(setting.values)
        return Response({"singleton_key": "default", "values": public_values})


class AdminStoreSettingView(APIView):
    permission_classes = [permissions.IsAdminUser]

    def get(self, request):
        setting, _ = StoreSetting.objects.get_or_create(
            singleton_key="default",
            defaults={"values": {}},
        )
        return Response(
            {
                "singleton_key": "default",
                "values": public_setting_values(setting.values),
                "updated_at": setting.updated_at,
            }
        )

    def put(self, request):
        setting, _ = StoreSetting.objects.get_or_create(
            singleton_key="default",
            defaults={"values": {}},
        )
        values = request.data.get("values")
        if not isinstance(values, dict):
            return Response(
                {"detail": "values must be a JSON object."},
                status=400,
            )
        forbidden = sorted(FORBIDDEN_SETTING_KEYS.intersection(values))
        if forbidden:
            return Response(
                {"detail": "Sensitive configuration keys are not allowed through this endpoint."},
                status=400,
            )
        setting.values = {
            key: value
            for key, value in values.items()
            if key not in FORBIDDEN_SETTING_KEYS
        }
        setting.save(update_fields=["values", "updated_at"])
        return Response(StoreSettingSerializer(setting).data)
