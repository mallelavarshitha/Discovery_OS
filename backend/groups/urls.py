from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import ResearchGroupViewSet

app_name = 'groups'

router = DefaultRouter()
router.register('', ResearchGroupViewSet, basename='research-groups')

urlpatterns = [
    path('', include(router.urls)),
]
