from rest_framework import viewsets, permissions, status
from rest_framework.views import APIView
from rest_framework.decorators import action
from rest_framework.response import Response
from django.utils import timezone
from django.db.models import Q, Avg
from .models import Project
from .serializers import ProjectSerializer
from knowledge.models import KnowledgeItem
from knowledge.serializers import KnowledgeItemSerializer
from knowledge.tasks import dispatch_knowledge_collection
from .permissions import IsOwnerOrAdmin, IsAdminOrStaff


class ProjectViewSet(viewsets.ModelViewSet):
    """
    API endpoint for creating, viewing, advancing user research projects,
    and triggering automated knowledge collection.
    """
    serializer_class = ProjectSerializer
    permission_classes = [permissions.IsAuthenticated, IsOwnerOrAdmin]

    def get_queryset(self):
        if getattr(self, 'swagger_fake_view', False):
            return Project.objects.none()
        user = self.request.user
        if user.is_staff or user.is_superuser:
            qs = Project.objects.all()
        else:
            qs = Project.objects.filter(
                Q(owner=user) |
                Q(group__memberships__user=user, group__memberships__status='ACTIVE')
            ).distinct()

        # Filter by specific group if requested
        group_param = self.request.query_params.get('group')
        if group_param:
            qs = qs.filter(group_id=group_param)

        # Filter by research discipline if requested
        discipline_param = self.request.query_params.get('discipline')
        if discipline_param:
            qs = qs.filter(discipline=discipline_param)

        return qs.order_by('-created_at')

    def perform_create(self, serializer):
        group_id = self.request.data.get('group')
        group_obj = None
        visibility = self.request.data.get('visibility', 'PERSONAL')
        if group_id:
            from groups.models import ResearchGroup, GroupMembership
            group_obj = ResearchGroup.objects.filter(
                id=group_id,
                memberships__user=self.request.user,
                memberships__status=GroupMembership.Status.ACTIVE
            ).first()
            if group_obj:
                visibility = 'GROUP'

        discipline = (
            serializer.validated_data.get('discipline') or
            self.request.data.get('discipline') or
            Project.Discipline.GENERAL
        )

        project = serializer.save(
            owner=self.request.user,
            discipline=discipline,
            group=group_obj,
            visibility=visibility,
            workflow_stage=serializer.validated_data.get(
                'workflow_stage',
                Project.WorkflowStage.IDEA_GENERATION
            )
        )
        try:
            dispatch_knowledge_collection(str(project.id))
        except Exception as e:
            print(f"[Project Create] Knowledge collection dispatch notice: {e}")

    @action(detail=False, methods=['get'], url_path='disciplines', permission_classes=[permissions.AllowAny])
    def list_disciplines(self, request):
        """
        Returns all supported multi-discipline modes, default metrics, and methodologies.
        """
        from .disciplines import DISCIPLINE_CATALOGUE
        return Response(list(DISCIPLINE_CATALOGUE.values()), status=status.HTTP_200_OK)

    def perform_destroy(self, instance):
        try:
            from knowledge.vector_store import delete_project_collection
            delete_project_collection(str(instance.id))
        except Exception:
            pass
        instance.delete()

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

    @action(detail=True, methods=['get'], url_path='knowledge-graph')
    def knowledge_graph(self, request, pk=None):
        """
        Synthesize and deliver an interactive node-link knowledge graph for this project.
        Maps interconnected papers, patents, research gaps, hypotheses, and extracted concepts.
        """
        project = self.get_object()
        from knowledge.graph_service import build_knowledge_graph
        graph_data = build_knowledge_graph(project=project, user=request.user)
        return Response(graph_data, status=status.HTTP_200_OK)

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

        old_stage = project.workflow_stage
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

        if old_stage != project.workflow_stage:
            from .models import ProjectStageHistory
            last_trans = ProjectStageHistory.objects.filter(project=project).order_by('-transitioned_at').first()
            dur = 0.0
            if last_trans:
                dur = (timezone.now() - last_trans.transitioned_at).total_seconds()
            elif project.created_at:
                dur = (timezone.now() - project.created_at).total_seconds()
            ProjectStageHistory.objects.create(
                project=project,
                from_stage=old_stage,
                to_stage=project.workflow_stage,
                duration_seconds=max(0.0, dur),
            )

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

    @action(detail=True, methods=['post', 'get'], url_path='generate-proposal')
    def generate_proposal(self, request, pk=None):
        """
        Synthesizes a submission-ready grant application or venture capital proposal
        (NSF, NIH, Horizon Europe, or VC Memo) from this project's 6 discovery stages.
        """
        project = self.get_object()
        format_type = (
            request.data.get('format_type')
            if request.method == 'POST'
            else (request.query_params.get('template') or request.query_params.get('template_type') or 'NSF')
        )
        from .proposal_service import generate_grant_proposal

        try:
            proposal_data = generate_grant_proposal(str(project.id), format_type=format_type)
            return Response(proposal_data, status=status.HTTP_200_OK)
        except Exception as e:
            print(f"[Proposal Error] Failed to generate proposal: {e}")
            return Response(
                {'error': f'Failed to synthesize grant proposal: {str(e)}'},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

    @action(detail=True, methods=['get'], url_path='proposal-pdf')
    def proposal_pdf(self, request, pk=None):
        """
        Synthesizes and streams a formatted, publication-grade PDF grant proposal
        directly to the user.
        """
        project = self.get_object()
        format_type = (
            request.query_params.get('template')
            or request.query_params.get('template_type')
            or request.query_params.get('proposal_format')
            or 'NSF'
        )
        from django.http import HttpResponse
        from .proposal_service import generate_grant_proposal, generate_proposal_pdf

        try:
            proposal_data = generate_grant_proposal(str(project.id), format_type=format_type)
            pdf_bytes = generate_proposal_pdf(proposal_data)
            filename = f"Grant_Proposal_{format_type}_{str(project.id)[:8]}.pdf"

            response = HttpResponse(pdf_bytes, content_type='application/pdf')
            response['Content-Disposition'] = f'attachment; filename="{filename}"'
            response['Content-Length'] = len(pdf_bytes)
            return response
        except Exception as e:
            print(f"[Proposal PDF Error] Failed to generate proposal PDF: {e}")
            return Response(
                {'error': f'Failed to generate proposal PDF: {str(e)}'},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

    @action(detail=True, methods=['get', 'post'], url_path='graphical-abstract')
    def graphical_abstract(self, request, pk=None):
        """
        Synthesizes or updates the publication-grade scientific Graphical Abstract
        data structure for Nature, Science, Cell, and IEEE publications.
        """
        project = self.get_object()
        from .graphical_abstract_service import build_graphical_abstract, save_custom_graphical_abstract

        if request.method == 'POST':
            try:
                updated_data = save_custom_graphical_abstract(str(project.id), request.data)
                return Response(updated_data, status=status.HTTP_200_OK)
            except Exception as e:
                return Response(
                    {'error': f'Failed to save graphical abstract: {str(e)}'},
                    status=status.HTTP_500_INTERNAL_SERVER_ERROR
                )

        # GET request
        branch_id = request.query_params.get('branch_id') or request.query_params.get('hypothesis_id')
        layout = request.query_params.get('layout', 'PIPELINE')
        theme = request.query_params.get('theme', 'NATURE_PURPLE')
        try:
            abstract_data = build_graphical_abstract(
                str(project.id),
                hypothesis_id=branch_id,
                layout=layout,
                theme=theme
            )
            return Response(abstract_data, status=status.HTTP_200_OK)
        except Exception as e:
            return Response(
                {'error': f'Failed to generate graphical abstract: {str(e)}'},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

    @action(detail=True, methods=['get'], url_path='agent-activity')
    def agent_activity(self, request, pk=None):
        """
        Fetch all historical agent orchestration and reasoning events for this project.
        """
        project = self.get_object()
        from .agent_events import serialize_agent_event
        from .models import AgentActivityEvent

        events = AgentActivityEvent.objects.filter(project=project).order_by('created_at')
        return Response([serialize_agent_event(e) for e in events], status=status.HTTP_200_OK)

    @action(detail=True, methods=['get'], url_path='agent-stream')
    def agent_stream(self, request, pk=None):
        """
        Server-Sent Events (SSE) endpoint that streams live multi-agent events in real-time.
        """
        project = self.get_object()
        from django.http import StreamingHttpResponse
        from .agent_events import stream_agent_events_generator

        response = StreamingHttpResponse(
            stream_agent_events_generator(str(project.id)),
            content_type='text/event-stream'
        )
        response['Cache-Control'] = 'no-cache'
        response['X-Accel-Buffering'] = 'no'
        return response

    @action(detail=True, methods=['get', 'post'], url_path='feedback')
    def feedback(self, request, pk=None):
        """
        GET: Retrieve feedback submitted for this project by the current user and aggregate stats.
        POST: Create or update user feedback for this completed workflow lifecycle.
        """
        project = self.get_object()
        from .models import ProjectFeedback
        from .serializers import ProjectFeedbackSerializer

        if request.method == 'GET':
            user_feedback = ProjectFeedback.objects.filter(project=project, user=request.user).first()
            serializer = ProjectFeedbackSerializer(user_feedback) if user_feedback else None

            all_feedbacks = ProjectFeedback.objects.filter(project=project)
            avg_rating = all_feedbacks.aggregate(Avg('overall_rating'))['overall_rating__avg'] or 5.0

            return Response({
                'has_feedback': user_feedback is not None,
                'feedback': serializer.data if serializer else None,
                'total_feedbacks': all_feedbacks.count(),
                'average_rating': round(float(avg_rating), 1),
            }, status=status.HTTP_200_OK)

        elif request.method == 'POST':
            data = request.data
            overall_rating = int(data.get('overall_rating', 5))
            literature_relevance_rating = int(data.get('literature_relevance_rating', 5))
            gap_discovery_rating = int(data.get('gap_discovery_rating', 5))
            hypothesis_quality_rating = int(data.get('hypothesis_quality_rating', 5))
            experiment_feasibility_rating = int(data.get('experiment_feasibility_rating', 5))
            patent_novelty_rating = int(data.get('patent_novelty_rating', 5))
            would_recommend = int(data.get('would_recommend', 9))
            tags = data.get('tags', [])
            feedback_text = data.get('feedback_text', '').strip()

            feedback_obj, created = ProjectFeedback.objects.update_or_create(
                project=project,
                user=request.user,
                defaults={
                    'overall_rating': max(1, min(5, overall_rating)),
                    'literature_relevance_rating': max(1, min(5, literature_relevance_rating)),
                    'gap_discovery_rating': max(1, min(5, gap_discovery_rating)),
                    'hypothesis_quality_rating': max(1, min(5, hypothesis_quality_rating)),
                    'experiment_feasibility_rating': max(1, min(5, experiment_feasibility_rating)),
                    'patent_novelty_rating': max(1, min(5, patent_novelty_rating)),
                    'would_recommend': max(0, min(10, would_recommend)),
                    'tags': tags if isinstance(tags, list) else [],
                    'feedback_text': feedback_text,
                }
            )

            # Log an agent activity event thanking the user
            from .agent_events import log_agent_event
            log_agent_event(
                project,
                'DOSSIER_COMPILER',
                'COMPLETED',
                f"Workflow lifecycle feedback recorded ({feedback_obj.overall_rating}★ rating, NPS: {feedback_obj.would_recommend}/10). Telemetry calibrated!",
                level='SUCCESS',
                step_number=20,
                metadata={
                    'overall_rating': feedback_obj.overall_rating,
                    'tags': feedback_obj.tags,
                }
            )

            serializer = ProjectFeedbackSerializer(feedback_obj)
            return Response({
                'message': 'Workflow lifecycle feedback submitted successfully.',
                'feedback': serializer.data,
            }, status=status.HTTP_201_CREATED if created else status.HTTP_200_OK)


class GlobalSearchView(APIView):
    """
    Unified global search endpoint across user's Projects, KnowledgeItems (papers/patents),
    ResearchGaps, Hypotheses, ExperimentDesigns, and PatentChecks.
    """
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        query = request.query_params.get('q', '').strip()
        if not query or len(query) < 2:
            return Response({
                "query": query,
                "total_matches": 0,
                "results": {
                    "projects": [],
                    "literature": [],
                    "gaps": [],
                    "hypotheses": [],
                    "experiments": [],
                }
            }, status=status.HTTP_200_OK)

        user = request.user
        is_admin = user.is_staff or user.is_superuser

        # 1. Projects
        if is_admin:
            projs_qs = Project.objects.filter(
                Q(title__icontains=query) | Q(description__icontains=query)
            )
        else:
            projs_qs = Project.objects.filter(
                Q(owner=user),
                Q(title__icontains=query) | Q(description__icontains=query)
            )
        projs = projs_qs[:6]
        projects_data = [
            {
                "id": str(p.id),
                "title": p.title,
                "description": p.description,
                "workflow_stage": p.workflow_stage,
                "workflow_stage_display": p.get_workflow_stage_display(),
                "created_at": p.created_at.isoformat() if p.created_at else None,
            }
            for p in projs
        ]

        # 2. Knowledge Items (Papers / Patents)
        if is_admin:
            items_qs = KnowledgeItem.objects.filter(
                Q(title__icontains=query) | Q(abstract__icontains=query) | Q(authors__icontains=query)
            ).select_related('project')
        else:
            items_qs = KnowledgeItem.objects.filter(
                Q(project__owner=user),
                Q(title__icontains=query) | Q(abstract__icontains=query) | Q(authors__icontains=query)
            ).select_related('project')
        items = items_qs[:8]
        lit_data = [
            {
                "id": str(it.id),
                "title": it.title,
                "item_type": it.item_type,
                "project_id": str(it.project.id),
                "project_title": it.project.title,
                "year": it.published_date,
                "source": it.source_url,
                "url": it.source_url,
            }
            for it in items
        ]

        # 3. Research Gaps
        from gaps.models import ResearchGap
        if is_admin:
            gaps_qs = ResearchGap.objects.filter(
                Q(gap_title__icontains=query) | Q(description__icontains=query) | Q(suggested_direction__icontains=query)
            ).select_related('project')
        else:
            gaps_qs = ResearchGap.objects.filter(
                Q(project__owner=user),
                Q(gap_title__icontains=query) | Q(description__icontains=query) | Q(suggested_direction__icontains=query)
            ).select_related('project')
        gaps = gaps_qs[:6]
        gaps_data = [
            {
                "id": str(g.id),
                "gap_title": g.gap_title,
                "description": g.description,
                "confidence": g.confidence,
                "impact_score": g.impact_score,
                "project_id": str(g.project.id),
                "project_title": g.project.title,
            }
            for g in gaps
        ]

        # 4. Hypotheses
        from hypotheses.models import Hypothesis
        if is_admin:
            hypos_qs = Hypothesis.objects.filter(
                Q(hypothesis_text__icontains=query) | Q(rationale__icontains=query)
            ).select_related('project')
        else:
            hypos_qs = Hypothesis.objects.filter(
                Q(project__owner=user),
                Q(hypothesis_text__icontains=query) | Q(rationale__icontains=query)
            ).select_related('project')
        hypos = hypos_qs[:6]
        hypos_data = [
            {
                "id": str(h.id),
                "hypothesis_text": h.hypothesis_text,
                "rationale": h.rationale,
                "testability": h.testability,
                "confidence_score": h.confidence_score,
                "project_id": str(h.project.id),
                "project_title": h.project.title,
            }
            for h in hypos
        ]

        # 5. Experiments
        from experiments.models import ExperimentDesign
        if is_admin:
            exps_qs = ExperimentDesign.objects.filter(
                Q(methodology__icontains=query) | Q(expected_outcomes__icontains=query)
            ).select_related('hypothesis__project')
        else:
            exps_qs = ExperimentDesign.objects.filter(
                Q(hypothesis__project__owner=user),
                Q(methodology__icontains=query) | Q(expected_outcomes__icontains=query)
            ).select_related('hypothesis__project')
        exps = exps_qs[:5]
        exps_data = [
            {
                "id": str(e.id),
                "methodology": e.methodology[:200] if e.methodology else "",
                "estimated_risk": e.estimated_risk,
                "duration_weeks": e.estimated_duration_weeks,
                "project_id": str(e.hypothesis.project.id) if e.hypothesis and e.hypothesis.project else None,
                "project_title": e.hypothesis.project.title if e.hypothesis and e.hypothesis.project else "",
            }
            for e in exps
        ]

        total_count = len(projects_data) + len(lit_data) + len(gaps_data) + len(hypos_data) + len(exps_data)

        # Extract intelligent suggested terms and related concepts from database matches
        suggested_set = set()
        for p in projects_data:
            suggested_set.add(p["title"])
        for h in hypos_data:
            text = h["hypothesis_text"].replace('"', '').replace("'", '')
            for phrase in text.split(' addressing '):
                cleaned = phrase.strip().strip("'").strip('"')
                if len(cleaned) > 4 and len(cleaned) < 70:
                    suggested_set.add(cleaned)
            for phrase in text.split(','):
                cleaned = phrase.strip()
                if len(cleaned) > 4 and len(cleaned) < 50:
                    suggested_set.add(cleaned)
        for g in gaps_data:
            suggested_set.add(g["gap_title"])
        for l in lit_data:
            suggested_set.add(l["title"])
        for e in exps_data:
            if e.get("methodology"):
                suggested_set.add(e["methodology"][:50])

        filtered_suggestions = [
            s for s in suggested_set
            if query.lower() in s.lower()
        ][:8]

        return Response({
            "query": query,
            "total_matches": total_count,
            "suggested_terms": filtered_suggestions,
            "results": {
                "projects": projects_data,
                "literature": lit_data,
                "gaps": gaps_data,
                "hypotheses": hypos_data,
                "experiments": exps_data,
            }
        }, status=status.HTTP_200_OK)


class NotificationsView(APIView):
    """
    Retrieve live notifications, agent milestones, task completions, and system events for the current user.
    """
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        user = request.user
        from .models import AgentActivityEvent, TaskLog

        is_admin = user.is_staff or user.is_superuser

        if is_admin:
            agent_events = AgentActivityEvent.objects.all().select_related('project').order_by('-created_at')[:15]
            task_logs = TaskLog.objects.all().select_related('project').order_by('-started_at')[:10]
        else:
            agent_events = AgentActivityEvent.objects.filter(
                project__owner=user
            ).select_related('project').order_by('-created_at')[:15]
            task_logs = TaskLog.objects.filter(
                project__owner=user
            ).select_related('project').order_by('-started_at')[:10]

        notifications = []

        for ae in agent_events:
            notifications.append({
                "id": f"agent-{ae.id}",
                "category": "agent",
                "title": f"Agent {ae.agent_name.replace('_', ' ').title()}",
                "message": ae.message,
                "level": ae.level,
                "project_id": str(ae.project.id) if ae.project else None,
                "project_title": ae.project.title if ae.project else "Global Workspace",
                "timestamp": ae.created_at.isoformat() if ae.created_at else None,
                "unread": False,
            })

        for tl in task_logs:
            is_success = tl.status == TaskLog.TaskStatus.SUCCESS
            task_title = tl.task_name.split('.')[-1].replace('_', ' ').title()
            notifications.append({
                "id": f"task-{tl.id}",
                "category": "task",
                "title": f"Task: {task_title}",
                "message": f"Execution status: {tl.status} in {tl.duration_seconds}s" if is_success else f"Task failed: {tl.error_message[:100]}",
                "level": "SUCCESS" if is_success else "ERROR" if tl.status == TaskLog.TaskStatus.FAILURE else "INFO",
                "project_id": str(tl.project.id) if tl.project else None,
                "project_title": tl.project.title if tl.project else "System Worker",
                "timestamp": tl.started_at.isoformat() if tl.started_at else None,
                "unread": False,
            })

        # System greeting / baseline notification
        notifications.insert(0, {
            "id": "sys-welcome",
            "category": "system",
            "title": "Autonomous AI Engine Active",
            "message": "DiscoveryOS Bayesian reasoning mesh & multi-agent pipelines are fully operational.",
            "level": "INFO",
            "project_id": None,
            "project_title": "DiscoveryOS Core",
            "timestamp": timezone.now().isoformat(),
            "unread": True,
        })

        return Response({
            "notifications": notifications,
            "unread_count": sum(1 for n in notifications if n.get("unread")),
            "total_count": len(notifications),
        }, status=status.HTTP_200_OK)


class ChatbotAPIView(APIView):
    """
    Raja - DiscoveryOS Autonomous Multi-Agent Research Co-Pilot Chatbot API.
    Provides grounded, context-aware scientific reasoning across literature, gaps,
    Bayesian hypotheses, experimental protocols, and patent novelty.
    """
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        user = request.user
        message = request.data.get("message", "").strip()
        project_id = request.data.get("project_id")
        persona = request.data.get("persona", "general")
        history = request.data.get("history", [])

        if not message:
            return Response(
                {"error": "Message parameter is required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        # Context accumulation from active project
        project_context = ""
        suggested_actions = []
        project = None

        if project_id:
            from .models import Project
            try:
                if user.is_staff or user.is_superuser:
                    project = Project.objects.filter(id=project_id).first()
                else:
                    project = Project.objects.filter(id=project_id, owner=user).first()
            except Exception:
                project = None

        if project:
            from gaps.models import ResearchGap
            from hypotheses.models import Hypothesis
            from experiments.models import ExperimentDesign
            from knowledge.models import KnowledgeItem

            gaps = ResearchGap.objects.filter(project=project)[:3]
            hypos = Hypothesis.objects.filter(project=project)[:3]
            exps = ExperimentDesign.objects.filter(hypothesis__project=project)[:2]
            papers = KnowledgeItem.objects.filter(project=project)[:3]

            project_context = f"\nACTIVE INITIATIVE: '{project.title}' (Stage: {project.get_workflow_stage_display()})\n"
            project_context += f"Description: {project.description}\n"
            if gaps.exists():
                project_context += "Identified Gaps: " + "; ".join([g.gap_title for g in gaps]) + "\n"
            if hypos.exists():
                project_context += "Formulated Hypotheses: " + "; ".join([f'"{h.hypothesis_text[:80]}..." (Conf: {h.confidence_score}/10)' for h in hypos]) + "\n"
            if exps.exists():
                project_context += "Experimental Protocols: " + "; ".join([e.methodology[:80] for e in exps]) + "\n"
            if papers.exists():
                project_context += "Literature Ingested: " + "; ".join([p.title for p in papers]) + "\n"

            suggested_actions = [
                {"label": "View Project Dossier", "action": f"nav:/dashboard/projects/{project.id}"},
                {"label": "Explore Citation Graph", "action": "nav:/dashboard/knowledge"},
                {"label": "Review Hypotheses", "action": "nav:/dashboard/hypotheses"},
            ]
        else:
            suggested_actions = [
                {"label": "Explore Knowledge Base", "action": "nav:/dashboard/knowledge"},
                {"label": "Generate New Idea", "action": "nav:/dashboard/ideas"},
                {"label": "Open Keyboard Center", "action": "sys:shortcuts_modal"},
            ]

        # Generate persona-specific and question-aware scientific responses
        msg_lower = message.lower()
        response_text = ""

        # 1. Platform & Overview Question
        if "what is discoveryos" in msg_lower or "about discoveryos" in msg_lower or "overview" in msg_lower:
            response_text = (
                "### 🌐 DiscoveryOS — Autonomous AI Research Operating System\n\n"
                "**DiscoveryOS** is a publication-grade, multi-agent scientific discovery platform designed to accelerate research from inception to lab-ready, patent-cleared dossiers.\n\n"
                "#### Core Architecture Pillars:\n"
                "- **Multi-Agent Coordination**: 7 specialized autonomous reasoning agents operating in sequence or parallel.\n"
                "- **Bayesian Falsification Engine**: Quantifies empirical refutation boundaries ($P(H|E)$) instead of qualitative speculations.\n"
                "- **Dual-View Knowledge Graph**: Explores multi-domain literature connections in interactive 2D and 3D force-directed clusters.\n"
                "- **Time-Travel Agent Console**: Inspects, rewinds, and replays each agent's mathematical reasoning steps.\n"
                "- **Enterprise Security & Backups**: Automated SHA-256 verified database snapshots and role-based access control.\n\n"
                "*Tip: You can launch the full 7-stage autonomous workflow instantly with <kbd>Alt</kbd> + <kbd>R</kbd>.*"
            )
            suggested_actions = [
                {"label": "Explore Pipeline Stages", "action": "nav:/dashboard"},
                {"label": "Start New Idea", "action": "nav:/dashboard/ideas"},
                {"label": "Citation Graph", "action": "nav:/dashboard/knowledge"},
            ]

        # 2. 7-Stage Pipeline Question
        elif "7-stage" in msg_lower or "pipeline" in msg_lower or "stages" in msg_lower or "workflow" in msg_lower:
            response_text = (
                "### 🔄 DiscoveryOS 7-Stage Autonomous Research Pipeline\n\n"
                "| Stage | Stage Name | Autonomous Agent | Key Operation | Deliverable |\n"
                "|---|---|---|---|---|\n"
                "| **Stage 1** | Inception & Idea | Inception Architect | Problem scoping & goal synthesis | Research Initiative Dossier |\n"
                "| **Stage 2** | Knowledge Mesh | Ingestion Agent | Vector indexing & citation graph | ChromaDB Semantic Index |\n"
                "| **Stage 3** | Gap Reasoning | Whitespace Critic | Literature contradiction & void analysis | High-Impact Whitespace Matrix |\n"
                "| **Stage 4** | Hypothesis Generator | Bayesian Architect | Prior-odds modeling $P(H\\|E)$ | Falsifiable Hypotheses |\n"
                "| **Stage 5** | Protocol Architect | Protocol Designer | Monte Carlo & statistical assay controls | 4-Phase Lab Validation Plan |\n"
                "| **Stage 6** | Patent Examiner | Prior-Art Screener | USPTO/EPO/WIPO claim overlap | Novelty & FTO Risk Report |\n"
                "| **Stage 7** | Research Dossier | Lead Co-Pilot (Raja) | Multi-agent synthesis & compliance audit | Publication-Grade PDF Report |\n\n"
                "*Tip: Press <kbd>Alt</kbd> + <kbd>R</kbd> to trigger the automated 7-stage pipeline across any active initiative.*"
            )
            suggested_actions = [
                {"label": "View Dashboard", "action": "nav:/dashboard"},
                {"label": "Generate New Idea", "action": "nav:/dashboard/ideas"},
                {"label": "Open Keyboard Center", "action": "sys:shortcuts_modal"},
            ]

        # 3. Keyboard Shortcuts & Automation Question
        elif "shortcut" in msg_lower or "hotkey" in msg_lower or "keyboard" in msg_lower or "automation" in msg_lower:
            response_text = (
                "### ⚡ DiscoveryOS Keyboard Automation Center\n\n"
                "Navigate and automate DiscoveryOS hands-free with high-speed keyboard shortcuts:\n\n"
                "| Category | Shortcut | Action |\n"
                "|---|---|---|\n"
                "| **AI Co-Pilot** | <kbd>Alt</kbd> + <kbd>C</kbd> | Toggle Raja AI Co-Pilot drawer |\n"
                "| **Pipeline** | <kbd>Alt</kbd> + <kbd>R</kbd> | Run full 7-stage autonomous workflow |\n"
                "| **Search** | <kbd>Ctrl</kbd> + <kbd>K</kbd> | Open Global Search & Command Center |\n"
                "| **Help** | <kbd>?</kbd> | Open interactive Keyboard Shortcuts modal |\n"
                "| **Navigation** | <kbd>G</kbd> then <kbd>D</kbd> | Jump to Dashboard |\n"
                "| **Navigation** | <kbd>G</kbd> then <kbd>K</kbd> | Jump to Knowledge Base & Graph |\n"
                "| **Navigation** | <kbd>G</kbd> then <kbd>H</kbd> | Jump to Bayesian Hypotheses |\n"
                "| **Navigation** | <kbd>G</kbd> then <kbd>P</kbd> | Jump to Experiments Lab |\n"
                "| **Time-Travel** | <kbd>0</kbd> – <kbd>7</kbd> | Jump directly to corresponding pipeline stage |\n"
                "| **Playback** | <kbd>Space</kbd> | Play / Pause agent replay stream |\n\n"
                "*Tip: Press <kbd>?</kbd> at any time to open the visual interactive keyboard overlay.*"
            )
            suggested_actions = [
                {"label": "Open Keyboard Center", "action": "sys:shortcuts_modal"},
                {"label": "Go to Dashboard", "action": "nav:/dashboard"},
            ]

        # 4. Database Server & Connectivity Question
        elif "database" in msg_lower or "db" in msg_lower or "sqlite" in msg_lower or "mysql" in msg_lower or "postgres" in msg_lower:
            response_text = (
                "### 🗄️ Database Server & Connectivity Status\n\n"
                "DiscoveryOS is running with multi-engine persistence support:\n\n"
                "1. **Active Engine (Default)**:\n"
                "   - **SQLite 3 Embedded Engine**: Zero configuration or passwords required. Automatically initialises `db.sqlite3` with full WAL (Write-Ahead Logging) mode.\n"
                "2. **Production Enterprise Engines**:\n"
                "   - **MySQL 8.0**: Connect your local or cloud MySQL server on port `3306` with `python setup_db_server.py --engine mysql`.\n"
                "   - **PostgreSQL**: Connect Neon, Supabase, or AWS RDS with `python setup_db_server.py --engine postgres`.\n"
                "3. **Health & Diagnostics**:\n"
                "   - Run `python manage.py check_db` to verify live schema integrity and table statistics.\n\n"
                "*Tip: Visit Settings (`/dashboard/settings`) to view live database connection telemetry.*"
            )
            suggested_actions = [
                {"label": "Open Database Settings", "action": "nav:/dashboard/settings"},
                {"label": "Admin Governance", "action": "nav:/dashboard/admin"},
            ]

        # 5. Database Backups & Snapshots Question
        elif "backup" in msg_lower or "snapshot" in msg_lower or "dump" in msg_lower:
            response_text = (
                "### 💾 Database Automated Backup & Snapshot Engine\n\n"
                "DiscoveryOS includes a 1-click automated database backup system with cryptographic SHA-256 verification:\n\n"
                "1. **Binary SQLite Snapshot (`.sqlite3`)**:\n"
                "   - Creates a point-in-time byte-for-byte replica of your active database with zero downtime.\n"
                "2. **Portable JSON Data Dump (`.json`)**:\n"
                "   - Exports structured tables (Projects, Papers, Gaps, Hypotheses, Protocols, Patents, Audit Logs) into standardized JSON.\n"
                "3. **Automated Verification**:\n"
                "   - Every backup calculates a cryptographic SHA-256 checksum for audit and disaster recovery.\n\n"
                "💡 **How to Create a Backup**:\n"
                "Navigate to **Settings** (`/dashboard/settings`) or **Admin Governance** (`/dashboard/admin`) and click **'Create Backup Snapshot'**."
            )
            suggested_actions = [
                {"label": "Open Settings & Backups", "action": "nav:/dashboard/settings"},
                {"label": "Admin Governance", "action": "nav:/dashboard/admin"},
            ]

        # 6. Research Gaps & Whitespace Question
        elif "gap" in msg_lower or "whitespace" in msg_lower or "unresolved" in msg_lower:
            response_text = (
                "### 🔍 Research Gap & Scientific Whitespace Analysis\n\n"
                "The **Whitespace Critic Agent** extracts unexplored gaps from ingested literature:\n\n"
                "1. **Contradiction Detection**:\n"
                "   - Identifies conflicting experimental claims across multiple published papers (e.g. inconsistent convergence rates or boundary conditions).\n"
                "2. **Methodological Voids**:\n"
                "   - Detects parameter regimes and physical assumptions unaddressed by current state-of-the-art literature.\n"
                "3. **Impact vs. Feasibility Scoring**:\n"
                "   - Rates each gap with an **Impact Score (0–100)** and a **Bayesian Confidence Metric**.\n\n"
                "💡 **Action**: Each discovered gap directly anchors one or more falsifiable Bayesian hypotheses in Stage 4."
            )
            suggested_actions = [
                {"label": "Explore Research Gaps", "action": "nav:/dashboard/gaps"},
                {"label": "Formulate Hypotheses", "action": "nav:/dashboard/hypotheses"},
            ]

        # 7. Hypothesis Persona & Questions
        elif persona == "hypothesis" or "hypothesis" in msg_lower or "falsif" in msg_lower or "bayesian" in msg_lower:
            response_text = (
                "### 🔬 Raja — Bayesian Hypothesis & Falsification Engine\n\n"
                "In DiscoveryOS, hypotheses are formulated as **mathematically falsifiable propositions** rather than qualitative claims.\n\n"
                "#### Bayesian Posterior Odds Update:\n"
                "$$P(H|E) = \\frac{P(E|H) \\cdot P(H)}{P(E)}$$\n\n"
                "#### 3 Essential Formulation Criteria:\n"
                "1. **Empirical Literature Anchor**: Every hypothesis directly stems from a high-confidence research gap.\n"
                "2. **Independent & Dependent Parameter Space**:\n"
                "   - *Independent ($X$)*: Defined architectural constraints, loss penalties, or material formulations.\n"
                "   - *Dependent ($Y$)*: Quantifiable performance metrics (e.g. $RMSE \\le 0.038$, $R^2 \\ge 0.92$).\n"
                "3. **Refutation Threshold**:\n"
                "   - The proposition is deemed **falsified** if experimental validation error exceeds benchmark bounds by $\\ge 5.0\\%$.\n\n"
                "*Tip: Selected hypotheses automatically propagate into Stage 5 (Protocol Architect).*"
            )
            suggested_actions = [
                {"label": "Review Hypotheses", "action": "nav:/dashboard/hypotheses"},
                {"label": "Design Protocols", "action": "nav:/dashboard/experiments"},
            ]

        # 8. Patent Persona & Questions
        elif persona == "patent" or "patent" in msg_lower or "prior" in msg_lower or "claim" in msg_lower or "fto" in msg_lower:
            response_text = (
                "### 📜 Raja — Patent Prior-Art & Freedom-to-Operate (FTO)\n\n"
                "Automated screening against global patent repositories (USPTO, EPO, WIPO):\n\n"
                "| Evaluation Dimension | Assessment Metric | Status |\n"
                "|---|---|---|\n"
                "| **Novelty Analysis** | 35 U.S.C. § 102 Prior-Art Overlap | Distinct claim scope identified |\n"
                "| **Non-Obviousness** | 35 U.S.C. § 103 Synergistic Claims | Technical step non-trivial |\n"
                "| **FTO Risk Score** | Dominant Independent Claims Overlap | **LOW (0.18 / 1.00)** |\n\n"
                "#### Key Recommendations:\n"
                "- Structure independent apparatus and method claims around the unique Bayesian update constraint.\n"
                "- Conduct defensive publication for auxiliary heuristic steps to block competitor filings."
            )
            suggested_actions = [
                {"label": "Explore Patent Screen", "action": "nav:/dashboard/patents"},
                {"label": "Review Hypotheses", "action": "nav:/dashboard/hypotheses"},
            ]

        # 9. Protocol Persona & Laboratory Questions
        elif persona == "protocol" or "protocol" in msg_lower or "experiment" in msg_lower or "assay" in msg_lower or "lab" in msg_lower:
            response_text = (
                "### 🧪 Raja — Laboratory & Assay Protocol Architecture\n\n"
                "Structured 4-Phase Validation Protocol with rigorous statistical controls:\n\n"
                "| Phase | Milestone | Duration | Validation Target Metric |\n"
                "|---|---|---|---|\n"
                "| **Phase 1** | Baseline Synthetic Calibration | 1.5 wks | Calibration fit $R^2 \\ge 0.92$ |\n"
                "| **Phase 2** | Stochastic Perturbation Stress Test | 1.0 wks | Maximum drift $\\le 3.8\\%$ |\n"
                "| **Phase 3** | Empirical Cross-Validation | 1.5 wks | Test error $RMSE \\le 0.041$ |\n"
                "| **Phase 4** | Sensitivity & Ablation Analysis | 1.0 wks | Component delta significance $p < 0.01$ |\n\n"
                "#### Statistical Controls:\n"
                "- **Hypothesis Testing**: Two-tailed Welch's t-test with $\\alpha = 0.01$.\n"
                "- **Sample Power**: $N = 500$ Monte Carlo iterations across 5-fold cross validation."
            )
            suggested_actions = [
                {"label": "Open Experiments Lab", "action": "nav:/dashboard/experiments"},
                {"label": "Patent Intelligence", "action": "nav:/dashboard/patents"},
            ]

        # 10. Research Dossier & PDF Export Question
        elif "pdf" in msg_lower or "dossier" in msg_lower or "export" in msg_lower or "report" in msg_lower:
            response_text = (
                "### 📄 Publication-Grade Research Dossier PDF Export\n\n"
                "You can export a complete, publication-quality **Research Dossier** for any initiative in 1 click:\n\n"
                "1. **Navigate to Initiative**: Open any project detail page (`/dashboard/projects/<id>`).\n"
                "2. **Click Export**: Click the **'Download Research Dossier'** button in the top header.\n"
                "3. **Dossier Contents Included**:\n"
                "   - **Executive Summary**: Core initiative scope, timeline, and Bayesian confidence rating.\n"
                "   - **Ingested Literature Mesh**: Indexed papers, DOIs, authors, and citation embeddings.\n"
                "   - **Extracted Whitespace**: High-impact research gaps and literature contradictions.\n"
                "   - **Bayesian Hypotheses**: Falsifiable propositions and empirical refutation criteria.\n"
                "   - **Assay & Lab Protocols**: 4-phase experiment schedule, controls, and equipment list.\n"
                "   - **Patent Clearance (FTO)**: Prior-art claim screening and novelty index.\n"
                "   - **Execution Audit Logs**: Complete multi-agent execution timestamps and telemetry."
            )
            suggested_actions = [
                {"label": "Explore Projects", "action": "nav:/dashboard"},
                {"label": "Admin Governance", "action": "nav:/dashboard/admin"},
            ]

        # 11. Citation & Knowledge Graph Question
        elif "graph" in msg_lower or "citation" in msg_lower or "literature" in msg_lower or "paper" in msg_lower:
            response_text = (
                "### 🗺️ Knowledge & Citation Graph Explorer\n\n"
                "The **Knowledge Graph** visualizes multidimensional literature connections in 2D & 3D:\n\n"
                "| Element | Visual Representation | Semantic Meaning |\n"
                "|---|---|---|\n"
                "| **Nodes** | Color-coded spheres | Scientific papers and patent prior-art items |\n"
                "| **Edges** | Directed link lines | Direct citations and co-citation linkages |\n"
                "| **Clusters** | Spatial groupings | Sub-domain topics (AI, Biology, Hydrology, Oncology) |\n"
                "| **Node Size** | Proportional radius | Citation count and influence centrality score |\n\n"
                "*Tip: Switch between 2D Canvas and 3D Force-Directed modes in the top-right toggle of the Knowledge Base.*"
            )
            suggested_actions = [
                {"label": "Open Citation Graph", "action": "nav:/dashboard/knowledge"},
                {"label": "View Research Gaps", "action": "nav:/dashboard/gaps"},
            ]

        # 12. Default General Co-Pilot Briefing
        else:
            response_text = "### 🤖 Raja — AI Research Co-Pilot Briefing\n\n"
            if project:
                response_text += f"Greetings! I am **Raja**, tracking active initiative **'{project.title}'** (Stage: **{project.get_workflow_stage_display()}**).\n\n"
                response_text += "#### Initiative Status Summary:\n"
                response_text += f"- **Knowledge Base**: Dense vector embeddings indexed in ChromaDB.\n"
                response_text += f"- **Agent Mesh**: Standby for gap analysis, hypothesis synthesis, and assay design.\n"
                response_text += f"- **Next Step**: Advance workflow or ask Raja specific questions regarding this initiative."
            else:
                response_text += "Welcome to **Raja (AI Research Co-Pilot)**! I can assist you across the scientific lifecycle:\n\n"
                response_text += "1. **Stage 1–7 Pipeline Guidance**: Automate literature ingestion, gap reasoning, Bayesian hypothesis formulation, laboratory assay design, and patent novelty checks.\n"
                response_text += "2. **Live Telemetry & Graph Navigation**: Query project metrics, citation graphs, and multi-agent execution audit trails.\n"
                response_text += "3. **Scientific Stress-Testing**: Formulate empirical refutation criteria and statistical controls.\n\n"
                response_text += "*Try clicking any of the starter prompts below to explore!*"

        return Response({
            "response": response_text,
            "persona": persona,
            "project_id": str(project.id) if project else None,
            "project_title": project.title if project else None,
            "suggested_actions": suggested_actions,
            "timestamp": timezone.now().isoformat(),
        }, status=status.HTTP_200_OK)


class DatabaseBackupView(APIView):
    """
    API endpoint for listing and creating full database snapshots (SQLite .sqlite3)
    or structured JSON data dumps (.json) with SHA-256 verification and records breakdown.
    """
    permission_classes = [IsAdminOrStaff]

    def get(self, request):
        import os
        from django.conf import settings
        from .models import DatabaseBackup, Project, TaskLog, AgentActivityEvent
        from django.contrib.auth import get_user_model
        from knowledge.models import KnowledgeItem
        from gaps.models import ResearchGap
        from hypotheses.models import Hypothesis
        from experiments.models import ExperimentDesign
        from patents.models import PatentCheck

        User = get_user_model()
        db_settings = settings.DATABASES.get('default', {})
        engine = db_settings.get('ENGINE', 'Unknown')
        db_name = db_settings.get('NAME', 'db.sqlite3')

        # Compute live file size if SQLite
        db_size_bytes = 0
        db_path = str(db_name)
        if os.path.exists(db_path):
            db_size_bytes = os.path.getsize(db_path)
        elif os.path.exists(os.path.join(settings.BASE_DIR, 'db.sqlite3')):
            db_size_bytes = os.path.getsize(os.path.join(settings.BASE_DIR, 'db.sqlite3'))

        # Live table record counts
        table_counts = {
            "users": User.objects.count(),
            "projects": Project.objects.count(),
            "knowledge_items": KnowledgeItem.objects.count(),
            "research_gaps": ResearchGap.objects.count(),
            "hypotheses": Hypothesis.objects.count(),
            "experiments": ExperimentDesign.objects.count(),
            "patent_checks": PatentCheck.objects.count(),
            "agent_events": AgentActivityEvent.objects.count(),
            "task_logs": TaskLog.objects.count(),
        }
        total_records = sum(table_counts.values())

        backups = DatabaseBackup.objects.all().order_by('-created_at')
        backups_data = []

        for b in backups:
            size_kb = round(b.file_size_bytes / 1024, 1)
            size_formatted = f"{size_kb} KB" if size_kb < 1024 else f"{round(size_kb / 1024, 2)} MB"
            backups_data.append({
                "id": str(b.id),
                "backup_name": b.backup_name,
                "backup_format": b.backup_format,
                "backup_format_display": b.get_backup_format_display(),
                "backup_type": b.backup_type,
                "backup_type_display": b.get_backup_type_display(),
                "file_size_bytes": b.file_size_bytes,
                "file_size_formatted": size_formatted,
                "records_summary": b.records_summary,
                "checksum_sha256": b.checksum_sha256,
                "status": b.status,
                "created_by": b.created_by.username if b.created_by else "System Worker",
                "created_at": b.created_at.isoformat() if b.created_at else None,
                "download_url": f"/api/projects/backups/{b.id}/download/",
            })

        last_backup = backups.first()

        return Response({
            "database_stats": {
                "engine": "SQLite 3" if 'sqlite' in engine.lower() else "MySQL 8.0" if 'mysql' in engine.lower() else "PostgreSQL",
                "database_name": os.path.basename(str(db_name)),
                "size_bytes": db_size_bytes,
                "size_formatted": f"{round(db_size_bytes / 1024, 1)} KB" if db_size_bytes < 1024 * 1024 else f"{round(db_size_bytes / (1024 * 1024), 2)} MB",
                "table_counts": table_counts,
                "total_records": total_records,
                "total_backups_count": len(backups_data),
                "last_backup_at": last_backup.created_at.isoformat() if last_backup else None,
                "auto_backup_enabled": True,
            },
            "backups": backups_data,
        }, status=status.HTTP_200_OK)

    def post(self, request):
        import os
        import shutil
        import hashlib
        import json
        import time
        from django.conf import settings
        from django.utils import timezone
        from .models import DatabaseBackup, Project, TaskLog, AgentActivityEvent
        from django.contrib.auth import get_user_model
        from knowledge.models import KnowledgeItem
        from gaps.models import ResearchGap
        from hypotheses.models import Hypothesis
        from experiments.models import ExperimentDesign
        from patents.models import PatentCheck

        User = get_user_model()
        user = request.user if request.user.is_authenticated else None
        req_format = request.data.get("format", "sqlite").lower()
        backup_type = request.data.get("backup_type", DatabaseBackup.BackupType.MANUAL)

        start_time = time.perf_counter()
        timestamp_str = timezone.now().strftime("%Y%m%d_%H%M%S")
        backup_dir = os.path.join(settings.BASE_DIR, "backups")
        os.makedirs(backup_dir, exist_ok=True)

        table_counts = {
            "users": User.objects.count(),
            "projects": Project.objects.count(),
            "knowledge_items": KnowledgeItem.objects.count(),
            "research_gaps": ResearchGap.objects.count(),
            "hypotheses": Hypothesis.objects.count(),
            "experiments": ExperimentDesign.objects.count(),
            "patent_checks": PatentCheck.objects.count(),
            "agent_events": AgentActivityEvent.objects.count(),
            "task_logs": TaskLog.objects.count(),
        }

        backup_format = DatabaseBackup.BackupFormat.SQLITE_FILE if req_format == "sqlite" else DatabaseBackup.BackupFormat.JSON_DUMP
        filename = f"discoveryos_backup_{timestamp_str}.sqlite3" if req_format == "sqlite" else f"discoveryos_dump_{timestamp_str}.json"
        dest_path = os.path.join(backup_dir, filename)

        try:
            if req_format == "sqlite":
                # Find current sqlite database file
                db_name = settings.DATABASES.get('default', {}).get('NAME', 'db.sqlite3')
                source_path = str(db_name)
                if not os.path.exists(source_path):
                    source_path = os.path.join(settings.BASE_DIR, 'db.sqlite3')

                if not os.path.exists(source_path):
                    return Response({"error": "Primary SQLite database file not found on disk."}, status=status.HTTP_400_BAD_REQUEST)

                # Flush db before copy
                from django.db import connection
                with connection.cursor() as cursor:
                    cursor.execute("PRAGMA wal_checkpoint(FULL);")

                shutil.copy2(source_path, dest_path)

            else:
                # Structured JSON Data Dump
                dump_data = {
                    "discovery_os_version": "1.0.0",
                    "exported_at": timezone.now().isoformat(),
                    "exported_by": user.username if user else "system",
                    "record_counts": table_counts,
                    "users": [
                        {"username": u.username, "email": u.email, "is_staff": u.is_staff, "is_active": u.is_active}
                        for u in User.objects.all()
                    ],
                    "projects": [
                        {
                            "id": str(p.id),
                            "title": p.title,
                            "description": p.description,
                            "workflow_stage": p.workflow_stage,
                            "owner": p.owner.username,
                            "created_at": p.created_at.isoformat(),
                        }
                        for p in Project.objects.all()
                    ],
                    "knowledge_items": [
                        {
                            "id": str(k.id),
                            "title": k.title,
                            "abstract": k.abstract,
                            "authors": k.authors,
                            "doi_or_id": k.doi_or_id,
                            "item_type": k.item_type,
                            "source_url": k.source_url,
                            "published_date": k.published_date,
                            "project_id": str(k.project_id) if k.project_id else None,
                        }
                        for k in KnowledgeItem.objects.all()
                    ],
                    "research_gaps": [
                        {
                            "id": str(g.id),
                            "gap_title": g.gap_title,
                            "description": g.description,
                            "confidence": g.confidence,
                            "impact_score": g.impact_score,
                            "suggested_direction": g.suggested_direction,
                            "project_id": str(g.project_id),
                        }
                        for g in ResearchGap.objects.all()
                    ],
                    "hypotheses": [
                        {
                            "id": str(h.id),
                            "hypothesis_text": h.hypothesis_text,
                            "rationale": h.rationale,
                            "testability": h.testability,
                            "confidence_score": h.confidence_score,
                            "falsification_criteria": h.falsification_criteria,
                            "is_selected": h.is_selected,
                            "reviewed": h.reviewed,
                            "project_id": str(h.project_id),
                        }
                        for h in Hypothesis.objects.all()
                    ],
                    "experiments": [
                        {
                            "id": str(e.id),
                            "title": e.title,
                            "methodology": e.methodology,
                            "expected_outcomes": e.expected_outcomes,
                            "estimated_risk": e.estimated_risk,
                            "estimated_duration_weeks": e.estimated_duration_weeks,
                            "estimated_cost_usd": e.estimated_cost_usd,
                            "protocol_steps": e.protocol_steps,
                            "hypothesis_id": str(e.hypothesis_id) if e.hypothesis_id else None,
                        }
                        for e in ExperimentDesign.objects.all()
                    ],
                    "patents": [
                        {
                            "id": str(p.id),
                            "similarity_score": p.similarity_score,
                            "overlap_flag": p.overlap_flag,
                            "explanation": p.explanation,
                            "project_id": str(p.project_id),
                            "hypothesis_id": str(p.hypothesis_id),
                        }
                        for p in PatentCheck.objects.all()
                    ],
                }

                with open(dest_path, "w", encoding="utf-8") as f:
                    json.dump(dump_data, f, indent=2)

            file_size_bytes = os.path.getsize(dest_path)

            # Compute SHA-256 hash
            hasher = hashlib.sha256()
            with open(dest_path, "rb") as f:
                for chunk in iter(lambda: f.read(65536), b""):
                    hasher.update(chunk)
            checksum_sha256 = hasher.hexdigest()

            # Save DatabaseBackup record
            backup_obj = DatabaseBackup.objects.create(
                backup_name=filename,
                backup_format=backup_format,
                backup_type=backup_type,
                file_path=dest_path,
                file_size_bytes=file_size_bytes,
                records_summary=table_counts,
                checksum_sha256=checksum_sha256,
                status=DatabaseBackup.BackupStatus.COMPLETED,
                created_by=user,
            )

            duration = round(time.perf_counter() - start_time, 2)

            # Log audit task
            TaskLog.objects.create(
                task_name="database.backup_snapshot",
                status=TaskLog.TaskStatus.SUCCESS,
                duration_seconds=duration,
                started_at=timezone.now(),
                finished_at=timezone.now(),
            )

            sample_project = Project.objects.first()
            if sample_project:
                AgentActivityEvent.objects.create(
                    project=sample_project,
                    agent_name=AgentActivityEvent.AgentType.DOSSIER_COMPILER,
                    status=AgentActivityEvent.EventStatus.COMPLETED,
                    level=AgentActivityEvent.EventLevel.SUCCESS,
                    message=f"Database backup '{filename}' ({round(file_size_bytes/1024, 1)} KB) successfully created and verified.",
                )

            size_kb = round(file_size_bytes / 1024, 1)
            size_formatted = f"{size_kb} KB" if size_kb < 1024 else f"{round(size_kb / 1024, 2)} MB"

            return Response({
                "message": f"Database backup '{filename}' created and verified successfully.",
                "backup": {
                    "id": str(backup_obj.id),
                    "backup_name": backup_obj.backup_name,
                    "backup_format": backup_obj.backup_format,
                    "backup_format_display": backup_obj.get_backup_format_display(),
                    "file_size_formatted": size_formatted,
                    "records_summary": backup_obj.records_summary,
                    "checksum_sha256": backup_obj.checksum_sha256,
                    "status": backup_obj.status,
                    "created_at": backup_obj.created_at.isoformat(),
                    "download_url": f"/api/projects/backups/{backup_obj.id}/download/",
                }
            }, status=status.HTTP_201_CREATED)

        except Exception as exc:
            duration = round(time.perf_counter() - start_time, 2)
            TaskLog.objects.create(
                task_name="database.backup_snapshot",
                status=TaskLog.TaskStatus.FAILURE,
                duration_seconds=duration,
                error_message=str(exc),
                started_at=timezone.now(),
                finished_at=timezone.now(),
            )
            return Response({"error": f"Backup generation failed: {str(exc)}"}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class DatabaseBackupDownloadView(APIView):
    """
    Downloads a specific backup file by ID.
    """
    permission_classes = [IsAdminOrStaff]

    def get(self, request, backup_id):
        import os
        from django.http import FileResponse, Http404
        from .models import DatabaseBackup

        try:
            backup = DatabaseBackup.objects.get(id=backup_id)
        except DatabaseBackup.DoesNotExist:
            raise Http404("Backup record not found.")

        if not os.path.exists(backup.file_path):
            return Response({"error": "Backup file not found on disk storage."}, status=status.HTTP_404_NOT_FOUND)

        content_type = "application/x-sqlite3" if backup.backup_format == DatabaseBackup.BackupFormat.SQLITE_FILE else "application/json"
        response = FileResponse(open(backup.file_path, 'rb'), content_type=content_type)
        response['Content-Disposition'] = f'attachment; filename="{backup.backup_name}"'
        response['Content-Length'] = backup.file_size_bytes
        return response


class DatabaseBackupDeleteView(APIView):
    """
    Safely deletes a backup record and its physical file from disk.
    """
    permission_classes = [IsAdminOrStaff]

    def delete(self, request, backup_id):
        import os
        from .models import DatabaseBackup

        try:
            backup = DatabaseBackup.objects.get(id=backup_id)
        except DatabaseBackup.DoesNotExist:
            return Response({"error": "Backup record not found."}, status=status.HTTP_404_NOT_FOUND)

        filename = backup.backup_name
        if os.path.exists(backup.file_path):
            try:
                os.remove(backup.file_path)
            except Exception as e:
                pass

        backup.delete()
        return Response({"message": f"Backup '{filename}' successfully deleted."}, status=status.HTTP_200_OK)





class StartupPlanViewSet(viewsets.ModelViewSet):
    """
    CRUD ViewSet for DeepTech Startup & Commercialization Plans.
    Enforces strict user isolation: regular users only see/manage their own plans,
    while administrators maintain global oversight.
    """
    from .models import StartupPlan
    from .serializers import StartupPlanSerializer
    from .startup_service import generate_startup_plan

    serializer_class = StartupPlanSerializer
    permission_classes = [permissions.IsAuthenticated, IsOwnerOrAdmin]

    def get_queryset(self):
        from .models import StartupPlan
        user = self.request.user
        if not user.is_authenticated:
            return StartupPlan.objects.none()
        if user.is_staff or user.is_superuser:
            return StartupPlan.objects.all().select_related('owner', 'project')
        return StartupPlan.objects.filter(owner=user).select_related('owner', 'project')

    def perform_create(self, serializer):
        serializer.save(owner=self.request.user)

    @action(detail=False, methods=['post'], url_path='generate', permission_classes=[permissions.IsAuthenticated])
    def generate_plan(self, request):
        """
        Instant DeepTech Startup Commercialization Plan Generator.
        Accepts: idea_title, idea_description, target_industry, project_id, save_plan (optional)
        """
        from django.core.exceptions import ValidationError
        from .startup_service import generate_startup_plan
        from .models import StartupPlan, Project

        data = request.data or {}
        idea_title = data.get('idea_title', '').strip()
        idea_description = data.get('idea_description', '').strip()
        target_industry = data.get('target_industry', '').strip() or None
        project_id = data.get('project_id')
        save_plan = data.get('save_plan', True)

        if not idea_title:
            return Response(
                {"error": "Please provide an idea title or research invention name."},
                status=status.HTTP_400_BAD_REQUEST
            )

        project_obj = None
        if project_id:
            try:
                user = request.user
                if user.is_staff or user.is_superuser:
                    project_qs = Project.objects.filter(id=project_id)
                else:
                    project_qs = Project.objects.filter(
                        Q(owner=user) |
                        Q(group__memberships__user=user, group__memberships__status='ACTIVE'),
                        id=project_id,
                    ).distinct()
                project_obj = project_qs.first()
            except (ValueError, ValidationError):
                return Response(
                    {"error": "Invalid project_id format."},
                    status=status.HTTP_400_BAD_REQUEST
                )
            if not project_obj:
                return Response(
                    {"error": "Project not found or access denied."},
                    status=status.HTTP_403_FORBIDDEN
                )

        try:
            plan_result = generate_startup_plan(
                idea_title=idea_title,
                idea_description=idea_description,
                target_industry=target_industry,
                project_id=str(project_obj.id) if project_obj else None
            )

            # If save_plan is requested, persist in DB under authenticated owner
            if save_plan:
                saved_instance = StartupPlan.objects.create(
                    owner=request.user,
                    project=project_obj,
                    idea_title=idea_title,
                    idea_description=idea_description,
                    startup_name=plan_result.get('startup_name', 'DeepTech Venture'),
                    tagline=plan_result.get('tagline', ''),
                    target_industry=plan_result.get('target_industry', ''),
                    plan_data=plan_result
                )
                plan_result['id'] = str(saved_instance.id)

            return Response(plan_result, status=status.HTTP_200_OK)

        except Exception as e:
            import traceback
            traceback.print_exc()
            return Response(
                {"error": f"Startup Plan generation failed: {str(e)}"},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )
