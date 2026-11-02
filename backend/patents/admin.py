from django.contrib import admin
from .models import PatentCheck


@admin.register(PatentCheck)
class PatentCheckAdmin(admin.ModelAdmin):
    list_display = (
        'hypothesis_short',
        'patent_item',
        'similarity_score',
        'overlap_flag',
        'created_at',
    )
    list_filter = ('overlap_flag', 'created_at')
    search_fields = ('hypothesis__hypothesis_text', 'patent_item__title', 'explanation')
    readonly_fields = ('id', 'created_at', 'updated_at')

    def hypothesis_short(self, obj):
        if obj.hypothesis:
            return obj.hypothesis.hypothesis_text[:60] + '...'
        return '—'
    hypothesis_short.short_description = 'Hypothesis'
