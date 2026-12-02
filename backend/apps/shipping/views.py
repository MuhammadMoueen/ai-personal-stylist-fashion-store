from django.utils import timezone
from urllib.parse import quote
import os
from rest_framework import permissions, status, viewsets
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.commerce.models import Order

from .models import Shipment, ShippingMethod
from .serializers import (
    ShipmentSerializer,
    ShippingCalculateSerializer,
    ShippingMethodSerializer,
)


class ShippingMethodViewSet(viewsets.ModelViewSet):
    queryset = ShippingMethod.objects.all()
    serializer_class = ShippingMethodSerializer
    permission_classes = [permissions.IsAdminUser]

    def perform_destroy(self, instance):
        if instance.shipments.exists() or instance.orders.exists():
            raise ValidationError(
                {"detail": "This shipping method is in use and cannot be deleted."}
            )
        instance.delete()


class PublicShippingMethodViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = ShippingMethod.objects.filter(is_active=True)
    serializer_class = ShippingMethodSerializer
    permission_classes = [permissions.AllowAny]


class ShippingCalculateView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        serializer = ShippingCalculateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        method = data["shipping_method"]
        subtotal = data.get("subtotal")
        if subtotal is None:
            return Response(
                {"detail": "Subtotal is required for server-side shipping calculation."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        fee = method.calculate_fee(subtotal)
        if fee is None:
            return Response(
                {
                    "detail": "Subtotal does not meet this shipping method's minimum order amount.",
                    "minimum_order_amount": str(method.minimum_order_amount),
                },
                status=status.HTTP_400_BAD_REQUEST,
            )
        return Response(
            {
                "shipping_method": method.name,
                "subtotal": str(subtotal),
                "shipping_fee": str(fee),
                "total": str(subtotal + fee),
                "estimated_delivery": method.estimated_delivery,
            }
        )


VALID_SHIPMENT_TRANSITIONS = {
    Shipment.Status.PENDING: {Shipment.Status.PROCESSING, Shipment.Status.PACKED, Shipment.Status.CANCELLED},
    Shipment.Status.PROCESSING: {Shipment.Status.PACKED, Shipment.Status.CANCELLED},
    Shipment.Status.PACKED: {Shipment.Status.SHIPPED, Shipment.Status.CANCELLED},
    Shipment.Status.SHIPPED: {Shipment.Status.IN_TRANSIT, Shipment.Status.DELIVERED, Shipment.Status.RETURNED},
    Shipment.Status.IN_TRANSIT: {Shipment.Status.DELIVERED, Shipment.Status.RETURNED, Shipment.Status.CANCELLED},
    Shipment.Status.DELIVERED: set(),
    Shipment.Status.CANCELLED: set(),
    Shipment.Status.RETURNED: set(),
}


class ShipmentViewSet(viewsets.ModelViewSet):
    queryset = Shipment.objects.select_related("order", "shipping_method")
    serializer_class = ShipmentSerializer
    permission_classes = [permissions.IsAdminUser]

    def perform_update(self, serializer):
        shipment = self.get_object()
        new_status = serializer.validated_data.get("status", shipment.status)
        if new_status != shipment.status and new_status not in VALID_SHIPMENT_TRANSITIONS.get(shipment.status, set()):
            raise ValidationError(
                {"status": f"Cannot transition shipment from {shipment.status} to {new_status}."}
            )
        if new_status in {Shipment.Status.SHIPPED, Shipment.Status.IN_TRANSIT}:
            serializer.validated_data.setdefault("dispatched_at", shipment.dispatched_at or timezone.now())
        if new_status == Shipment.Status.DELIVERED:
            serializer.validated_data["delivered_at"] = timezone.now()
        tracking_number = serializer.validated_data.get(
            "tracking_number",
            shipment.tracking_number,
        )
        template = os.getenv("COURIER_TRACKING_URL_TEMPLATE", "").strip()
        if tracking_number and template:
            serializer.validated_data["tracking_url"] = template.replace(
                "{tracking_number}",
                quote(str(tracking_number), safe=""),
            )
        serializer.save()
        new_status = serializer.validated_data.get("status", shipment.status)
        order_status = None
        if new_status in {Shipment.Status.SHIPPED, Shipment.Status.IN_TRANSIT}:
            order_status = Order.Status.SHIPPED
        elif new_status == Shipment.Status.DELIVERED:
            order_status = Order.Status.DELIVERED
        elif new_status in {Shipment.Status.CANCELLED, Shipment.Status.RETURNED}:
            order_status = Order.Status.CANCELLED
        if order_status and shipment.order.status != order_status:
            shipment.order.status = order_status
            shipment.order.save(update_fields=["status", "updated_at"])


class CustomerShipmentView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, order_number):
        shipment = Shipment.objects.select_related("order", "shipping_method").filter(
            order__user=request.user,
            order__order_number=order_number,
        ).first()
        if not shipment:
            return Response(
                {"detail": "Shipment not found for this order."},
                status=status.HTTP_404_NOT_FOUND,
            )
        return Response(ShipmentSerializer(shipment).data)
