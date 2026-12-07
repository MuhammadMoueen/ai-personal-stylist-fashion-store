from django.contrib import admin
from django.conf import settings
from django.conf.urls.static import static
from django.urls import include, path, re_path
from drf_spectacular.views import (
    SpectacularAPIView,
    SpectacularSwaggerView,
)
from apps.core.views import HealthView, django_not_found

urlpatterns = [
    path('', HealthView.as_view(), name='root-health'),
    path('health/', HealthView.as_view(), name='standalone-health'),
    path('admin/', admin.site.urls),
    path('api/v1/', include('apps.core.urls')),
    path('api/schema/', SpectacularAPIView.as_view(), name='schema'),
    path(
        'api/docs/',
        SpectacularSwaggerView.as_view(url_name='schema'),
        name='swagger-ui',
    ),
]

handler404 = 'apps.core.views.django_not_found'

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)

urlpatterns += [
    re_path(r"^api/v1/.*$", django_not_found),
]
