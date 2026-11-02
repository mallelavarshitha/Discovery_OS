from django.contrib import admin, messages
from django.utils.translation import ngettext
from .models import Project, AgentActivityEvent, TaskLog, ProjectStageHistory, ExternalApiHealthLog, DatabaseBackup
from gaps.models import ResearchGap
from hypotheses.models import Hypothesis


class ResearchGapInline(admin.TabularInline):
    model = ResearchGap
    extra = 0
    fields = ('gap_title', 'gap_type', 'confidence', 'impact_score', 'created_at')
    readonly_fields = ('created_at',)
    show_change_link = True


class HypothesisInline(admin.TabularInline):
    model = Hypothesis
    extra = 0
    fields = ('hypothesis_text', 'testability', 'confidence_score', 'is_selected', 'created_at')
    readonly_fields = ('created_at',)
    show_change_link = True


class TaskLogInline(admin.TabularInline):
    model = TaskLog
    extra = 0
    fields = ('task_name', 'status', 'duration_seconds', 'started_at', 'finished_at', 'error_message')
    readonly_fields = ('task_name', 'status', 'duration_seconds', 'started_at', 'finished_at', 'error_message')
    can_delete = False
    ordering = ('-started_at',)


class AgentActivityEventInline(admin.TabularInline):
    model = AgentActivityEvent
    extra = 0
    fields = ('agent_name', 'status', 'level', 'step_number', 'message', 'created_at')
    readonly_fields = ('agent_name', 'status', 'level', 'step_number', 'message', 'created_at')
    can_delete = False
    ordering = ('-created_at',)


@admin.register(Project)
class ProjectAdmin(admin.ModelAdmin):
    list_display = (
        'title',
        'workflow_stage',
        'owner',
        'archived',
        'get_gaps_count',
        'get_hypotheses_count',
        'created_at',
        'updated_at',
    )
    list_filter = ('workflow_stage', 'archived', 'created_at', 'updated_at')
    search_fields = ('title', 'description', 'owner__username', 'owner__email')
    readonly_fields = ('id', 'created_at', 'updated_at')
    inlines = [ResearchGapInline, HypothesisInline, TaskLogInline, AgentActivityEventInline]

    actions = [
        'rerun_knowledge_collection',
        'rerun_gap_analysis',
        'rerun_hypothesis_generation',
        'rerun_experiment_design',
        'rerun_patent_check',
        'advance_to_next_stage',
        'reset_workflow_stage',
        'archive_projects',
        'unarchive_projects',
    ]

    def get_gaps_count(self, obj):
        return obj.research_gaps.count()
    get_gaps_count.short_description = 'Gaps'

    def get_hypotheses_count(self, obj):
        return obj.hypotheses.count()
    get_hypotheses_count.short_description = 'Hypotheses'

    @admin.action(description="📦 Archive selected projects (Soft Delete)")
    def archive_projects(self, request, queryset):
        count = queryset.update(archived=True)
        self.message_user(
            request,
            f"Archived {count} project(s) (soft deleted).",
            messages.WARNING
        )

    @admin.action(description="♻️ Unarchive selected projects")
    def unarchive_projects(self, request, queryset):
        count = queryset.update(archived=False)
        self.message_user(
            request,
            f"Unarchived {count} project(s) back to active state.",
            messages.SUCCESS
        )

    @admin.action(description="⚡ Re-run Knowledge Collection for selected projects")
    def rerun_knowledge_collection(self, request, queryset):
        from knowledge.tasks import dispatch_knowledge_collection
        count = 0
        for project in queryset:
            project.workflow_stage = Project.WorkflowStage.KNOWLEDGE_COLLECTION
            project.save(update_fields=['workflow_stage'])
            dispatch_knowledge_collection(str(project.id))
            count += 1
        self.message_user(
            request,
            f"Successfully triggered knowledge collection on {count} project(s).",
            messages.SUCCESS
        )

    @admin.action(description="⚡ Re-run Gap Analysis Agent for selected projects")
    def rerun_gap_analysis(self, request, queryset):
        from gaps.tasks import dispatch_gap_analysis
        count = 0
        for project in queryset:
            project.workflow_stage = Project.WorkflowStage.GAP_ANALYSIS
            project.save(update_fields=['workflow_stage'])
            dispatch_gap_analysis(str(project.id))
            count += 1
        self.message_user(
            request,
            f"Successfully triggered gap analysis on {count} project(s).",
            messages.SUCCESS
        )

    @admin.action(description="⚡ Re-run Hypothesis Generation for selected projects")
    def rerun_hypothesis_generation(self, request, queryset):
        from hypotheses.tasks import dispatch_hypothesis_generation
        count = 0
        for project in queryset:
            project.workflow_stage = Project.WorkflowStage.HYPOTHESIS_GENERATION
            project.save(update_fields=['workflow_stage'])
            dispatch_hypothesis_generation(str(project.id))
            count += 1
        self.message_user(
            request,
            f"Successfully triggered hypothesis generation on {count} project(s).",
            messages.SUCCESS
        )

    @admin.action(description="⚡ Re-run Experiment Design Agent for selected projects")
    def rerun_experiment_design(self, request, queryset):
        from experiments.services import design_all_experiments_for_project
        count = 0
        for project in queryset:
            design_all_experiments_for_project(str(project.id))
            count += 1
        self.message_user(
            request,
            f"Successfully synthesized experiment protocols on {count} project(s).",
            messages.SUCCESS
        )

    @admin.action(description="⚡ Re-run Patent Intelligence Check for selected projects")
    def rerun_patent_check(self, request, queryset):
        from patents.services import check_all_patents_for_project
        count = 0
        for project in queryset:
            check_all_patents_for_project(str(project.id))
            count += 1
        self.message_user(
            request,
            f"Successfully executed patent intelligence checks on {count} project(s).",
            messages.SUCCESS
        )

    @admin.action(description="⏩ Advance selected projects to Next Stage")
    def advance_to_next_stage(self, request, queryset):
        stages = [choice[0] for choice in Project.WorkflowStage.choices]
        count = 0
        for project in queryset:
            try:
                curr_idx = stages.index(project.workflow_stage)
                if curr_idx < len(stages) - 1:
                    project.workflow_stage = stages[curr_idx + 1]
                    project.save(update_fields=['workflow_stage'])
                    count += 1
            except ValueError:
                pass
        self.message_user(
            request,
            f"Advanced {count} project(s) to the next workflow stage.",
            messages.SUCCESS
        )

    @admin.action(description="🔄 Reset selected projects to IDEA_GENERATION")
    def reset_workflow_stage(self, request, queryset):
        count = queryset.update(workflow_stage=Project.WorkflowStage.IDEA_GENERATION)
        self.message_user(
            request,
            f"Reset {count} project(s) to Idea Generation stage.",
            messages.WARNING
        )


@admin.register(TaskLog)
class TaskLogAdmin(admin.ModelAdmin):
    list_display = ('task_name', 'status', 'project', 'duration_seconds', 'started_at', 'finished_at')
    list_filter = ('status', 'task_name', 'started_at')
    search_fields = ('task_name', 'task_id', 'project__title', 'error_message')
    readonly_fields = ('id', 'started_at', 'finished_at', 'duration_seconds')


@admin.register(AgentActivityEvent)
class AgentActivityEventAdmin(admin.ModelAdmin):
    list_display = ('agent_name', 'status', 'level', 'step_number', 'project', 'created_at')
    list_filter = ('agent_name', 'status', 'level', 'created_at')
    search_fields = ('agent_name', 'message', 'project__title')
    readonly_fields = ('id', 'created_at')


@admin.register(ProjectStageHistory)
class ProjectStageHistoryAdmin(admin.ModelAdmin):
    list_display = ('project', 'from_stage', 'to_stage', 'duration_seconds', 'transitioned_at')
    list_filter = ('to_stage', 'from_stage', 'transitioned_at')
    search_fields = ('project__title', 'from_stage', 'to_stage')
    readonly_fields = ('id', 'transitioned_at')


@admin.register(ExternalApiHealthLog)
class ExternalApiHealthLogAdmin(admin.ModelAdmin):
    list_display = ('service_name', 'status', 'status_code', 'latency_ms', 'endpoint', 'timestamp')
    list_filter = ('service_name', 'status', 'timestamp')
    search_fields = ('service_name', 'endpoint', 'error_message')
    readonly_fields = ('id', 'timestamp')


@admin.register(DatabaseBackup)
class DatabaseBackupAdmin(admin.ModelAdmin):
    list_display = (
        'backup_name',
        'backup_format',
        'backup_type',
        'status',
        'file_size_bytes',
        'checksum_sha256',
        'created_by',
        'created_at',
    )
    list_filter = ('backup_format', 'backup_type', 'status', 'created_at')
    search_fields = ('backup_name', 'file_path', 'checksum_sha256', 'error_message')
    readonly_fields = ('id', 'created_at', 'file_size_bytes', 'checksum_sha256')



