from datetime import timedelta
from decimal import Decimal

from django.db.models import (
    Avg,
    Count,
    DecimalField,
    DurationField,
    F,
    Sum,
)
from django.db.models.functions import Coalesce
from django.utils import timezone

from apps.catalog.models import Product
from apps.commerce.models import Order, OrderItem
from apps.payments.models import Payment
from apps.shipping.models import Shipment


ZERO = Decimal("0.00")


def parse_date(value):
    from datetime import date
    if not value:
        return None
    try:
        return date.fromisoformat(str(value))
    except (TypeError, ValueError):
        return None


def get_date_range(request):
    preset = request.query_params.get("range", "30d")
    start_param = request.query_params.get("start_date")
    end_param = request.query_params.get("end_date")
    today = timezone.localdate()

    if preset == "today":
        start = end = today
    elif preset == "yesterday":
        start = end = today - timedelta(days=1)
    elif preset == "7d":
        start = today - timedelta(days=6)
        end = today
    elif preset == "30d":
        start = today - timedelta(days=29)
        end = today
    elif preset == "this_month":
        start = today.replace(day=1)
        end = today
    elif preset == "previous_month":
        end = today.replace(day=1) - timedelta(days=1)
        start = end.replace(day=1)
    elif preset == "custom":
        start = parse_date(start_param)
        end = parse_date(end_param)
        if start is None or end is None:
            return None, None, "Custom ranges require valid start_date and end_date values."
        if end < start:
            return None, None, "end_date cannot be before start_date."
    else:
        return None, None, "Unsupported range. Use today, yesterday, 7d, 30d, this_month, previous_month, or custom."

    if end > today:
        end = today
    return start, end, None


def paid_order_queryset(start=None, end=None):
    queryset = Order.objects.filter(
        payment__status=Payment.Status.PAID,
        status__in=[
            Order.Status.PENDING,
            Order.Status.PROCESSING,
            Order.Status.SHIPPED,
            Order.Status.DELIVERED,
        ],
    )
    if start:
        queryset = queryset.filter(created_at__date__gte=start)
    if end:
        queryset = queryset.filter(created_at__date__lte=end)
    return queryset


def order_queryset(start=None, end=None):
    queryset = Order.objects.all()
    if start:
        queryset = queryset.filter(created_at__date__gte=start)
    if end:
        queryset = queryset.filter(created_at__date__lte=end)
    return queryset


def decimal_money(value):
    if value is None:
        return ZERO
    return Decimal(value).quantize(Decimal("0.01"))


def daily_series(queryset, start, end, field="total"):
    from django.db.models.functions import TruncDate

    grouped = (
        queryset.annotate(day=TruncDate("created_at"))
        .values("day")
        .annotate(
            revenue=Coalesce(
                Sum(field),
                Decimal("0"),
                output_field=DecimalField(max_digits=14, decimal_places=2),
            ),
            orders=Count("id", distinct=True),
        )
        .order_by("day")
    )
    data = {
        row["day"]: {
            "revenue": decimal_money(row["revenue"]),
            "orders": row["orders"],
        }
        for row in grouped
    }
    result = []
    current = start
    while current <= end:
        values = data.get(current, {"revenue": ZERO, "orders": 0})
        result.append(
            {
                "date": current.isoformat(),
                "revenue": str(values["revenue"]),
                "orders": values["orders"],
                "average_order_value": str(
                    (values["revenue"] / values["orders"]).quantize(Decimal("0.01"))
                    if values["orders"]
                    else ZERO
                ),
            }
        )
        current += timedelta(days=1)
    return result
