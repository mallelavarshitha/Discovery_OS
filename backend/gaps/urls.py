from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import ResearchGapViewSet

app_name = 'gaps'

router = DefaultRouter()
router.register(r'', ResearchGapViewSet, basename='research-gaps')

urlpatterns = [
    path('', include(router.urls)),
]
