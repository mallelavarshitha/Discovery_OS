from django.contrib import admin
from .models import KnowledgeItem


@admin.register(KnowledgeItem)
class KnowledgeItemAdmin(admin.ModelAdmin):
    list_display = (
        'title_short',
        'item_type',
        'project',
        'doi_or_id',
        'published_date',
        'get_citation_count',
        'created_at',
    )
    list_filter = ('item_type', 'published_date', 'created_at')
    search_fields = ('title', 'abstract', 'doi_or_id', 'project__title')
    readonly_fields = ('id', 'created_at', 'updated_at')

    def title_short(self, obj):
        return obj.title[:70] + '...' if len(obj.title) > 70 else obj.title
    title_short.short_description = 'Title'

    def get_citation_count(self, obj):
        return obj.metadata.get('citation_count', '—') if isinstance(obj.metadata, dict) else '—'
    get_citation_count.short_description = 'Citations'
