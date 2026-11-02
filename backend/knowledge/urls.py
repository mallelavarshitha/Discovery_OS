from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import KnowledgeItemViewSet, KnowledgeGraphAPIView

app_name = 'knowledge'

router = DefaultRouter()
router.register(r'', KnowledgeItemViewSet, basename='knowledge-item')

urlpatterns = [
    path('graph/', KnowledgeGraphAPIView.as_view(), name='knowledge-graph'),
    path('', include(router.urls)),
]
