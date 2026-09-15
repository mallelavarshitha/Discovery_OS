"""
URL configuration for discoveryos project.
"""

from django.contrib import admin
from django.urls import path, include
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from django.utils import timezone


class HealthCheckView(APIView):
    """
    Health check API endpoint verifying the backend service status.
    """
    permission_classes = []

    def get(self, request, *args, **kwargs):
        return Response(
            {
                "status": "healthy",
                "service": "Discovery_OS Backend",
                "version": "1.0.0",
                "timestamp": timezone.now().isoformat(),
            },
            status=status.HTTP_200_OK,
        )


class ApiRootView(APIView):
    """
    Root API view providing status, frontend links, and endpoint discovery.
    """
    permission_classes = []

    def get(self, request, *args, **kwargs):
        return Response(
            {
                "message": "Welcome to the DiscoveryOS API Gateway",
                "frontend_url": "http://localhost:3000",
                "documentation": "Visit http://localhost:3000 to access the DiscoveryOS visual application.",
                "endpoints": {
                    "health": "/api/health/",
                    "admin": "/admin/",
                    "accounts": "/api/accounts/",
                    "projects": "/api/projects/",
                    "knowledge": "/api/knowledge/",
                    "gaps": "/api/gaps/",
                    "hypotheses": "/api/hypotheses/",
                    "experiments": "/api/experiments/",
                    "patents": "/api/patents/",
                },
                "status": "online",
                "timestamp": timezone.now().isoformat(),
            },
            status=status.HTTP_200_OK,
        )


urlpatterns = [
    path('', ApiRootView.as_view(), name='api-root'),
    path('admin/', admin.site.urls),
    path('api/health/', HealthCheckView.as_view(), name='health-check'),
    path('api/accounts/', include('accounts.urls', namespace='accounts')),
    path('api/projects/', include('projects.urls', namespace='projects')),
    path('api/knowledge/', include('knowledge.urls', namespace='knowledge')),
    path('api/gaps/', include('gaps.urls', namespace='gaps')),
    path('api/hypotheses/', include('hypotheses.urls', namespace='hypotheses')),
    path('api/experiments/', include('experiments.urls', namespace='experiments')),
    path('api/patents/', include('patents.urls')),
]

