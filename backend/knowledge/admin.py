from django.contrib import admin
from .models import KnowledgeItem


@admin.register(KnowledgeItem)
class KnowledgeItemAdmin(admin.ModelAdmin):
    list_display = ('title', 'item_type', 'doi_or_id', 'published_date', 'created_at')
    list_filter = ('item_type', 'published_date')
    search_fields = ('title', 'abstract', 'doi_or_id')
