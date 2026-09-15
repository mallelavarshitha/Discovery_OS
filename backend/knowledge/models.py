import uuid
from django.db import models


class KnowledgeItem(models.Model):
    class ItemType(models.TextChoices):
        PAPER = 'PAPER', 'Scientific Paper'
        PATENT = 'PATENT', 'Patent'
        REPORT = 'REPORT', 'Technical Report'
        DATASET = 'DATASET', 'Dataset'

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    title = models.CharField(max_length=500)
    item_type = models.CharField(max_length=20, choices=ItemType.choices, default=ItemType.PAPER)
    authors = models.JSONField(default=list, blank=True)
    abstract = models.TextField(blank=True, default='')
    doi_or_id = models.CharField(max_length=255, blank=True, default='')
    source_url = models.URLField(max_length=1000, blank=True, default='')
    published_date = models.DateField(null=True, blank=True)
    metadata = models.JSONField(default=dict, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"[{self.item_type}] {self.title}"
