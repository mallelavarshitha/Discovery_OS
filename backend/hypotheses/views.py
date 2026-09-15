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
