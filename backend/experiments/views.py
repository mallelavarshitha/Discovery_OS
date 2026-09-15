from rest_framework import viewsets, permissions, status
from rest_framework.response import Response
from .models import ExperimentDesign
from .serializers import ExperimentDesignSerializer


class ExperimentDesignViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = ExperimentDesignSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return ExperimentDesign.objects.filter(project__owner=self.request.user)
