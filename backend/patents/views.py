from rest_framework import viewsets, permissions
from .models import PatentCheck
from .serializers import PatentCheckSerializer


class PatentCheckViewSet(viewsets.ReadOnlyModelViewSet):
    """
    Read-only viewset listing automated patent intelligence checks for the authenticated user's projects.
    """
    serializer_class = PatentCheckSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return PatentCheck.objects.filter(project__owner=self.request.user).select_related(
            'hypothesis', 'patent_item', 'project'
        )
