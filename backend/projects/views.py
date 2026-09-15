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

    @action(detail=True, methods=['post'], url_path='analyze-gaps')
    def analyze_gaps(self, request, pk=None):
        """
        Kick off asynchronous AI research gap reasoning for this project.
        """
        project = self.get_object()

        project.metadata['gap_analysis'] = {
            'status': 'RUNNING',
            'started_at': timezone.now().isoformat(),
        }
        project.save(update_fields=['metadata'])

        from gaps.tasks import dispatch_gap_analysis
        dispatch_info = dispatch_gap_analysis(str(project.id))

        return Response(
            {
                'status': 'RUNNING',
                'message': 'Research gap analysis initiated.',
                'dispatch': dispatch_info,
            },
            status=status.HTTP_202_ACCEPTED,
        )

    @action(detail=True, methods=['get'], url_path='gaps-status')
    def gaps_status(self, request, pk=None):
        """
        Poll current gap analysis task status.
        """
        project = self.get_object()
        from gaps.models import ResearchGap

        gap_meta = project.metadata.get('gap_analysis', {})
        gaps_count = ResearchGap.objects.filter(project=project).count()

        return Response(
            {
                'status': gap_meta.get('status', 'PENDING'),
                'workflow_stage': project.workflow_stage,
                'workflow_stage_display': project.get_workflow_stage_display(),
                'gaps_count': gaps_count,
                'started_at': gap_meta.get('started_at'),
                'completed_at': gap_meta.get('completed_at'),
            },
            status=status.HTTP_200_OK,
        )

    @action(detail=True, methods=['get'], url_path='gaps')
    def project_gaps(self, request, pk=None):
        """
        Retrieve all identified research gaps with resolved evidence literature items.
        """
        project = self.get_object()
        from gaps.models import ResearchGap
        from gaps.serializers import ResearchGapSerializer

        gaps_qs = ResearchGap.objects.filter(project=project)
        serializer = ResearchGapSerializer(gaps_qs, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)

    @action(detail=True, methods=['post'], url_path='generate-hypotheses')
    def generate_hypotheses(self, request, pk=None):
        """
        Kick off AI hypothesis generation chained off identified ResearchGaps.
        Optionally accepts gap_ids: [...] to generate for specific gaps.
        """
        project = self.get_object()
        gap_ids = request.data.get('gap_ids')

        project.metadata['hypothesis_generation'] = {
            'status': 'RUNNING',
            'started_at': timezone.now().isoformat(),
        }
        project.save(update_fields=['metadata'])

        from hypotheses.tasks import dispatch_hypothesis_generation
        dispatch_info = dispatch_hypothesis_generation(str(project.id), gap_ids)

        return Response(
            {
                'status': 'RUNNING',
                'message': 'Hypothesis generation initiated.',
                'dispatch': dispatch_info,
            },
            status=status.HTTP_202_ACCEPTED,
        )

    @action(detail=True, methods=['get'], url_path='hypotheses-status')
    def hypotheses_status(self, request, pk=None):
        """
        Poll current hypothesis generation task status.
        """
        project = self.get_object()
        from hypotheses.models import Hypothesis

        hypo_meta = project.metadata.get('hypothesis_generation', {})
        hypo_count = Hypothesis.objects.filter(project=project).count()
        selected_count = Hypothesis.objects.filter(project=project, is_selected=True).count()

        return Response(
            {
                'status': hypo_meta.get('status', 'PENDING'),
                'workflow_stage': project.workflow_stage,
                'workflow_stage_display': project.get_workflow_stage_display(),
                'hypotheses_count': hypo_count,
                'selected_count': selected_count,
                'started_at': hypo_meta.get('started_at'),
                'completed_at': hypo_meta.get('completed_at'),
            },
            status=status.HTTP_200_OK,
        )

    @action(detail=True, methods=['get'], url_path='hypotheses')
    def project_hypotheses(self, request, pk=None):
        """
        Retrieve all hypotheses generated for this project with nested gap metadata.
        """
        project = self.get_object()
        from hypotheses.models import Hypothesis
        from hypotheses.serializers import HypothesisSerializer

        hypo_qs = Hypothesis.objects.filter(project=project).select_related('gap')
        serializer = HypothesisSerializer(hypo_qs, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)

    @action(detail=True, methods=['post'], url_path='toggle-hypothesis')
    def toggle_hypothesis(self, request, pk=None):
        """
        Toggle is_selected flag on a specific hypothesis for carrying into Experiment Design.
        """
        project = self.get_object()
        hypothesis_id = request.data.get('hypothesis_id')
        if not hypothesis_id:
            return Response({'error': 'hypothesis_id is required.'}, status=status.HTTP_400_BAD_REQUEST)

        from hypotheses.models import Hypothesis
        try:
            hypothesis = Hypothesis.objects.get(id=hypothesis_id, project=project)
            hypothesis.is_selected = not hypothesis.is_selected
            hypothesis.save(update_fields=['is_selected', 'updated_at'])
            return Response({
                'id': str(hypothesis.id),
                'is_selected': hypothesis.is_selected,
                'message': f"Hypothesis selection {'enabled' if hypothesis.is_selected else 'disabled'}."
            }, status=status.HTTP_200_OK)
        except Hypothesis.DoesNotExist:
            return Response({'error': 'Hypothesis not found.'}, status=status.HTTP_404_NOT_FOUND)

    @action(detail=True, methods=['get'], url_path='experiments')
    def project_experiments(self, request, pk=None):
        """
        Retrieve all designed experiment protocols for this project.
        """
        project = self.get_object()
        from experiments.models import ExperimentDesign
        from experiments.serializers import ExperimentDesignSerializer

        exp_qs = ExperimentDesign.objects.filter(project=project).select_related('hypothesis', 'hypothesis__gap')
        serializer = ExperimentDesignSerializer(exp_qs, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)

    @action(detail=True, methods=['post'], url_path='design-all-experiments')
    def design_all_experiments(self, request, pk=None):
        """
        Synthesize experimental protocols for all selected hypotheses in this project.
        Advances workflow stage to PATENT_CHECK.
        """
        project = self.get_object()
        from experiments.services import design_all_experiments_for_project
        from experiments.models import ExperimentDesign
        from experiments.serializers import ExperimentDesignSerializer

        results = design_all_experiments_for_project(str(project.id))
        exp_qs = ExperimentDesign.objects.filter(project=project).select_related('hypothesis', 'hypothesis__gap')
        serializer = ExperimentDesignSerializer(exp_qs, many=True)
        return Response(serializer.data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=['get'], url_path='patent-checks')
    def project_patent_checks(self, request, pk=None):
        """
        Retrieve all patent intelligence checks performed for this project.
        """
        project = self.get_object()
        from patents.models import PatentCheck
        from patents.serializers import PatentCheckSerializer

        checks = PatentCheck.objects.filter(project=project).select_related(
            'hypothesis', 'patent_item', 'project'
        )
        serializer = PatentCheckSerializer(checks, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)

    @action(detail=True, methods=['post'], url_path='check-all-patents')
    def check_all_patents(self, request, pk=None):
        """
        Run automated patent intelligence checks across all selected hypotheses in this project.
        Advances project workflow stage to COMPLETED.
        """
        project = self.get_object()
        from patents.services import check_all_patents_for_project
        from patents.models import PatentCheck
        from patents.serializers import PatentCheckSerializer

        results = check_all_patents_for_project(str(project.id))
        checks = PatentCheck.objects.filter(project=project).select_related(
            'hypothesis', 'patent_item', 'project'
        )
        serializer = PatentCheckSerializer(checks, many=True)
        return Response(serializer.data, status=status.HTTP_201_CREATED)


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

    @action(detail=True, methods=['get'], url_path='report')
    def download_report(self, request, pk=None):
        """
        Generate and stream a publication-quality DiscoveryOS Research Dossier PDF for this project.
        """
        project = self.get_object()
        from django.http import HttpResponse
        from .reports import generate_project_pdf_report

        try:
            pdf_bytes = generate_project_pdf_report(project)
            filename = f"DiscoveryOS_Dossier_{str(project.id)[:8]}.pdf"

            response = HttpResponse(pdf_bytes, content_type='application/pdf')
            response['Content-Disposition'] = f'attachment; filename="{filename}"'
            response['Content-Length'] = len(pdf_bytes)
            return response
        except Exception as e:
            print(f"[Report Error] Failed to generate PDF: {e}")
            return Response({'error': f'Failed to generate PDF report: {str(e)}'}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

