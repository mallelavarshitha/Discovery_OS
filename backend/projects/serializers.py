from rest_framework import serializers
from .models import Project


class ProjectSerializer(serializers.ModelSerializer):
    workflow_stage_display = serializers.CharField(source='get_workflow_stage_display', read_only=True)
    discipline_display = serializers.CharField(source='get_discipline_display', read_only=True)
    owner_username = serializers.CharField(source='owner.username', read_only=True)
    group_name = serializers.CharField(source='group.name', read_only=True, default='')

    class Meta:
        model = Project
        fields = [
            'id',
            'title',
            'description',
            'discipline',
            'discipline_display',
            'workflow_stage',
            'workflow_stage_display',
            'owner',
            'owner_username',
            'group',
            'group_name',
            'visibility',
            'metadata',
            'created_at',
            'updated_at',
        ]
        read_only_fields = ['id', 'owner', 'created_at', 'updated_at']


class AgentActivityEventSerializer(serializers.ModelSerializer):
    agent_display = serializers.CharField(source='get_agent_name_display', read_only=True)
    status_display = serializers.CharField(source='get_status_display', read_only=True)

    class Meta:
        from .models import AgentActivityEvent
        model = AgentActivityEvent
        fields = [
            'id',
            'project',
            'agent_name',
            'agent_display',
            'status',
            'status_display',
            'message',
            'level',
            'step_number',
            'metadata',
            'created_at',
        ]
        read_only_fields = fields


class ProjectFeedbackSerializer(serializers.ModelSerializer):
    username = serializers.CharField(source='user.username', read_only=True)
    project_title = serializers.CharField(source='project.title', read_only=True)

    class Meta:
        from .models import ProjectFeedback
        model = ProjectFeedback
        fields = [
            'id',
            'project',
            'project_title',
            'user',
            'username',
            'overall_rating',
            'literature_relevance_rating',
            'gap_discovery_rating',
            'hypothesis_quality_rating',
            'experiment_feasibility_rating',
            'patent_novelty_rating',
            'would_recommend',
            'tags',
            'feedback_text',
            'created_at',
            'updated_at',
        ]
        read_only_fields = ['id', 'user', 'created_at', 'updated_at']



class StartupPlanSerializer(serializers.ModelSerializer):
    owner_username = serializers.ReadOnlyField(source='owner.username')

    class Meta:
        from .models import StartupPlan
        model = StartupPlan
        fields = [
            'id',
            'owner',
            'owner_username',
            'project',
            'idea_title',
            'idea_description',
            'startup_name',
            'tagline',
            'target_industry',
            'plan_data',
            'created_at',
            'updated_at',
        ]
        read_only_fields = ['id', 'owner', 'created_at', 'updated_at']
