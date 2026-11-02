import uuid
from django.db import models
from django.utils.translation import gettext_lazy as _


class Hypothesis(models.Model):
    """
    Represents a falsifiable, testable scientific hypothesis chained directly
    off a grounded ResearchGap.
    """
    class Testability(models.TextChoices):
        HIGH = 'HIGH', _('High Testability')
        MEDIUM = 'MEDIUM', _('Medium Testability')
        LOW = 'LOW', _('Low Testability')

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    project = models.ForeignKey(
        'projects.Project',
        on_delete=models.CASCADE,
        related_name='hypotheses'
    )
    gap = models.ForeignKey(
        'gaps.ResearchGap',
        on_delete=models.CASCADE,
        related_name='hypotheses'
    )
    hypothesis_text = models.TextField(
        help_text="Clear, precise, and falsifiable scientific proposition"
    )
    rationale = models.TextField(
        help_text="Detailed scientific justification linking directly to the parent research gap evidence"
    )
    testability = models.CharField(
        max_length=16,
        choices=Testability.choices,
        default=Testability.HIGH,
        help_text="Empirical feasibility of experimental validation"
    )
    confidence_score = models.FloatField(
        default=8.5,
        help_text="Estimated prior validity score (1.0 - 10.0)"
    )
    falsification_criteria = models.TextField(
        blank=True,
        help_text="Explicit empirical metric or condition under which this hypothesis is refuted"
    )
    is_selected = models.BooleanField(
        default=True,
        help_text="Flag indicating whether this hypothesis is selected for Experiment Design"
    )
    metadata = models.JSONField(
        default=dict,
        blank=True,
        help_text="Additional metadata, e.g. variables, target metrics, or execution notes"
    )
    reviewed = models.BooleanField(
        default=False,
        help_text="Quality control review status by staff/admin"
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-confidence_score', '-created_at']
        indexes = [
            models.Index(fields=['project', 'is_selected']),
            models.Index(fields=['gap', 'testability']),
        ]
        permissions = [
            ('synthesize_hypotheses', 'Can generate Bayesian falsifiable hypotheses'),
            ('select_hypothesis', 'Can select hypotheses for wet-lab experiment design'),
            ('rate_testability', 'Can score hypothesis testability and Bayesian prior'),
        ]

    def __str__(self):
        return f"[{self.testability}] {self.hypothesis_text[:80]}"
