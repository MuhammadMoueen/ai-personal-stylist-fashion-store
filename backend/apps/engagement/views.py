from decimal import Decimal

from django.core.exceptions import ValidationError as DjangoValidationError
from django.db.models import Avg, Count
from django.utils import timezone
from django_filters.rest_framework import DjangoFilterBackend
from rest_framework import filters, mixins, permissions, status, viewsets
from rest_framework.decorators import action
from rest_framework.parsers import FormParser, MultiPartParser
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.catalog.models import Product
from apps.commerce.models import Cart, Order

from .models import (
    Coupon,
    Notification,
    NotificationPreference,
    NewsletterSubscription,
    ProductReview,
    ReviewImage,
)
from .serializers import (
    CouponSerializer,
    CouponValidateSerializer,
    AdminProductReviewSerializer,
    NewsletterSubscribeSerializer,
    NewsletterSubscriptionAdminSerializer,
    NotificationPreferenceSerializer,
    NotificationSerializer,
    ProductReviewSerializer,
)
from .services import (
    calculate_coupon_discount,
    create_notification,
    create_staff_notification,
)


class NewsletterSubscribeView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        serializer = NewsletterSubscribeSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        subscription, created = NewsletterSubscription.objects.get_or_create(
            email=serializer.validated_data["email"],
        )
        if not subscription.is_active:
            subscription.is_active = True
            subscription.subscribed_at = timezone.now()
            subscription.save(update_fields=["is_active", "subscribed_at"])
            message = "Your newsletter subscription has been reactivated."
            notify_admins = True
        elif created:
            message = "Your newsletter subscription has been saved."
            notify_admins = True
        else:
            message = "This email is already subscribed."
            notify_admins = False

        if notify_admins:
            create_staff_notification(
                Notification.Type.PROMOTION,
                "New Newsletter Subscriber",
                "A customer subscribed to the store newsletter.",
                action_url="/admin/newsletter",
            )

        return Response(
            {"detail": message, "subscribed": True},
            status=status.HTTP_201_CREATED if created else status.HTTP_200_OK,
        )


class NewsletterSubscriptionAdminViewSet(
    mixins.ListModelMixin,
    mixins.DestroyModelMixin,
    viewsets.GenericViewSet,
):
    queryset = NewsletterSubscription.objects.all()
    serializer_class = NewsletterSubscriptionAdminSerializer
    permission_classes = [permissions.IsAdminUser]
    http_method_names = ["get", "delete", "head", "options"]

    def perform_destroy(self, instance):
        instance.is_active = False
        instance.save(update_fields=["is_active"])


class ProductReviewViewSet(viewsets.ModelViewSet):
    queryset = ProductReview.objects.select_related("product", "user").prefetch_related("images")
    serializer_class = ProductReviewSerializer
    permission_classes = [permissions.IsAuthenticatedOrReadOnly]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ["product", "rating", "status"]
    search_fields = [
        "title",
        "text",
        "product__name",
        "user__email",
        "user__profile__full_name",
    ]
    ordering_fields = ["created_at", "rating", "status"]

    def get_serializer_class(self):
        if self.request.user and self.request.user.is_staff:
            return AdminProductReviewSerializer
        return ProductReviewSerializer

    @action(
        detail=True,
        methods=["post"],
        parser_classes=[MultiPartParser, FormParser],
        url_path="images",
    )
    def images(self, request, pk=None):
        review = self.get_object()
        if not request.user.is_staff and review.user_id != request.user.id:
            from rest_framework.exceptions import PermissionDenied
            raise PermissionDenied("You can only upload images to your own review.")
        image = request.FILES.get("image")
        if not image:
            return Response(
                {"detail": "An image file is required."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if review.images.count() >= 5:
            return Response(
                {"detail": "A review can contain at most 5 images."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        review_image = ReviewImage(review=review, image=image)
        try:
            review_image.full_clean()
        except DjangoValidationError as exc:
            return Response(
                {"detail": str(exc)},
                status=status.HTTP_400_BAD_REQUEST,
            )
        review_image.save()
        return Response(
            {"id": review_image.id, "image": request.build_absolute_uri(review_image.image.url)},
            status=status.HTTP_201_CREATED,
        )

    def get_queryset(self):
        queryset = super().get_queryset()
        if self.request.method in permissions.SAFE_METHODS:
            if self.request.user.is_authenticated and self.request.query_params.get("mine") == "true":
                return queryset.filter(user=self.request.user)
            if not (self.request.user and self.request.user.is_staff):
                return queryset.filter(status=ProductReview.Status.APPROVED)
        return queryset

    def perform_create(self, serializer):
        product = serializer.validated_data["product"]
        if ProductReview.objects.filter(product=product, user=self.request.user).exists():
            from rest_framework.exceptions import ValidationError
            raise ValidationError({"detail": "You have already reviewed this product."})
        verified = Order.objects.filter(
            user=self.request.user,
            status=Order.Status.DELIVERED,
            items__product=product,
        ).exists()
        serializer.save(
            user=self.request.user,
            verified_purchase=verified,
            status=ProductReview.Status.PENDING,
        )

    def perform_update(self, serializer):
        review = self.get_object()
        if not self.request.user.is_staff and review.user_id != self.request.user.id:
            from rest_framework.exceptions import PermissionDenied
            raise PermissionDenied("You can only edit your own review.")
        if not self.request.user.is_staff:
            if review.status != ProductReview.Status.PENDING:
                from rest_framework.exceptions import ValidationError
                raise ValidationError({"detail": "Approved or rejected reviews cannot be edited."})
            serializer.save(status=ProductReview.Status.PENDING)
        else:
            serializer.save()

    def perform_destroy(self, instance):
        if not self.request.user.is_staff and instance.user_id != self.request.user.id:
            from rest_framework.exceptions import PermissionDenied
            raise PermissionDenied("You can only delete your own review.")
        if self.request.user.is_staff:
            Notification.objects.filter(related_review=instance).update(
                related_review=None,
                action_url="/admin/reviews",
                message="The review associated with this notification was deleted.",
                is_read=True,
                read_at=timezone.now(),
            )
        instance.delete()

    @action(detail=True, methods=["post"], permission_classes=[permissions.IsAdminUser])
    def approve(self, request, pk=None):
        review = self.get_object()
        review.status = ProductReview.Status.APPROVED
        review.save(update_fields=["status", "updated_at"])
        create_notification(
            review.user,
            "review",
            "Review approved",
            "Your product review was approved.",
            related_product=review.product,
            dedupe_key=f"review-approved-{review.id}",
        )
        return Response(ProductReviewSerializer(review).data)

    @action(detail=True, methods=["post"], permission_classes=[permissions.IsAdminUser])
    def reject(self, request, pk=None):
        review = self.get_object()
        review.status = ProductReview.Status.REJECTED
        review.save(update_fields=["status", "updated_at"])
        create_notification(
            review.user,
            "review",
            "Review rejected",
            "Your product review was rejected or hidden.",
            related_product=review.product,
            dedupe_key=f"review-rejected-{review.id}",
        )
        return Response(ProductReviewSerializer(review).data)


class ProductRatingSummaryView(APIView):
    permission_classes = [permissions.AllowAny]

    def get(self, request, slug):
        product = Product.objects.filter(slug=slug).first()
        if not product:
            return Response({"detail": "Product not found."}, status=status.HTTP_404_NOT_FOUND)
        reviews = ProductReview.objects.filter(
            product=product,
            status=ProductReview.Status.APPROVED,
        )
        aggregation = reviews.aggregate(average=Avg("rating"), count=Count("id"))
        return Response(
            {
                "product_id": product.id,
                "average_rating": round(float(aggregation["average"] or 0), 2),
                "approved_review_count": aggregation["count"],
                "rating_distribution": {
                    str(rating): reviews.filter(rating=rating).count()
                    for rating in range(1, 6)
                },
            }
        )


class CouponViewSet(viewsets.ModelViewSet):
    queryset = Coupon.objects.all().prefetch_related(
        "applicable_products",
        "applicable_categories",
    )
    serializer_class = CouponSerializer
    permission_classes = [permissions.IsAdminUser]
    lookup_field = "code"
    search_fields = ["code", "description"]
    filterset_fields = ["is_active", "discount_type"]

    @action(detail=True, methods=["post"])
    def deactivate(self, request, code=None):
        coupon = self.get_object()
        coupon.is_active = False
        coupon.save(update_fields=["is_active", "updated_at"])
        return Response(CouponSerializer(coupon).data)

    @action(detail=True, methods=["get"])
    def usage(self, request, code=None):
        coupon = self.get_object()
        usages = coupon.usages.select_related("user", "order")
        return Response(
            {
                "code": coupon.code,
                "total_usage_count": coupon.total_usage_count,
                "usage_limit": coupon.usage_limit,
                "usage_count": usages.count(),
                "usages": [
                    {
                        "order_number": item.order.order_number,
                        "customer": item.user.username,
                        "discount_amount": str(item.discount_amount),
                        "used_at": item.used_at,
                    }
                    for item in usages[:100]
                ],
            }
        )


class CouponValidateView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        serializer = CouponValidateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        code = serializer.validated_data["code"].strip().upper()
        coupon = Coupon.objects.filter(code=code).first()
        if not coupon:
            return Response(
                {"detail": "Coupon not found."},
                status=status.HTTP_404_NOT_FOUND,
            )
        cart = Cart.objects.prefetch_related("items__product", "items__variant").filter(
            user=request.user
        ).first()
        if not cart or not cart.items.exists():
            return Response(
                {"detail": "Cannot apply a coupon to an empty cart."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        cart_items = list(cart.items.all())
        subtotal = sum(
            (
                (
                    item.product.effective_price
                    + (item.variant.additional_price if item.variant else 0)
                )
                * item.quantity
                for item in cart_items
            ),
            Decimal("0"),
        )
        discount, error = calculate_coupon_discount(
            coupon,
            subtotal,
            cart_items,
            request.user,
        )
        if error:
            return Response({"detail": error}, status=status.HTTP_400_BAD_REQUEST)
        return Response(
            {
                "code": coupon.code,
                "discount_amount": str(discount),
                "subtotal": str(subtotal),
                "total": str(max(subtotal - discount, Decimal("0"))),
            }
        )


class NotificationViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = NotificationSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return Notification.objects.filter(recipient=self.request.user).select_related(
            "related_order",
            "related_product",
            "related_review",
        )

    @action(detail=False, methods=["get"])
    def unread_count(self, request):
        return Response({"unread_count": self.get_queryset().filter(is_read=False).count()})

    @action(detail=True, methods=["post"])
    def read(self, request, pk=None):
        notification = self.get_object()
        if not notification.is_read:
            notification.is_read = True
            notification.read_at = timezone.now()
            notification.save(update_fields=["is_read", "read_at"])
        return Response(NotificationSerializer(notification).data)

    @action(detail=False, methods=["post"], url_path="read-all")
    def read_all(self, request):
        updated = self.get_queryset().filter(is_read=False).update(
            is_read=True,
            read_at=timezone.now(),
        )
        return Response({"marked_read": updated})

    def destroy(self, request, *args, **kwargs):
        self.get_object().delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class NotificationPreferenceView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        preference, _ = NotificationPreference.objects.get_or_create(user=request.user)
        return Response(NotificationPreferenceSerializer(preference).data)

    def patch(self, request):
        preference, _ = NotificationPreference.objects.get_or_create(user=request.user)
        serializer = NotificationPreferenceSerializer(preference, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)
