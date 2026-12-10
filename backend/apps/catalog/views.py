from django.db.models import Avg, Count, Q
from django_filters.rest_framework import DjangoFilterBackend
from rest_framework import filters, permissions, viewsets
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework import status

from .models import Category, Collection, Product, ProductImage
from .serializers import (
    CategorySerializer,
    CollectionSerializer,
    ProductReadSerializer,
    ProductWriteSerializer,
    ProductImageSerializer,
)


class AdminOrReadOnly(permissions.BasePermission):
    def has_permission(self, request, view):
        if request.method in permissions.SAFE_METHODS:
            return True
        return bool(request.user and request.user.is_authenticated and request.user.is_staff)


class CategoryViewSet(viewsets.ModelViewSet):
    queryset = Category.objects.all()
    serializer_class = CategorySerializer
    permission_classes = [AdminOrReadOnly]
    lookup_field = "slug"
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ["is_active"]
    search_fields = ["name", "description"]
    ordering_fields = ["name", "created_at"]

    def get_queryset(self):
        queryset = super().get_queryset()
        if not (self.request.user and self.request.user.is_staff):
            queryset = queryset.filter(is_active=True)
        return queryset


class CollectionViewSet(viewsets.ModelViewSet):
    queryset = Collection.objects.all()
    serializer_class = CollectionSerializer
    permission_classes = [AdminOrReadOnly]
    lookup_field = "slug"
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ["is_active"]
    search_fields = ["name", "description"]
    ordering_fields = ["name", "created_at"]

    def get_queryset(self):
        queryset = super().get_queryset()
        if not (self.request.user and self.request.user.is_staff):
            queryset = queryset.filter(is_active=True)
        return queryset


class ProductViewSet(viewsets.ModelViewSet):
    queryset = Product.objects.all()
    permission_classes = [AdminOrReadOnly]
    lookup_field = "slug"
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    search_fields = ["name", "description", "sku"]
    ordering_fields = [
        "featured_position",
        "regular_price",
        "sale_price",
        "created_at",
        "name",
    ]

    def get_serializer_class(self):
        if self.action in {"create", "update", "partial_update"}:
            return ProductWriteSerializer
        return ProductReadSerializer

    def get_queryset(self):
        queryset = super().get_queryset().select_related("category").prefetch_related(
            "collections",
            "images",
            "variants",
        ).annotate(
            average_rating=Avg(
                "reviews__rating",
                filter=Q(reviews__status="Approved"),
            ),
            review_count=Count(
                "reviews",
                filter=Q(reviews__status="Approved"),
            ),
        ).order_by("id")
        if not (self.request.user and self.request.user.is_staff):
            queryset = queryset.filter(status=Product.Status.ACTIVE)

        params = self.request.query_params
        category = params.get("category")
        collection = params.get("collection")
        min_price = params.get("min_price")
        max_price = params.get("max_price")
        size = params.get("size")
        color = params.get("color")
        gender = params.get("gender")
        department = params.get("department")
        featured = params.get("featured")
        legacy_id = params.get("legacy_id")

        if category:
            normalized_category = category.strip().casefold()
            if normalized_category in {"men's t-shirts", "mens t-shirts", "mens-t-shirts"}:
                matching_ids = [
                    product.id
                    for product in queryset
                    if "Men" in (product.storefront_data or {}).get("gender", [])
                    and (
                        (product.category and product.category.name.casefold() in {"shirts", "tops"})
                        or "shirt" in product.name.casefold()
                        or "t-shirt" in product.name.casefold()
                        or "polo" in product.name.casefold()
                    )
                ]
                queryset = queryset.filter(id__in=matching_ids)
            elif normalized_category in {"women's shirts", "womens shirts", "womens-shirts"}:
                matching_ids = [
                    product.id
                    for product in queryset
                    if "Women" in (product.storefront_data or {}).get("gender", [])
                    and (
                        (product.category and product.category.name.casefold() == "shirts")
                        or "shirt" in product.name.casefold()
                    )
                ]
                queryset = queryset.filter(id__in=matching_ids)
            else:
                queryset = queryset.filter(
                    Q(category__slug=category)
                    | Q(category__name__iexact=category)
                )
        if collection:
            queryset = queryset.filter(
                Q(collections__slug=collection) | Q(collections__name__iexact=collection)
            ).distinct()
        if min_price:
            queryset = queryset.filter(regular_price__gte=min_price)
        if max_price:
            queryset = queryset.filter(regular_price__lte=max_price)
        if size:
            matching_ids = [
                product.id
                for product in queryset.prefetch_related("variants")
                if size in product.sizes
                or product.variants.filter(size__iexact=size).exists()
            ]
            queryset = queryset.filter(id__in=matching_ids)
        if color:
            matching_ids = [
                product.id
                for product in queryset.prefetch_related("variants")
                if color in product.colors
                or product.variants.filter(color__iexact=color).exists()
            ]
            queryset = queryset.filter(id__in=matching_ids)
        if gender:
            matching_ids = [
                product.id
                for product in queryset
                if gender in (product.storefront_data or {}).get("gender", [])
            ]
            queryset = queryset.filter(id__in=matching_ids)
        if department:
            matching_ids = [
                product.id
                for product in queryset
                if department.casefold()
                == str((product.storefront_data or {}).get("department") or "").casefold()
            ]
            queryset = queryset.filter(id__in=matching_ids)
        if featured is not None:
            queryset = queryset.filter(is_featured=featured.lower() in {"true", "1", "yes"})
        if legacy_id:
            queryset = queryset.filter(legacy_id=legacy_id)
        return queryset


class ProductImageUploadView(APIView):
    permission_classes = [permissions.IsAdminUser]

    def post(self, request, slug):
        product = Product.objects.filter(slug=slug).first()
        if not product:
            return Response({"detail": "Product not found."}, status=status.HTTP_404_NOT_FOUND)
        serializer = ProductImageSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save(product=product)
        return Response(serializer.data, status=status.HTTP_201_CREATED)
