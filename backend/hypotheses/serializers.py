from rest_framework import serializers
from .models import Hypothesis


class HypothesisSerializer(serializers.ModelSerializer):
    testability_display = serializers.CharField(source='get_testability_display', read_only=True)
    gap_title = serializers.CharField(source='gap.gap_title', read_only=True)
    gap_type = serializers.CharField(source='gap.gap_type', read_only=True)
    gap_type_display = serializers.CharField(source='gap.get_gap_type_display', read_only=True)
    gap_impact_score = serializers.FloatField(source='gap.impact_score', read_only=True)

    class Meta:
        model = Hypothesis
        fields = [
            'id',
            'project',
            'gap',
            'gap_title',
            'gap_type',
            'gap_type_display',
            'gap_impact_score',
            'hypothesis_text',
            'rationale',
            'testability',
            'testability_display',
            'confidence_score',
            'falsification_criteria',
            'is_selected',
            'metadata',
            'created_at',
            'updated_at',
        ]
        read_only_fields = ['id', 'project', 'gap', 'created_at', 'updated_at']
