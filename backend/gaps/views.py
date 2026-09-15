from rest_framework import viewsets, permissions
from .models import ResearchGap
from .serializers import ResearchGapSerializer


class ResearchGapViewSet(viewsets.ReadOnlyModelViewSet):
    """
    API endpoint to list and retrieve research gaps.
    """
    serializer_class = ResearchGapSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        project_id = self.request.query_params.get('project')
        qs = ResearchGap.objects.filter(project__owner=self.request.user)
        if project_id:
            qs = qs.filter(project_id=project_id)
        return qs
