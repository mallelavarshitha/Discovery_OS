from django.contrib import admin
from .models import ExperimentDesign


@admin.register(ExperimentDesign)
class ExperimentDesignAdmin(admin.ModelAdmin):
    list_display = (
        'title_short',
        'project',
        'hypothesis_short',
        'estimated_duration_weeks',
        'estimated_risk',
        'estimated_cost_usd',
        'created_at',
    )
    list_filter = ('estimated_risk', 'estimated_duration_weeks', 'created_at')
    search_fields = ('title', 'methodology', 'expected_outcomes', 'project__title', 'hypothesis__hypothesis_text')
    readonly_fields = ('id', 'created_at', 'updated_at')

    def title_short(self, obj):
        return obj.title[:65] + '...' if len(obj.title) > 65 else obj.title
    title_short.short_description = 'Experiment Protocol'

    def hypothesis_short(self, obj):
        if obj.hypothesis:
            return obj.hypothesis.hypothesis_text[:50] + '...'
        return '—'
    hypothesis_short.short_description = 'Target Hypothesis'
