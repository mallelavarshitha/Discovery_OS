from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import PatentCheckViewSet

router = DefaultRouter()
router.register(r'', PatentCheckViewSet, basename='patent-check')

urlpatterns = [
    path('', include(router.urls)),
]
