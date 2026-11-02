from rest_framework import viewsets, permissions, status
from rest_framework.decorators import action
from rest_framework.response import Response
from projects.permissions import IsOwnerOrAdmin
from .models import Hypothesis
from .serializers import HypothesisSerializer
from .services import refine_hypothesis


class HypothesisViewSet(viewsets.ModelViewSet):
    serializer_class = HypothesisSerializer
    permission_classes = [permissions.IsAuthenticated, IsOwnerOrAdmin]

    def get_queryset(self):
        user = self.request.user
        project_id = self.request.query_params.get('project') or self.request.query_params.get('project_id')
        if user.is_staff or user.is_superuser:
            qs = Hypothesis.objects.all()
        else:
            qs = Hypothesis.objects.filter(project__owner=user)
        if project_id:
            qs = qs.filter(project_id=project_id)
        return qs

    @action(detail=True, methods=['post'], url_path='toggle-selection')
    def toggle_selection(self, request, pk=None):
        hypothesis = self.get_object()
        hypothesis.is_selected = not hypothesis.is_selected
        hypothesis.save(update_fields=['is_selected', 'updated_at'])
        return Response({
            'id': str(hypothesis.id),
            'is_selected': hypothesis.is_selected,
            'message': f"Hypothesis selection {'enabled' if hypothesis.is_selected else 'disabled'}."
        })

    @action(detail=True, methods=['post'], url_path='refine')
    def refine(self, request, pk=None):
        """
        Human-in-the-Loop AI-assisted refinement of this specific hypothesis.
        Accepts: { "instruction": "Incorporate dual-frequency impedance and quantitative bounds..." }
        """
        hypothesis = self.get_object()
        instruction = request.data.get('instruction', '').strip()
        if not instruction:
            return Response(
                {"error": "instruction field is required for AI refinement."},
                status=status.HTTP_400_BAD_REQUEST
            )

        res = refine_hypothesis(str(hypothesis.id), instruction)
        if not res:
            return Response(
                {"error": "Failed to refine hypothesis."},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

        hypothesis.refresh_from_db()
        serializer = self.get_serializer(hypothesis)
        return Response({
            "message": "Hypothesis successfully refined.",
            "hypothesis": serializer.data,
            "fidelity": res.get("grounding_fidelity_score", 9.5),
        }, status=status.HTTP_200_OK)

    @action(detail=True, methods=['post'], url_path='design-experiment')
    def design_experiment(self, request, pk=None):
        """
        Synthesize concrete experimental protocol for this specific hypothesis.
        Advances project workflow stage to PATENT_CHECK.
        """
        hypothesis = self.get_object()
        from experiments.services import design_experiment_for_hypothesis
        from experiments.models import ExperimentDesign
        from experiments.serializers import ExperimentDesignSerializer

        res = design_experiment_for_hypothesis(str(hypothesis.id))
        if not res:
            return Response({'error': 'Failed to design experiment.'}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

        design_obj = ExperimentDesign.objects.get(id=res['id'])
        serializer = ExperimentDesignSerializer(design_obj)
        return Response(serializer.data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=['post'], url_path='check-patents')
    def check_patents(self, request, pk=None):
        """
        Evaluate research novelty and flag similar prior-art patents for this hypothesis.
        Advances project workflow stage to COMPLETED.
        """
        hypothesis = self.get_object()
        from patents.services import check_patents_for_hypothesis
        from patents.models import PatentCheck
        from patents.serializers import PatentCheckSerializer

        res = check_patents_for_hypothesis(str(hypothesis.id))
        check_objs = PatentCheck.objects.filter(hypothesis=hypothesis).select_related('patent_item', 'project', 'hypothesis')
        serializer = PatentCheckSerializer(check_objs, many=True)
        return Response(serializer.data, status=status.HTTP_201_CREATED)
