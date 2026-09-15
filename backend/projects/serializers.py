from rest_framework import serializers
from .models import Project, WorkflowStage


class WorkflowStageSerializer(serializers.ModelSerializer):
    class Meta:
        model = WorkflowStage
        fields = ['id', 'project', 'name', 'order', 'status', 'metadata', 'created_at', 'updated_at']


class ProjectSerializer(serializers.ModelSerializer):
    stages = WorkflowStageSerializer(many=True, read_only=True)

    class Meta:
        model = Project
        fields = ['id', 'name', 'description', 'owner', 'stages', 'created_at', 'updated_at']
