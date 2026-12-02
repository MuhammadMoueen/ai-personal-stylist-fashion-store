from datetime import timedelta
from decimal import Decimal

from django.contrib.auth.models import User
from django.db.models import Avg, Count, Q, Sum
from django.db.models.functions import Coalesce
from django.utils import timezone
from rest_framework import permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.catalog.models import Product
from apps.commerce.models import Order, OrderItem
from apps.payments.models import Payment
from apps.shipping.models import Shipment

from .services import (
    ZERO,
    decimal_money,
    get_date_range,
    daily_series,
    order_queryset,
    paid_order_queryset,
)


class AnalyticsAdminPermission(permissions.BasePermission):
    def has_permission(self, request, view):
        return bool(
            request.user
            and request.user.is_authenticated
            and (request.user.is_staff or request.user.is_superuser)
        )


class DashboardOverviewView(APIView):
    permission_classes = [AnalyticsAdminPermission]

    def get(self, request):
        start, end, error = get_date_range(request)
        if error:
            return Response({"detail": error}, status=status.HTTP_400_BAD_REQUEST)

        paid_orders = paid_order_queryset()
        all_orders = Order.objects.all()
        refunded = Payment.objects.filter(status=Payment.Status.REFUNDED).aggregate(
            amount=Coalesce(Sum("amount"), Decimal("0"))
        )["amount"]
        gross_sales = paid_orders.aggregate(
            amount=Coalesce(Sum("total"), Decimal("0"))
        )["amount"]
        revenue = decimal_money(gross_sales - (refunded or ZERO))

        pending_orders = all_orders.filter(status=Order.Status.PENDING).count()
        completed_orders = all_orders.filter(status=Order.Status.DELIVERED).count()
        cancelled_orders = all_orders.filter(status=Order.Status.CANCELLED).count()
        customer_count = User.objects.filter(is_staff=False, is_superuser=False).count()

        return Response(
            {
                "currency": "PKR",
                "gross_sales": str(decimal_money(gross_sales)),
                "net_sales": str(revenue),
                "refunded_amount": str(decimal_money(refunded)),
                "total_orders": all_orders.count(),
                "total_customers": customer_count,
                "total_products": Product.objects.count(),
                "average_order_value": str(
                    decimal_money(
                        paid_orders.aggregate(
                            amount=Coalesce(
                                Avg("total"),
                                Decimal("0"),
                            )
                        )["amount"]
                    )
                ),
                "pending_orders": pending_orders,
                "completed_orders": completed_orders,
                "cancelled_orders": cancelled_orders,
                "pending_payments": Payment.objects.filter(
                    status__in=[
                        Payment.Status.PENDING,
                        Payment.Status.PROCESSING,
                    ]
                ).count(),
                "paid_orders": Payment.objects.filter(status=Payment.Status.PAID).count(),
                "low_stock_products": Product.objects.filter(
                    stock_is_tracked=True,
                    stock_quantity__gt=0,
                    stock_quantity__lte=10,
                ).count(),
                "out_of_stock_products": Product.objects.filter(
                    stock_is_tracked=True,
                    stock_quantity=0,
                ).count(),
                "range": {
                    "start_date": start.isoformat(),
                    "end_date": end.isoformat(),
                },
            }
        )


class SalesAnalyticsView(APIView):
    permission_classes = [AnalyticsAdminPermission]

    def get(self, request):
        start, end, error = get_date_range(request)
        if error:
            return Response({"detail": error}, status=status.HTTP_400_BAD_REQUEST)

        period_days = (end - start).days + 1
        previous_end = start - timedelta(days=1)
        previous_start = previous_end - timedelta(days=period_days - 1)
        paid = paid_order_queryset(start, end)
        previous_paid = paid_order_queryset(previous_start, previous_end)
        all_orders = order_queryset(start, end)
        previous_orders = order_queryset(previous_start, previous_end)

        revenue = paid.aggregate(
            amount=Coalesce(Sum("total"), Decimal("0"))
        )["amount"]
        previous_revenue = previous_paid.aggregate(
            amount=Coalesce(Sum("total"), Decimal("0"))
        )["amount"]
        order_count = all_orders.count()
        previous_order_count = previous_orders.count()

        revenue_value = decimal_money(revenue)
        previous_revenue_value = decimal_money(previous_revenue)
        revenue_change = (
            ((revenue_value - previous_revenue_value) / previous_revenue_value * Decimal("100")).quantize(Decimal("0.01"))
            if previous_revenue_value
            else None
        )
        order_change = (
            ((Decimal(order_count - previous_order_count) / Decimal(previous_order_count)) * Decimal("100")).quantize(Decimal("0.01"))
            if previous_order_count
            else None
        )

        return Response(
            {
                "currency": "PKR",
                "range": {
                    "start_date": start.isoformat(),
                    "end_date": end.isoformat(),
                },
                "revenue": str(revenue_value),
                "order_count": order_count,
                "average_order_value": str(
                    decimal_money(
                        paid.aggregate(
                            amount=Coalesce(Avg("total"), Decimal("0"))
                        )["amount"]
                    )
                ),
                "previous_period": {
                    "start_date": previous_start.isoformat(),
                    "end_date": previous_end.isoformat(),
                    "revenue": str(previous_revenue_value),
                    "order_count": previous_order_count,
                    "revenue_change_percent": str(revenue_change) if revenue_change is not None else None,
                    "order_count_change_percent": str(order_change) if order_change is not None else None,
                },
                "series": daily_series(paid, start, end),
            }
        )


class ProductAnalyticsView(APIView):
    permission_classes = [AnalyticsAdminPermission]

    def get(self, request):
        start, end, error = get_date_range(request)
        if error:
            return Response({"detail": error}, status=status.HTTP_400_BAD_REQUEST)

        eligible_items = OrderItem.objects.filter(
            order__payment__status=Payment.Status.PAID,
            order__status__in=[
                Order.Status.PROCESSING,
                Order.Status.SHIPPED,
                Order.Status.DELIVERED,
            ],
        )
        if start:
            eligible_items = eligible_items.filter(order__created_at__date__gte=start)
        if end:
            eligible_items = eligible_items.filter(order__created_at__date__lte=end)

        ranked = (
            eligible_items.values(
                "product_id",
                "product_name",
                "sku",
            )
            .annotate(
                quantity_sold=Coalesce(Sum("quantity"), 0),
                revenue=Coalesce(Sum("line_total"), Decimal("0")),
                order_count=Count("order", distinct=True),
            )
            .order_by("-revenue", "-quantity_sold", "product_name")
        )

        top_limit = 50
        try:
            top_limit = min(max(int(request.query_params.get("limit", "50")), 1), 200)
        except (TypeError, ValueError):
            return Response(
                {"detail": "limit must be a whole number."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        data = [
            {
                "product_id": row["product_id"],
                "name": row["product_name"],
                "sku": row["sku"],
                "quantity_sold": row["quantity_sold"],
                "revenue": str(decimal_money(row["revenue"])),
                "order_count": row["order_count"],
            }
            for row in ranked[:top_limit]
        ]
        return Response(
            {
                "range": {
                    "start_date": start.isoformat(),
                    "end_date": end.isoformat(),
                },
                "products": data,
                "low_stock_products": [
                    {
                        "id": product.id,
                        "name": product.name,
                        "sku": product.sku,
                        "stock_quantity": product.stock_quantity,
                    }
                    for product in Product.objects.filter(
                        stock_is_tracked=True,
                        stock_quantity__gt=0,
                        stock_quantity__lte=10,
                    ).order_by("stock_quantity", "name")[:top_limit]
                ],
                "out_of_stock_products": [
                    {
                        "id": product.id,
                        "name": product.name,
                        "sku": product.sku,
                        "stock_quantity": 0,
                    }
                    for product in Product.objects.filter(
                        stock_is_tracked=True,
                        stock_quantity=0,
                    ).order_by("name")[:top_limit]
                ],
            }
        )


class CustomerAnalyticsView(APIView):
    permission_classes = [AnalyticsAdminPermission]

    def get(self, request):
        start, end, error = get_date_range(request)
        if error:
            return Response({"detail": error}, status=status.HTTP_400_BAD_REQUEST)

        customers = User.objects.filter(is_staff=False, is_superuser=False)
        new_customers = customers.filter(date_joined__date__gte=start, date_joined__date__lte=end)
        placing_orders = (
            paid_order_queryset(start, end)
            .values("user_id")
            .distinct()
            .count()
        )
        repeat_customers = (
            paid_order_queryset(start, end)
            .values("user_id")
            .annotate(order_count=Count("id"))
            .filter(order_count__gte=2)
            .count()
        )
        paid_orders = paid_order_queryset(start, end)
        paid_order_count = paid_orders.count()
        customer_count = customers.count()

        top_customers = (
            paid_orders.values("user_id", "user__username", "user__email")
            .annotate(
                purchase_total=Coalesce(Sum("total"), Decimal("0")),
                order_count=Count("id"),
            )
            .order_by("-purchase_total", "-order_count")[:20]
        )
        return Response(
            {
                "range": {
                    "start_date": start.isoformat(),
                    "end_date": end.isoformat(),
                },
                "total_customers": customer_count,
                "new_customers": new_customers.count(),
                "customers_who_placed_orders": placing_orders,
                "repeat_customers": repeat_customers,
                "average_orders_per_customer": str(
                    (Decimal(paid_order_count) / Decimal(customer_count)).quantize(Decimal("0.01"))
                    if customer_count
                    else ZERO
                ),
                "top_customers": [
                    {
                        "id": row["user_id"],
                        "username": row["user__username"],
                        "email": row["user__email"],
                        "purchase_total": str(decimal_money(row["purchase_total"])),
                        "order_count": row["order_count"],
                    }
                    for row in top_customers
                ],
            }
        )


class OrderAnalyticsView(APIView):
    permission_classes = [AnalyticsAdminPermission]

    def get(self, request):
        start, end, error = get_date_range(request)
        if error:
            return Response({"detail": error}, status=status.HTTP_400_BAD_REQUEST)

        queryset = order_queryset(start, end)
        by_status = {
            row["status"]: row["count"]
            for row in queryset.values("status").annotate(count=Count("id"))
        }
        by_payment_method = {
            row["payment_method"]: row["count"]
            for row in queryset.values("payment_method").annotate(count=Count("id"))
        }
        totals = queryset.aggregate(
            count=Count("id"),
            revenue=Coalesce(Sum("total"), Decimal("0")),
            average=Coalesce(Avg("total"), Decimal("0")),
        )
        cancelled = by_status.get(Order.Status.CANCELLED, 0)
        cancellation_rate = (
            (Decimal(cancelled) / Decimal(totals["count"]) * Decimal("100")).quantize(Decimal("0.01"))
            if totals["count"]
            else ZERO
        )
        return Response(
            {
                "range": {
                    "start_date": start.isoformat(),
                    "end_date": end.isoformat(),
                },
                "order_count": totals["count"],
                "average_order_value": str(decimal_money(totals["average"])),
                "gross_order_total": str(decimal_money(totals["revenue"])),
                "by_status": by_status,
                "by_payment_method": by_payment_method,
                "cancellation_rate_percent": str(cancellation_rate),
            }
        )


class PaymentAnalyticsView(APIView):
    permission_classes = [AnalyticsAdminPermission]

    def get(self, request):
        start, end, error = get_date_range(request)
        if error:
            return Response({"detail": error}, status=status.HTTP_400_BAD_REQUEST)

        payments = Payment.objects.all()
        if start:
            payments = payments.filter(order__created_at__date__gte=start)
        if end:
            payments = payments.filter(order__created_at__date__lte=end)

        by_status = {
            row["status"]: {
                "count": row["count"],
                "amount": str(decimal_money(row["amount"])),
            }
            for row in payments.values("status").annotate(
                count=Count("id"),
                amount=Coalesce(Sum("amount"), Decimal("0")),
            )
        }
        by_method = {
            row["method"]: {
                "count": row["count"],
                "amount": str(decimal_money(row["amount"])),
            }
            for row in payments.values("method").annotate(
                count=Count("id"),
                amount=Coalesce(Sum("amount"), Decimal("0")),
            )
        }
        totals = payments.aggregate(
            count=Count("id"),
            paid_count=Count("id", filter=Q(status=Payment.Status.PAID)),
            failed_count=Count("id", filter=Q(status=Payment.Status.FAILED)),
            cancelled_count=Count("id", filter=Q(status=Payment.Status.CANCELLED)),
            refunded_count=Count("id", filter=Q(status=Payment.Status.REFUNDED)),
            paid_amount=Coalesce(
                Sum("amount", filter=Q(status=Payment.Status.PAID)),
                Decimal("0"),
            ),
            refunded_amount=Coalesce(
                Sum("amount", filter=Q(status=Payment.Status.REFUNDED)),
                Decimal("0"),
            ),
        )
        successful_attempts = totals["paid_count"]
        unsuccessful_attempts = (
            totals["failed_count"] + totals["cancelled_count"]
        )
        denominator = successful_attempts + unsuccessful_attempts
        success_rate = (
            (Decimal(successful_attempts) / Decimal(denominator) * Decimal("100")).quantize(Decimal("0.01"))
            if denominator
            else ZERO
        )
        return Response(
            {
                "range": {
                    "start_date": start.isoformat(),
                    "end_date": end.isoformat(),
                },
                "currency": "PKR",
                "payment_count": totals["count"],
                "paid_amount": str(decimal_money(totals["paid_amount"])),
                "refunded_amount": str(decimal_money(totals["refunded_amount"])),
                "paid_count": totals["paid_count"],
                "failed_count": totals["failed_count"],
                "refunded_count": totals["refunded_count"],
                "payment_success_rate_percent": str(success_rate),
                "by_status": by_status,
                "by_method": by_method,
            }
        )


class ShippingAnalyticsView(APIView):
    permission_classes = [AnalyticsAdminPermission]

    def get(self, request):
        start, end, error = get_date_range(request)
        if error:
            return Response({"detail": error}, status=status.HTTP_400_BAD_REQUEST)

        shipments = Shipment.objects.all()
        if start:
            shipments = shipments.filter(order__created_at__date__gte=start)
        if end:
            shipments = shipments.filter(order__created_at__date__lte=end)

        by_status = {
            row["status"]: row["count"]
            for row in shipments.values("status").annotate(count=Count("id"))
        }
        delivered = shipments.filter(status=Shipment.Status.DELIVERED)
        durations = [
            shipment.delivered_at - shipment.dispatched_at
            for shipment in delivered.exclude(
                dispatched_at=None
            ).exclude(delivered_at=None)
        ]
        average_delivery_hours = None
        if durations:
            total_seconds = sum(
                int(duration.total_seconds()) for duration in durations
            )
            average_hours = (
                Decimal(total_seconds) / Decimal(len(durations)) / Decimal("3600")
            ).quantize(Decimal("0.01"))
            average_delivery_hours = str(average_hours)

        shipping_fees = shipments.aggregate(
            amount=Coalesce(Sum("order__shipping_cost"), Decimal("0"))
        )["amount"]
        return Response(
            {
                "range": {
                    "start_date": start.isoformat(),
                    "end_date": end.isoformat(),
                },
                "currency": "PKR",
                "shipment_count": shipments.count(),
                "by_status": by_status,
                "delivered_orders": delivered.count(),
                "shipped_or_in_transit_orders": shipments.filter(
                    status__in=[Shipment.Status.SHIPPED, Shipment.Status.IN_TRANSIT]
                ).count(),
                "pending_fulfillment_orders": shipments.filter(
                    status__in=[Shipment.Status.PENDING, Shipment.Status.PROCESSING, Shipment.Status.PACKED]
                ).count(),
                "cancelled_or_returned_orders": shipments.filter(
                    status__in=[Shipment.Status.CANCELLED, Shipment.Status.RETURNED]
                ).count(),
                "average_delivery_hours": average_delivery_hours,
                "shipping_fees_collected": str(decimal_money(shipping_fees)),
            }
        )
