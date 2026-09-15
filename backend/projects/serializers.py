from rest_framework import serializers
from .models import Project


class ProjectSerializer(serializers.ModelSerializer):
    workflow_stage_display = serializers.CharField(source='get_workflow_stage_display', read_only=True)
    owner_username = serializers.CharField(source='owner.username', read_only=True)

    class Meta:
        model = Project
        fields = [
            'id',
            'title',
            'description',
            'workflow_stage',
            'workflow_stage_display',
            'owner',
            'owner_username',
            'metadata',
            'created_at',
            'updated_at',
        ]
        read_only_fields = ['id', 'owner', 'created_at', 'updated_at']
