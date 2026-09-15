from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import ExperimentDesignViewSet

app_name = 'experiments'

router = DefaultRouter()
router.register(r'', ExperimentDesignViewSet, basename='experiment')

urlpatterns = [
    path('', include(router.urls)),
]
