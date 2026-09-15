from rest_framework import viewsets, permissions, status
from rest_framework.decorators import action
from rest_framework.response import Response
from .models import Hypothesis
from .serializers import HypothesisSerializer


class HypothesisViewSet(viewsets.ModelViewSet):
    serializer_class = HypothesisSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return Hypothesis.objects.filter(project__owner=self.request.user)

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
