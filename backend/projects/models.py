import uuid
from django.db import models
from django.contrib.auth.models import User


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
    workflow_stage = models.CharField(
        max_length=50,
        choices=WorkflowStage.choices,
        default=WorkflowStage.IDEA_GENERATION,
    )
    metadata = models.JSONField(default=dict, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.title} ({self.get_workflow_stage_display()})"
