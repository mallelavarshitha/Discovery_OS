import uuid
from django.db import models
from django.utils.translation import gettext_lazy as _


class ExperimentDesign(models.Model):
    """
    Represents an actionable scientific experiment protocol, quantitative evaluation
    metrics, and resource/timeline estimates designed to validate or refute a Hypothesis.
    """
    class RiskLevel(models.TextChoices):
        LOW = 'LOW', _('Low Risk')
        MEDIUM = 'MEDIUM', _('Medium Risk')
        HIGH = 'HIGH', _('High Risk')

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    project = models.ForeignKey(
        'projects.Project',
        on_delete=models.CASCADE,
        related_name='experiment_designs'
    )
    hypothesis = models.OneToOneField(
        'hypotheses.Hypothesis',
        on_delete=models.CASCADE,
        related_name='experiment_design'
    )
    title = models.CharField(
        max_length=512,
        help_text="Clear, descriptive scientific protocol title"
    )
    methodology = models.TextField(
        help_text="Detailed step-by-step scientific execution methodology"
    )
    protocol_steps = models.JSONField(
        default=list,
        help_text="Structured phases with title, description, duration_weeks, and deliverables"
    )
    evaluation_metrics = models.JSONField(
        default=list,
        help_text="List of quantitative metrics with name, target, baseline, unit, and validation description"
    )
    expected_outcomes = models.TextField(
        help_text="Explicit success vs refutation criteria and scientific deliverables"
    )
    estimated_duration_weeks = models.IntegerField(
        default=6,
        help_text="Estimated time to execute protocol in weeks"
    )
    estimated_risk = models.CharField(
        max_length=16,
        choices=RiskLevel.choices,
        default=RiskLevel.MEDIUM,
        help_text="Technical and execution risk profile"
    )
    estimated_cost_usd = models.FloatField(
        default=450.0,
        help_text="Estimated hardware, cloud compute, or reagent budget in USD"
    )
    required_resources = models.JSONField(
        default=list,
        help_text="List of required apparatus, datasets, sensor hardware, cloud compute, and libraries"
    )
    metadata = models.JSONField(
        default=dict,
        blank=True,
        help_text="Additional metadata, e.g. baseline algorithms, loss functions, or reproducibility seeds"
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['project', 'estimated_risk']),
            models.Index(fields=['hypothesis']),
        ]
        permissions = [
            ('synthesize_protocols', 'Can synthesize automated assay protocols and parameter sweeps'),
            ('approve_protocol', 'Can sign off and validate laboratory experiment protocol'),
            ('export_protocol_data', 'Can export experiment protocols to wet-lab equipment'),
        ]

    def __str__(self):
        return f"[{self.estimated_risk}] {self.title[:80]}"
