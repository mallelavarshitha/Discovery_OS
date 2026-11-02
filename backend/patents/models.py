import uuid
from django.db import models
from django.utils.translation import gettext_lazy as _


class PatentCheck(models.Model):
    """
    Represents an automated research-novelty comparison between a formulated Hypothesis
    and an indexed prior-art Patent KnowledgeItem.
    """
    class OverlapFlag(models.TextChoices):
        POTENTIAL_OVERLAP = 'POTENTIAL_OVERLAP', _('Potential Overlap')
        NOVEL_ANGLE = 'NOVEL_ANGLE', _('Novel Angle')

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    project = models.ForeignKey(
        'projects.Project',
        on_delete=models.CASCADE,
        related_name='patent_checks'
    )
    hypothesis = models.ForeignKey(
        'hypotheses.Hypothesis',
        on_delete=models.CASCADE,
        related_name='patent_checks'
    )
    patent_item = models.ForeignKey(
        'knowledge.KnowledgeItem',
        on_delete=models.CASCADE,
        related_name='patent_checks'
    )
    similarity_score = models.FloatField(
        default=0.0,
        help_text="Cosine / vector similarity score between hypothesis and patent (0.0 to 1.0)"
    )
    overlap_flag = models.CharField(
        max_length=32,
        choices=OverlapFlag.choices,
        default=OverlapFlag.NOVEL_ANGLE,
        help_text="Novelty indicator: Potential Overlap vs Novel Angle"
    )
    explanation = models.TextField(
        help_text="Concise 2-3 sentence AI reasoning explaining the technical overlap or how this hypothesis presents a novel angle"
    )
    metadata = models.JSONField(
        default=dict,
        blank=True,
        help_text="Additional metadata, e.g. IPC classifications, vector distance metrics"
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-similarity_score', '-created_at']
        indexes = [
            models.Index(fields=['project', 'overlap_flag']),
            models.Index(fields=['hypothesis', 'similarity_score']),
            models.Index(fields=['patent_item']),
        ]
        unique_together = ('hypothesis', 'patent_item')
        permissions = [
            ('run_prior_art_scan', 'Can execute automated vector prior-art patent similarity scans'),
            ('override_overlap_flag', 'Can manually adjudicate patent overlap vs novel angle flag'),
            ('export_patent_clearance', 'Can export freedom-to-operate novelty certificate'),
        ]

    def __str__(self):
        return f"[{self.overlap_flag}] Hypo: {str(self.hypothesis_id)[:8]} <-> Patent: {str(self.patent_item_id)[:8]} ({self.similarity_score:.2f})"
