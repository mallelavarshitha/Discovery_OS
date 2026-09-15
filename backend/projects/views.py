from rest_framework import viewsets, permissions
from .models import Project, WorkflowStage
from .serializers import ProjectSerializer, WorkflowStageSerializer


class ProjectViewSet(viewsets.ModelViewSet):
    """
    API endpoint for managing research projects.
    """
    queryset = Project.objects.all().order_by('-created_at')
    serializer_class = ProjectSerializer
    permission_classes = [permissions.AllowAny]


class WorkflowStageViewSet(viewsets.ModelViewSet):
    """
    API endpoint for managing workflow stages inside projects.
    """
    queryset = WorkflowStage.objects.all()
    serializer_class = WorkflowStageSerializer
    permission_classes = [permissions.AllowAny]
