from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import PatentCheckViewSet, IdeaPatentabilityVerifyView

router = DefaultRouter()
router.register(r'', PatentCheckViewSet, basename='patent-check')

urlpatterns = [
    path('verify-idea/', IdeaPatentabilityVerifyView.as_view(), name='patent-verify-idea'),
    path('', include(router.urls)),
]
