import uuid
from django.db import models
from django.contrib.auth.models import User
from .disciplines import Discipline


class Project(models.Model):
    class WorkflowStage(models.TextChoices):
        IDEA_GENERATION = 'IDEA_GENERATION', 'Idea Generation'
        KNOWLEDGE_COLLECTION = 'KNOWLEDGE_COLLECTION', 'Knowledge Collection'
        GAP_ANALYSIS = 'GAP_ANALYSIS', 'Gap Analysis'
        HYPOTHESIS_GENERATION = 'HYPOTHESIS_GENERATION', 'Hypothesis Generation'
        EXPERIMENT_DESIGN = 'EXPERIMENT_DESIGN', 'Experiment Design'
        PATENT_CHECK = 'PATENT_CHECK', 'Patent Check'
        COMPLETED = 'COMPLETED', 'Completed'

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    title = models.CharField(max_length=255)
    description = models.TextField(blank=True, default='')
    owner = models.ForeignKey(User, on_delete=models.CASCADE, related_name='projects')
    discipline = models.CharField(
        max_length=50,
        choices=Discipline.choices,
        default=Discipline.GENERAL,
        help_text="Primary research discipline tailoring AI reasoning, methodology, and evaluation metrics",
    )
    workflow_stage = models.CharField(
        max_length=50,
        choices=WorkflowStage.choices,
        default=WorkflowStage.IDEA_GENERATION,
    )
    archived = models.BooleanField(default=False, help_text="Soft-delete archive flag")
    group = models.ForeignKey(
        'groups.ResearchGroup',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='projects',
        help_text="Optional research group workspace sharing this project"
    )
    visibility = models.CharField(
        max_length=20,
        choices=[('PERSONAL', 'Personal'), ('GROUP', 'Group Shared')],
        default='PERSONAL',
    )
    metadata = models.JSONField(default=dict, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']
        permissions = [
            ('advance_stage', 'Can advance workflow stage (Stage 1-7)'),
            ('download_report', 'Can export publication-grade PDF research dossier'),
            ('archive_project', 'Can archive or restore research project'),
            ('share_project_with_group', 'Can share project with research groups'),
            ('view_analytics', 'Can view project executive telemetry and stage lineage'),
        ]

    def __str__(self):
        return f"{self.title} ({self.get_workflow_stage_display()})"


class AgentActivityEvent(models.Model):
    """
    Represents an autonomous action, reasoning step, or handoff event emitted
    by specialized AI agents during pipeline execution.
    """
    class AgentType(models.TextChoices):
        KNOWLEDGE_COLLECTOR = 'KNOWLEDGE_COLLECTOR', 'Knowledge Collector Agent'
        CHROMA_VECTOR = 'CHROMA_VECTOR', 'Chroma Vector Agent'
        GAP_REASONING = 'GAP_REASONING', 'Gap Reasoning Agent'
        BAYESIAN_HYPOTHESIS = 'BAYESIAN_HYPOTHESIS', 'Bayesian Hypothesis Agent'
        PROTOCOL_ARCHITECT = 'PROTOCOL_ARCHITECT', 'Protocol Architect Agent'
        PRIOR_ART_EXAMINER = 'PRIOR_ART_EXAMINER', 'Prior-Art Examiner Agent'
        DOSSIER_COMPILER = 'DOSSIER_COMPILER', 'Executive Dossier Compiler'

    class EventStatus(models.TextChoices):
        INITIALIZING = 'INITIALIZING', 'Initializing'
        HARVESTING = 'HARVESTING', 'Harvesting Literature'
        REASONING = 'REASONING', 'Reasoning & Synthesis'
        SYNTHESIZING = 'SYNTHESIZING', 'Synthesizing Protocol'
        EVALUATING = 'EVALUATING', 'Evaluating Claims'
        COMPLETED = 'COMPLETED', 'Completed Stage'
        FAILED = 'FAILED', 'Failed / Warning'

    class EventLevel(models.TextChoices):
        INFO = 'INFO', 'Info'
        SUCCESS = 'SUCCESS', 'Success'
        WARNING = 'WARNING', 'Warning'
        ERROR = 'ERROR', 'Error'

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    project = models.ForeignKey(
        Project,
        on_delete=models.CASCADE,
        related_name='agent_events'
    )
    agent_name = models.CharField(
        max_length=64,
        choices=AgentType.choices,
        default=AgentType.KNOWLEDGE_COLLECTOR
    )
    status = models.CharField(
        max_length=32,
        choices=EventStatus.choices,
        default=EventStatus.REASONING
    )
    message = models.TextField()
    level = models.CharField(
        max_length=16,
        choices=EventLevel.choices,
        default=EventLevel.INFO
    )
    step_number = models.IntegerField(default=1)
    metadata = models.JSONField(default=dict, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['created_at']
        indexes = [
            models.Index(fields=['project', 'created_at']),
            models.Index(fields=['project', 'agent_name']),
        ]

    def __str__(self):
        return f"[{self.agent_name} - {self.status}] {self.message[:60]}"


class TaskLog(models.Model):
    """
    Lightweight execution log for background Celery tasks, tracking execution health,
    execution latency, success/failure rates, and error traces.
    """
    class TaskStatus(models.TextChoices):
        PENDING = 'PENDING', 'Pending'
        RUNNING = 'RUNNING', 'Running'
        SUCCESS = 'SUCCESS', 'Success'
        FAILURE = 'FAILURE', 'Failure'
        RETRY = 'RETRY', 'Retrying'

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    task_name = models.CharField(max_length=128)
    task_id = models.CharField(max_length=128, blank=True, default='')
    project = models.ForeignKey(
        Project,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='task_logs'
    )
    status = models.CharField(
        max_length=32,
        choices=TaskStatus.choices,
        default=TaskStatus.PENDING
    )
    started_at = models.DateTimeField(auto_now_add=True)
    finished_at = models.DateTimeField(null=True, blank=True)
    duration_seconds = models.FloatField(default=0.0)
    error_message = models.TextField(blank=True, default='')
    metadata = models.JSONField(default=dict, blank=True)

    class Meta:
        ordering = ['-started_at']
        indexes = [
            models.Index(fields=['task_name', 'status']),
            models.Index(fields=['started_at']),
        ]

    def __str__(self):
        return f"[{self.task_name} - {self.status}] {self.started_at.strftime('%Y-%m-%d %H:%M:%S')}"


class ProjectStageHistory(models.Model):
    """
    Logs every workflow stage transition for duration and velocity calculations.
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    project = models.ForeignKey(
        Project,
        on_delete=models.CASCADE,
        related_name='stage_history'
    )
    from_stage = models.CharField(max_length=50)
    to_stage = models.CharField(max_length=50)
    duration_seconds = models.FloatField(default=0.0)
    transitioned_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-transitioned_at']
        indexes = [
            models.Index(fields=['project', 'to_stage']),
            models.Index(fields=['transitioned_at']),
        ]

    def __str__(self):
        return f"{self.project.title[:30]}: {self.from_stage} -> {self.to_stage}"


class ExternalApiHealthLog(models.Model):
    """
    Tracks external academic graph, patent API, and LLM endpoint availability and latency.
    """
    class ApiStatus(models.TextChoices):
        OK = 'OK', 'Healthy / OK'
        RATE_LIMITED = 'RATE_LIMITED', 'Rate Limited (429)'
        ERROR = 'ERROR', 'Error / Offline'

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    service_name = models.CharField(max_length=64)  # e.g. 'Semantic Scholar', 'USPTO PatentsView', 'Gemini LLM', 'OpenAlex', 'ChromaDB'
    endpoint = models.CharField(max_length=255)
    status = models.CharField(
        max_length=32,
        choices=ApiStatus.choices,
        default=ApiStatus.OK
    )
    status_code = models.IntegerField(null=True, blank=True)
    latency_ms = models.FloatField(default=0.0)
    error_message = models.TextField(blank=True, default='')
    timestamp = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-timestamp']
        indexes = [
            models.Index(fields=['service_name', 'status']),
            models.Index(fields=['timestamp']),
        ]

    def __str__(self):
        return f"[{self.service_name}] {self.status} ({self.latency_ms:.1f}ms) at {self.timestamp.strftime('%H:%M:%S')}"


class DatabaseBackup(models.Model):
    """
    Tracks full SQLite snapshots, structured JSON dumps, and automated backup schedules
    for the DiscoveryOS database with SHA-256 integrity validation and records telemetry.
    """
    class BackupFormat(models.TextChoices):
        SQLITE_FILE = 'SQLITE_FILE', 'SQLite Snapshot (.sqlite3)'
        JSON_DUMP = 'JSON_DUMP', 'JSON Data Dump (.json)'

    class BackupType(models.TextChoices):
        MANUAL = 'MANUAL', 'Manual User Backup'
        SCHEDULED_DAILY = 'SCHEDULED_DAILY', 'Automated Daily Backup'
        SCHEDULED_WEEKLY = 'SCHEDULED_WEEKLY', 'Automated Weekly Backup'
        PRE_MIGRATION = 'PRE_MIGRATION', 'Pre-Migration Safeguard'

    class BackupStatus(models.TextChoices):
        COMPLETED = 'COMPLETED', 'Completed / Verified'
        IN_PROGRESS = 'IN_PROGRESS', 'In Progress'
        FAILED = 'FAILED', 'Failed'

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    backup_name = models.CharField(max_length=255, unique=True)
    backup_format = models.CharField(
        max_length=32,
        choices=BackupFormat.choices,
        default=BackupFormat.SQLITE_FILE
    )
    backup_type = models.CharField(
        max_length=32,
        choices=BackupType.choices,
        default=BackupType.MANUAL
    )
    file_path = models.CharField(max_length=512)
    file_size_bytes = models.BigIntegerField(default=0)
    records_summary = models.JSONField(
        default=dict,
        blank=True,
        help_text="JSON breakdown of total records backed up per table (users, projects, literature, gaps, hypotheses, etc.)"
    )
    checksum_sha256 = models.CharField(
        max_length=64,
        blank=True,
        default='',
        help_text="SHA-256 integrity hash for data authenticity verification"
    )
    status = models.CharField(
        max_length=32,
        choices=BackupStatus.choices,
        default=BackupStatus.COMPLETED
    )
    error_message = models.TextField(blank=True, default='')
    created_by = models.ForeignKey(
        User,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name='database_backups'
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['status', 'created_at']),
            models.Index(fields=['backup_format']),
        ]
        permissions = [
            ('create_system_backup', 'Can initiate on-demand system database backup'),
            ('restore_system_backup', 'Can restore database from snapshot'),
            ('download_system_backup', 'Can download database backup files'),
        ]

    def __str__(self):
        return f"{self.backup_name} ({self.get_backup_format_display()}) - {self.status}"


class ProjectFeedback(models.Model):
    """
    Stores structured user feedback, dimensional AI quality ratings, NPS recommendations,
    and qualitative researcher remarks submitted upon completion of a project workflow lifecycle.
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    project = models.ForeignKey(
        Project,
        on_delete=models.CASCADE,
        related_name='feedbacks'
    )
    user = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name='project_feedbacks'
    )
    overall_rating = models.IntegerField(
        default=5,
        help_text="Overall rating from 1 (poor) to 5 (excellent)"
    )
    literature_relevance_rating = models.IntegerField(
        default=5,
        help_text="Rating from 1 to 5 for paper discovery and citation accuracy"
    )
    gap_discovery_rating = models.IntegerField(
        default=5,
        help_text="Rating from 1 to 5 for identifying real research gaps"
    )
    hypothesis_quality_rating = models.IntegerField(
        default=5,
        help_text="Rating from 1 to 5 for Bayesian hypothesis formulation"
    )
    experiment_feasibility_rating = models.IntegerField(
        default=5,
        help_text="Rating from 1 to 5 for protocol feasibility"
    )
    patent_novelty_rating = models.IntegerField(
        default=5,
        help_text="Rating from 1 to 5 for prior-art intelligence"
    )
    would_recommend = models.IntegerField(
        default=9,
        help_text="NPS score from 0 to 10"
    )
    tags = models.JSONField(
        default=list,
        blank=True,
        help_text="List of feature/experience tags selected by user"
    )
    feedback_text = models.TextField(
        blank=True,
        default='',
        help_text="Qualitative feedback, suggestions, or comments"
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['project', 'user']),
            models.Index(fields=['created_at']),
        ]
        permissions = [
            ('submit_workflow_feedback', 'Can submit and update Stage 7 workflow lifecycle feedback'),
            ('view_all_feedbacks', 'Can view aggregate feedback ratings across all research projects'),
        ]

    def __str__(self):
        return f"Feedback for {self.project.title[:30]} by {self.user.username} ({self.overall_rating}★)"




class StartupPlan(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    owner = models.ForeignKey(User, on_delete=models.CASCADE, related_name='startup_plans')
    project = models.ForeignKey(
        Project,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='startup_plans',
        help_text="Optional parent DiscoveryOS research project"
    )
    idea_title = models.CharField(max_length=255)
    idea_description = models.TextField(blank=True, default='')
    startup_name = models.CharField(max_length=255)
    tagline = models.CharField(max_length=255, blank=True, default='')
    target_industry = models.CharField(max_length=255, blank=True, default='')
    plan_data = models.JSONField(default=dict, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['owner']),
            models.Index(fields=['created_at']),
        ]

    def __str__(self):
        return f"{self.startup_name} ({self.idea_title[:30]})"
