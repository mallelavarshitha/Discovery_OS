from rest_framework import viewsets, permissions, status
from rest_framework.decorators import action
from rest_framework.response import Response
from .models import Project
from .serializers import ProjectSerializer


class ProjectViewSet(viewsets.ModelViewSet):
    """
    API endpoint for creating, viewing, and advancing user research projects.
    Scoped strictly to the authenticated user.
    """
    serializer_class = ProjectSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        if getattr(self, 'swagger_fake_view', False):
            return Project.objects.none()
        return Project.objects.filter(owner=self.request.user).order_by('-created_at')

    def perform_create(self, serializer):
        serializer.save(
            owner=self.request.user,
            workflow_stage=serializer.validated_data.get(
                'workflow_stage',
                Project.WorkflowStage.IDEA_GENERATION
            )
        )

    @action(detail=True, methods=['post'], url_path='advance-stage')
    def advance_stage(self, request, pk=None):
        """
        Advance the project to the next stage or a specific stage.
        """
        project = self.get_object()
        target_stage = request.data.get('stage')

        stages = [choice[0] for choice in Project.WorkflowStage.choices]

        if target_stage:
            if target_stage not in stages:
                return Response(
                    {'error': f'Invalid stage. Must be one of: {", ".join(stages)}'},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            project.workflow_stage = target_stage
        else:
            try:
                curr_idx = stages.index(project.workflow_stage)
                if curr_idx < len(stages) - 1:
                    project.workflow_stage = stages[curr_idx + 1]
            except ValueError:
                project.workflow_stage = Project.WorkflowStage.IDEA_GENERATION

        project.save()
        serializer = self.get_serializer(project)
        return Response(serializer.data, status=status.HTTP_200_OK)
