from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import KnowledgeItemViewSet

app_name = 'knowledge'

router = DefaultRouter()
router.register(r'items', KnowledgeItemViewSet, basename='knowledge-item')

urlpatterns = [
    path('', include(router.urls)),
]
