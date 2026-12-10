from django.urls import path

from .views import (
    AIStatusView,
    OutfitHistoryDetailView,
    OutfitHistoryView,
    OutfitRecommendationView,
    ProductRecommendationView,
    SizeHistoryView,
    SizeRecommendationView,
    TryOnDetailView,
    TryOnHistoryView,
    TryOnResultView,
    TryOnView,
)

urlpatterns = [
    path("ai/status/", AIStatusView.as_view(), name="ai-status"),
    path("ai/recommendations/", OutfitRecommendationView.as_view(), name="ai-recommendations"),
    path("ai/recommendations/history/", OutfitHistoryView.as_view(), name="ai-recommendations-history"),
    path("ai/recommendations/history/<int:pk>/", OutfitHistoryDetailView.as_view(), name="ai-recommendations-history-detail"),
    path("ai/recommendations/product/<slug:slug>/", ProductRecommendationView.as_view(), name="ai-product-recommendations"),
    path("ai/size-recommendation/", SizeRecommendationView.as_view(), name="ai-size-recommendation"),
    path("ai/size-recommendation/history/", SizeHistoryView.as_view(), name="ai-size-history"),
    path("ai/try-on/", TryOnView.as_view(), name="ai-try-on"),
    path("ai/try-on/history/", TryOnHistoryView.as_view(), name="ai-try-on-history"),
    path("ai/try-on/<int:pk>/", TryOnDetailView.as_view(), name="ai-try-on-detail"),
    path("ai/try-on/<int:pk>/result/", TryOnResultView.as_view(), name="ai-try-on-result"),
]
