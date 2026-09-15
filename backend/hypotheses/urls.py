from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import HypothesisViewSet

app_name = 'hypotheses'

router = DefaultRouter()
router.register(r'', HypothesisViewSet, basename='hypothesis')

urlpatterns = [
    path('', include(router.urls)),
]
