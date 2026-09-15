from django.contrib import admin
from .models import Hypothesis


@admin.register(Hypothesis)
class HypothesisAdmin(admin.ModelAdmin):
    list_display = ('id', 'hypothesis_text_short', 'project', 'gap', 'testability', 'confidence_score', 'is_selected', 'created_at')
    list_filter = ('testability', 'is_selected', 'created_at')
    search_fields = ('hypothesis_text', 'rationale', 'project__title', 'gap__gap_title')

    def hypothesis_text_short(self, obj):
        return obj.hypothesis_text[:60] + '...' if len(obj.hypothesis_text) > 60 else obj.hypothesis_text
    hypothesis_text_short.short_description = 'Hypothesis'
