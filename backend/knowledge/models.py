import uuid
from django.db import models


class KnowledgeItem(models.Model):
    class ItemType(models.TextChoices):
        PAPER = 'PAPER', 'Scientific Paper'
        PATENT = 'PATENT', 'Patent'

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    project = models.ForeignKey(
        'projects.Project',
        on_delete=models.CASCADE,
        related_name='knowledge_items'
    )
    item_type = models.CharField(
        max_length=20,
        choices=ItemType.choices,
        default=ItemType.PAPER
    )
    title = models.CharField(max_length=500)
    abstract = models.TextField(blank=True, default='')
    source_url = models.URLField(max_length=1000, blank=True, default='')
    authors = models.JSONField(default=list, blank=True)
    published_date = models.CharField(max_length=100, blank=True, default='')
    doi_or_id = models.CharField(max_length=255, blank=True, default='')
    metadata = models.JSONField(default=dict, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']
        permissions = [
            ('trigger_harvesting', 'Can trigger multi-database automated literature harvesting'),
            ('manage_vector_embeddings', 'Can re-index and manage ChromaDB vector embeddings'),
            ('export_knowledge_graph', 'Can export interactive scientific knowledge graph'),
        ]

    def __str__(self):
        return f"[{self.item_type}] {self.title}"
