from rest_framework import viewsets, permissions, status
from rest_framework.decorators import action
from rest_framework.response import Response
from django.utils import timezone
from .models import Project
from .serializers import ProjectSerializer
from knowledge.models import KnowledgeItem
from knowledge.serializers import KnowledgeItemSerializer
from knowledge.tasks import dispatch_knowledge_collection


class ProjectViewSet(viewsets.ModelViewSet):
    """
    API endpoint for creating, viewing, advancing user research projects,
    and triggering automated knowledge collection.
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

    @action(detail=True, methods=['post'], url_path='collect-knowledge')
    def collect_knowledge(self, request, pk=None):
        """
        Kick off the asynchronous knowledge collection task for this project.
        """
        project = self.get_object()

        # Update initial metadata state
        current_meta = project.metadata.get('knowledge_collection', {})
        project.metadata['knowledge_collection'] = {
            'status': 'RUNNING',
            'keywords': current_meta.get('keywords', []),
            'started_at': timezone.now().isoformat(),
        }
        project.save(update_fields=['metadata'])

        # Dispatch task via Celery or background thread
        dispatch_info = dispatch_knowledge_collection(str(project.id))

        return Response(
            {
                'status': 'RUNNING',
                'message': 'Knowledge collection initiated.',
                'dispatch': dispatch_info,
            },
            status=status.HTTP_202_ACCEPTED,
        )

    @action(detail=True, methods=['get'], url_path='knowledge-status')
    def knowledge_status(self, request, pk=None):
        """
        Poll the current knowledge collection task status.
        """
        project = self.get_object()
        collection_meta = project.metadata.get('knowledge_collection', {})
        current_status = collection_meta.get('status', 'PENDING')

        papers_count = KnowledgeItem.objects.filter(project=project, item_type='PAPER').count()
        patents_count = KnowledgeItem.objects.filter(project=project, item_type='PATENT').count()

        return Response(
            {
                'status': current_status,
                'workflow_stage': project.workflow_stage,
                'workflow_stage_display': project.get_workflow_stage_display(),
                'keywords': collection_meta.get('keywords', []),
                'papers_count': papers_count,
                'patents_count': patents_count,
                'total_items': papers_count + patents_count,
                'started_at': collection_meta.get('started_at'),
                'completed_at': collection_meta.get('completed_at'),
            },
            status=status.HTTP_200_OK,
        )

    @action(detail=True, methods=['get'], url_path='knowledge-items')
    def knowledge_items(self, request, pk=None):
        """
        Retrieve all collected papers and patents for this project.
        """
        project = self.get_object()
        item_type = request.query_params.get('type')
        items = KnowledgeItem.objects.filter(project=project)
        if item_type:
            items = items.filter(item_type=item_type.upper())

        serializer = KnowledgeItemSerializer(items, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)

    @action(detail=True, methods=['post'], url_path='search-knowledge')
    def search_knowledge(self, request, pk=None):
        """
        Perform semantic similarity vector search across project knowledge base using ChromaDB.
        Takes { "query": "text", "limit": 10 } and returns ranked items with similarity scores.
        """
        project = self.get_object()
        query_text = request.data.get('query', '')
        limit = int(request.data.get('limit', 10))

        from knowledge.vector_store import semantic_search_project
        results = semantic_search_project(project_id=str(project.id), query=query_text, limit=limit)
        return Response(results, status=status.HTTP_200_OK)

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
