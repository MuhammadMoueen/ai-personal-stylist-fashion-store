from decimal import Decimal

from django.contrib.auth.models import User
from django.db import transaction
from django_filters.rest_framework import DjangoFilterBackend
from rest_framework import filters, permissions, status, viewsets
from rest_framework.decorators import action
from rest_framework.pagination import PageNumberPagination
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.catalog.models import Product, ProductVariant

from .models import Cart, CartItem, Order, OrderItem
from .serializers import (
    AdminCustomerSerializer,
    AdminOrderStatusSerializer,
    CartItemSerializer,
    CartItemWriteSerializer,
    CartSerializer,
    CheckoutSerializer,
    OrderSerializer,
)


def get_available_stock(product, variant=None):
    if variant:
        return variant.stock_quantity if variant.is_active else 0
    return product.stock_quantity if product.stock_is_tracked else None


def validate_selection(product, variant, size, color):
    if variant:
        if variant.product_id != product.id:
            raise ValueError("The selected variant does not belong to this product.")
        if variant.size and not size:
            raise ValueError("Select a size for this product variant.")
        if variant.color and not color:
            raise ValueError("Select a color for this product variant.")
        if size and not variant.size:
            raise ValueError("This product variant does not have a size option.")
        if color and not variant.color:
            raise ValueError("This product variant does not have a color option.")
        if size and size.casefold() != variant.size.casefold():
            raise ValueError("The selected size does not match this variant.")
        if color and color.casefold() != variant.color.casefold():
            raise ValueError("The selected color does not match this variant.")
    else:
        if product.variants.exists():
            raise ValueError("Select an available product variant.")
        if product.sizes and size not in product.sizes:
            raise ValueError("The selected size is not available.")
        if product.colors and color not in product.colors:
            raise ValueError("The selected color is not available.")
        if product.sizes and not size:
            raise ValueError("A size must be selected.")
        if product.colors and not color:
            raise ValueError("A color must be selected.")


def _restore_order_stock(order):
    for item in order.items.select_related("product", "variant").all():
        if item.variant:
            item.variant.stock_quantity += item.quantity
            item.variant.save(update_fields=["stock_quantity"])
        elif item.product.stock_is_tracked:
            item.product.stock_quantity += item.quantity
            item.product.save(update_fields=["stock_quantity", "updated_at"])


def _prepare_order_cancellation(order):
    from apps.payments.models import Payment

    payment = Payment.objects.select_for_update().filter(order=order).first()
    if payment and payment.status in {Payment.Status.PAID, Payment.Status.REFUNDED}:
        return "Paid orders cannot be cancelled without processing a refund."

    _restore_order_stock(order)
    if payment:
        payment.inventory_reserved = False
        payment.status = Payment.Status.CANCELLED
        payment.save(update_fields=["status", "inventory_reserved", "updated_at"])
    return None


class CartView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        cart, _ = Cart.objects.get_or_create(user=request.user)
        cart.items.select_related("product", "variant")
        return Response(CartSerializer(cart, context={"request": request}).data)


class CartItemView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        serializer = CartItemWriteSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        product = data["product"]
        variant = data.get("variant")
        size = data.get("size", "")
        color = data.get("color", "")
        quantity = data["quantity"]

        try:
            validate_selection(product, variant, size, color)
        except ValueError as exc:
            return Response({"detail": str(exc)}, status=status.HTTP_400_BAD_REQUEST)

        available = get_available_stock(product, variant)
        if available is not None and available < quantity:
            return Response(
                {"detail": "Insufficient stock for the selected product option."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        cart, _ = Cart.objects.get_or_create(user=request.user)
        unit_price = product.effective_price
        if variant:
            unit_price += variant.additional_price

        item, created = CartItem.objects.get_or_create(
            cart=cart,
            product=product,
            variant=variant,
            size=size,
            color=color,
            defaults={
                "quantity": quantity,
                "unit_price_snapshot": unit_price,
            },
        )
        if not created:
            item.quantity += quantity
            if available is not None and item.quantity > available:
                return Response(
                    {"detail": "Insufficient stock for the selected product option."},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            item.unit_price_snapshot = unit_price
            item.save(update_fields=["quantity", "unit_price_snapshot", "updated_at"])

        return Response(
            CartSerializer(cart, context={"request": request}).data,
            status=status.HTTP_200_OK,
        )


class CartItemDetailView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def patch(self, request, item_id):
        cart, _ = Cart.objects.get_or_create(user=request.user)
        try:
            item = cart.items.select_related("product", "variant").get(pk=item_id)
        except CartItem.DoesNotExist:
            return Response({"detail": "Cart item not found."}, status=status.HTTP_404_NOT_FOUND)

        quantity = request.data.get("quantity")
        try:
            quantity = int(quantity)
        except (TypeError, ValueError):
            return Response({"detail": "Quantity must be a whole number."}, status=status.HTTP_400_BAD_REQUEST)
        if quantity < 1:
            return Response({"detail": "Quantity must be at least 1."}, status=status.HTTP_400_BAD_REQUEST)

        available = get_available_stock(item.product, item.variant)
        if available is not None and quantity > available:
            return Response(
                {"detail": "Insufficient stock for the selected product option."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        item.quantity = quantity
        item.save(update_fields=["quantity", "updated_at"])
        return Response(CartSerializer(cart, context={"request": request}).data)

    def delete(self, request, item_id):
        cart, _ = Cart.objects.get_or_create(user=request.user)
        deleted, _ = cart.items.filter(pk=item_id).delete()
        if not deleted:
            return Response({"detail": "Cart item not found."}, status=status.HTTP_404_NOT_FOUND)
        return Response(CartSerializer(cart, context={"request": request}).data)


class ClearCartView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        cart, _ = Cart.objects.get_or_create(user=request.user)
        cart.items.all().delete()
        return Response(CartSerializer(cart, context={"request": request}).data)


class CheckoutView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    @transaction.atomic
    def post(self, request):
        serializer = CheckoutSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        idempotency_key = data.get("idempotency_key") or request.headers.get("Idempotency-Key")
        if idempotency_key:
            existing = Order.objects.filter(
                user=request.user,
                idempotency_key=idempotency_key,
            ).first()
            if existing:
                return Response(OrderSerializer(existing).data, status=status.HTTP_200_OK)

        cart = Cart.objects.select_for_update().select_related("user").filter(user=request.user).first()
        if not cart or not cart.items.exists():
            return Response({"detail": "Your cart is empty."}, status=status.HTTP_400_BAD_REQUEST)

        locked_items = list(
            cart.items.select_for_update().select_related("product", "variant")
        )
        subtotal = Decimal("0")
        for item in locked_items:
            try:
                validate_selection(item.product, item.variant, item.size, item.color)
            except ValueError as exc:
                return Response({"detail": str(exc)}, status=status.HTTP_400_BAD_REQUEST)
            available = get_available_stock(item.product, item.variant)
            if available is not None and item.quantity > available:
                return Response(
                    {"detail": f"Insufficient stock for {item.product.name}."},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            unit_price = item.product.effective_price
            if item.variant:
                unit_price += item.variant.additional_price
            subtotal += unit_price * item.quantity

        from apps.shipping.models import ShippingMethod, Shipment

        shipping_method = None
        shipping_method_id = data.get("shipping_method_id")
        if shipping_method_id is not None:
            shipping_method = ShippingMethod.objects.filter(
                id=shipping_method_id,
                is_active=True,
            ).first()
            if not shipping_method:
                return Response(
                    {"detail": "The selected shipping method is inactive or does not exist."},
                    status=status.HTTP_400_BAD_REQUEST,
                )
        else:
            shipping_method = ShippingMethod.objects.filter(
                is_active=True,
            ).order_by("display_order", "name").first()

        shipping_cost = (
            shipping_method.calculate_fee(subtotal)
            if shipping_method
            else Decimal("0")
        )
        if shipping_cost is None:
            return Response(
                {
                    "detail": "Subtotal does not meet the shipping method's minimum order amount.",
                    "minimum_order_amount": str(shipping_method.minimum_order_amount),
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        discount_amount = Decimal("0")
        coupon_code = str(data.get("coupon_code", "")).strip().upper()
        coupon = None
        if coupon_code:
            from apps.engagement.models import Coupon
            from apps.engagement.services import calculate_coupon_discount

            coupon = Coupon.objects.select_for_update().filter(code=coupon_code).first()
            if not coupon:
                return Response(
                    {"detail": "Coupon not found."},
                    status=status.HTTP_404_NOT_FOUND,
                )
            discount_amount, coupon_error = calculate_coupon_discount(
                coupon,
                subtotal,
                locked_items,
                request.user,
            )
            if coupon_error:
                return Response(
                    {"detail": coupon_error},
                    status=status.HTTP_400_BAD_REQUEST,
                )

        payable_total = max(subtotal + shipping_cost - discount_amount, Decimal("0"))
        order = Order.objects.create(
            user=request.user,
            idempotency_key=idempotency_key,
            full_name=data["full_name"].strip(),
            email=data["email"].lower(),
            phone=data["phone"].strip(),
            shipping_address=data["shipping_address"].strip(),
            city=data["city"].strip(),
            province=data["province"].strip(),
            postal_code=data["postal_code"].strip(),
            country=data["country"].strip(),
            payment_method=data["payment_method"].strip(),
            shipping_method=shipping_method,
            subtotal=subtotal,
            shipping_cost=shipping_cost,
            coupon_code=coupon.code if coupon else "",
            discount_amount=discount_amount,
            total=payable_total,
        )

        for item in locked_items:
            unit_price = item.product.effective_price
            if item.variant:
                unit_price += item.variant.additional_price
            sku = item.variant.sku if item.variant else item.product.sku
            OrderItem.objects.create(
                order=order,
                product=item.product,
                variant=item.variant,
                product_name=item.product.name,
                sku=sku,
                size=item.size,
                color=item.color,
                quantity=item.quantity,
                unit_price=unit_price,
                line_total=unit_price * item.quantity,
            )
            if item.variant:
                item.variant.stock_quantity -= item.quantity
                item.variant.save(update_fields=["stock_quantity"])
            elif item.product.stock_is_tracked:
                item.product.stock_quantity -= item.quantity
                item.product.save(update_fields=["stock_quantity", "updated_at"])

        cart.items.all().delete()
        if shipping_method:
            Shipment.objects.create(
                order=order,
                shipping_method=shipping_method,
                status="Pending",
            )

        from apps.payments.models import Payment
        Payment.objects.create(
            order=order,
            method=Payment.Method.COD,
            amount=order.total,
            currency="PKR",
            status=Payment.Status.PENDING,
        )
        if coupon:
            from apps.engagement.models import CouponUsage
            CouponUsage.objects.create(
                coupon=coupon,
                user=request.user,
                order=order,
                discount_amount=discount_amount,
            )
            coupon.total_usage_count += 1
            coupon.save(update_fields=["total_usage_count", "updated_at"])
        return Response(OrderSerializer(order).data, status=status.HTTP_201_CREATED)


class OrderListView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        queryset = Order.objects.filter(user=request.user).prefetch_related("items")
        status_filter = request.query_params.get("status")
        if status_filter:
            queryset = queryset.filter(status__iexact=status_filter)
        return Response(OrderSerializer(queryset, many=True).data)


class OrderDetailView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, order_number):
        order = Order.objects.prefetch_related("items").filter(
            user=request.user,
            order_number=order_number,
        ).first()
        if not order:
            return Response({"detail": "Order not found."}, status=status.HTTP_404_NOT_FOUND)
        return Response(OrderSerializer(order).data)

    @transaction.atomic
    def post(self, request, order_number):
        order = Order.objects.select_for_update().prefetch_related("items").filter(
            user=request.user,
            order_number=order_number,
        ).first()
        if not order:
            return Response({"detail": "Order not found."}, status=status.HTTP_404_NOT_FOUND)
        if order.status not in {Order.Status.PENDING, Order.Status.PROCESSING}:
            return Response(
                {"detail": "This order can no longer be cancelled."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        cancellation_error = _prepare_order_cancellation(order)
        if cancellation_error:
            return Response(
                {"detail": cancellation_error},
                status=status.HTTP_409_CONFLICT,
            )
        order.status = Order.Status.CANCELLED
        order.save(update_fields=["status", "updated_at"])
        from apps.engagement.services import release_coupon_usage
        release_coupon_usage(order)
        return Response(OrderSerializer(order).data)


class AdminCustomerViewSet(viewsets.ModelViewSet):
    queryset = User.objects.all().select_related("profile").prefetch_related("orders").order_by("-date_joined")
    serializer_class = AdminCustomerSerializer
    permission_classes = [permissions.IsAdminUser]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ["is_active", "is_staff"]
    search_fields = ["username", "email", "first_name", "last_name", "profile__full_name"]
    ordering_fields = ["date_joined", "username"]
    http_method_names = ["get", "post", "patch", "delete", "head", "options"]

    def get_queryset(self):
        return super().get_queryset().filter(is_staff=False, is_superuser=False)

    def perform_destroy(self, instance):
        if instance.orders.exists():
            instance.is_active = False
            instance.save(update_fields=["is_active"])
        else:
            instance.delete()


class AdminOrderPagination(PageNumberPagination):
    page_size = 100
    page_size_query_param = "page_size"
    max_page_size = 500


class AdminOrderViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = (
        Order.objects.all()
        .select_related("user", "shipping_method")
        .prefetch_related("items__product__images", "items__variant__image")
    )
    serializer_class = OrderSerializer
    permission_classes = [permissions.IsAdminUser]
    pagination_class = AdminOrderPagination
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ["status", "user"]
    search_fields = ["order_number", "email", "full_name", "phone"]
    ordering_fields = ["created_at", "total", "status"]

    @action(detail=True, methods=["patch"], url_path="status")
    def update_status(self, request, pk=None):
        order = self.get_object()
        serializer = AdminOrderStatusSerializer(order, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        new_status = serializer.validated_data["status"]
        allowed_transitions = {
            Order.Status.PENDING: {
                Order.Status.APPROVED,
                Order.Status.REJECTED,
                Order.Status.PROCESSING,
                Order.Status.CANCELLED,
            },
            Order.Status.APPROVED: {
                Order.Status.PROCESSING,
                Order.Status.REJECTED,
                Order.Status.CANCELLED,
            },
            Order.Status.REJECTED: {Order.Status.CANCELLED},
            Order.Status.PROCESSING: {
                Order.Status.SHIPPED,
                Order.Status.DELIVERED,
                Order.Status.CANCELLED,
            },
            Order.Status.SHIPPED: {
                Order.Status.DELIVERED,
                Order.Status.CANCELLED,
            },
            Order.Status.DELIVERED: set(),
            Order.Status.CANCELLED: set(),
        }
        if new_status != order.status and new_status not in allowed_transitions.get(order.status, set()):
            return Response(
                {
                    "detail": (
                        f"Invalid status transition from {order.status} to {new_status}."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )
        if order.status == Order.Status.CANCELLED and new_status != Order.Status.CANCELLED:
            return Response(
                {"detail": "Cancelled orders cannot be reopened."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        previous_status = order.status
        if (
            previous_status != Order.Status.CANCELLED
            and new_status == Order.Status.CANCELLED
        ):
            cancellation_error = _prepare_order_cancellation(order)
            if cancellation_error:
                return Response(
                    {"detail": cancellation_error},
                    status=status.HTTP_409_CONFLICT,
                )
        order.status = new_status
        order.save(update_fields=["status", "updated_at"])
        if previous_status != Order.Status.CANCELLED and new_status == Order.Status.CANCELLED:
            from apps.engagement.services import release_coupon_usage
            release_coupon_usage(order)
        return Response(OrderSerializer(order).data)
