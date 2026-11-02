from rest_framework import viewsets, permissions, status
from rest_framework.views import APIView
from rest_framework.response import Response
from projects.permissions import IsOwnerOrAdmin
from .models import KnowledgeItem
from .serializers import KnowledgeItemSerializer
from .graph_service import build_knowledge_graph
from projects.models import Project


class KnowledgeItemViewSet(viewsets.ModelViewSet):
    """
    API endpoint for managing literature and patent knowledge items with strict user isolation.
    """
    serializer_class = KnowledgeItemSerializer
    permission_classes = [permissions.IsAuthenticated, IsOwnerOrAdmin]

    def get_queryset(self):
        user = self.request.user
        if not user or not user.is_authenticated:
            return KnowledgeItem.objects.none()

        project_id = self.request.query_params.get('project') or self.request.query_params.get('project_id')

        if user.is_staff or user.is_superuser:
            qs = KnowledgeItem.objects.all().order_by('-created_at')
        else:
            qs = KnowledgeItem.objects.filter(project__owner=user).order_by('-created_at')

        if project_id:
            qs = qs.filter(project_id=project_id)

        return qs


class KnowledgeGraphAPIView(APIView):
    """
    API endpoint that delivers synthesized node-link graph / timeline data connecting
    papers, patents, research gaps, hypotheses, and extracted concepts for the authenticated user's workspace.
    Optional query param: ?project_id=<uuid>
    """
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        project_id = request.query_params.get('project_id') or request.query_params.get('project')
        project = None
        user = request.user

        if not user or not user.is_authenticated:
            return Response(
                {"error": "Authentication required."},
                status=status.HTTP_401_UNAUTHORIZED
            )

        if project_id:
            try:
                if user.is_staff or user.is_superuser:
                    project = Project.objects.get(id=project_id)
                else:
                    project = Project.objects.get(id=project_id, owner=user)
            except Project.DoesNotExist:
                return Response(
                    {"error": "Project not found or not owned by the current user."},
                    status=status.HTTP_404_NOT_FOUND
                )

        graph_data = build_knowledge_graph(project=project, user=user)
        return Response(graph_data, status=status.HTTP_200_OK)
