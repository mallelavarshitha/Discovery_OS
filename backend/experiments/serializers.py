from rest_framework import serializers
from .models import ExperimentDesign


class ExperimentDesignSerializer(serializers.ModelSerializer):
    risk_display = serializers.CharField(source='get_estimated_risk_display', read_only=True)
    hypothesis_text = serializers.CharField(source='hypothesis.hypothesis_text', read_only=True)
    hypothesis_testability = serializers.CharField(source='hypothesis.get_testability_display', read_only=True)
    falsification_criteria = serializers.CharField(source='hypothesis.falsification_criteria', read_only=True)
    gap_title = serializers.CharField(source='hypothesis.gap.gap_title', read_only=True)
    gap_type = serializers.CharField(source='hypothesis.gap.gap_type', read_only=True)
    gap_type_display = serializers.CharField(source='hypothesis.gap.get_gap_type_display', read_only=True)

    class Meta:
        model = ExperimentDesign
        fields = [
            'id',
            'project',
            'hypothesis',
            'hypothesis_text',
            'hypothesis_testability',
            'falsification_criteria',
            'gap_title',
            'gap_type',
            'gap_type_display',
            'title',
            'methodology',
            'protocol_steps',
            'evaluation_metrics',
            'expected_outcomes',
            'estimated_duration_weeks',
            'estimated_risk',
            'risk_display',
            'estimated_cost_usd',
            'required_resources',
            'metadata',
            'created_at',
            'updated_at',
        ]
        read_only_fields = ['id', 'project', 'hypothesis', 'created_at', 'updated_at']
