from rest_framework import viewsets, permissions, status
from rest_framework.decorators import action
from rest_framework.response import Response
from projects.permissions import IsOwnerOrAdmin
from .models import ResearchGap
from .serializers import ResearchGapSerializer
from .services import refine_research_gap


class ResearchGapViewSet(viewsets.ModelViewSet):
    """
    API endpoint for listing, editing (PATCH/PUT), deleting, and AI-refining research gaps.
    """
    serializer_class = ResearchGapSerializer
    permission_classes = [permissions.IsAuthenticated, IsOwnerOrAdmin]

    def get_queryset(self):
        project_id = self.request.query_params.get('project')
        user = self.request.user
        if user.is_staff or user.is_superuser:
            qs = ResearchGap.objects.all()
        else:
            qs = ResearchGap.objects.filter(project__owner=user)
        if project_id:
            qs = qs.filter(project_id=project_id)
        return qs

    @action(detail=True, methods=['post'], url_path='refine')
    def refine(self, request, pk=None):
        """
        Human-in-the-Loop AI-assisted refinement of this specific research gap.
        Accepts: { "instruction": "Make the mechanism focus on electrolyte temperature drift..." }
        """
        gap = self.get_object()
        instruction = request.data.get('instruction', '').strip()
        if not instruction:
            return Response(
                {"error": "instruction field is required for AI refinement."},
                status=status.HTTP_400_BAD_REQUEST
            )

        res = refine_research_gap(str(gap.id), instruction)
        if not res:
            return Response(
                {"error": "Failed to refine research gap."},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

        gap.refresh_from_db()
        serializer = self.get_serializer(gap)
        return Response({
            "message": "Research gap successfully refined.",
            "gap": serializer.data,
            "fidelity": res.get("grounding_fidelity_score", 9.5),
        }, status=status.HTTP_200_OK)
