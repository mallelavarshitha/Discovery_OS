import uuid
from django.db import models
from django.utils.translation import gettext_lazy as _


class ResearchGap(models.Model):
    """
    Represents a discovered research gap, contradiction, or unexplored scientific whitespace
    grounded in the project's collected literature and patent corpus.
    """
    class Confidence(models.TextChoices):
        HIGH = 'HIGH', _('High Confidence')
        MEDIUM = 'MEDIUM', _('Medium Confidence')
        LOW = 'LOW', _('Low Confidence')

    class GapType(models.TextChoices):
        KNOWLEDGE_VOID = 'KNOWLEDGE_VOID', _('Knowledge Void')
        METHODOLOGICAL_LIMITATION = 'METHODOLOGICAL_LIMITATION', _('Methodological Limitation')
        EMPIRICAL_CONTRADICTION = 'EMPIRICAL_CONTRADICTION', _('Empirical Contradiction')
        SCALE_DISCREPANCY = 'SCALE_DISCREPANCY', _('Scale Discrepancy')
        COMMERCIAL_PRIOR_ART = 'COMMERCIAL_PRIOR_ART', _('Commercial / Patent Void')

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    project = models.ForeignKey(
        'projects.Project',
        on_delete=models.CASCADE,
        related_name='research_gaps'
    )
    gap_title = models.CharField(max_length=512)
    description = models.TextField()
    gap_type = models.CharField(
        max_length=64,
        choices=GapType.choices,
        default=GapType.METHODOLOGICAL_LIMITATION
    )
    confidence = models.CharField(
        max_length=16,
        choices=Confidence.choices,
        default=Confidence.HIGH
    )
    impact_score = models.FloatField(
        default=8.5,
        help_text="Estimated research breakthrough impact score (1.0 - 10.0)"
    )
    evidence = models.JSONField(
        default=list,
        help_text="List of cited KnowledgeItem IDs and contextual citation rationale"
    )
    suggested_direction = models.TextField(
        blank=True,
        help_text="Recommended hypothesis or experimental direction to address this gap"
    )
    reviewed = models.BooleanField(
        default=False,
        help_text="Quality control review status by staff/admin"
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-impact_score', '-created_at']
        indexes = [
            models.Index(fields=['project', 'confidence']),
            models.Index(fields=['project', 'gap_type']),
        ]
        permissions = [
            ('run_gap_reasoning', 'Can execute AI research gap discovery & reasoning'),
            ('resolve_gap', 'Can mark research gap as addressed or verified'),
        ]

    def __str__(self):
        return f"[{self.confidence}] {self.gap_title}"
