from django.contrib import admin
from .models import Hypothesis
from experiments.models import ExperimentDesign
from patents.models import PatentCheck


class ExperimentDesignInline(admin.StackedInline):
    model = ExperimentDesign
    extra = 0
    fields = ('title', 'estimated_duration_weeks', 'estimated_risk', 'estimated_cost_usd', 'created_at')
    readonly_fields = ('created_at',)
    show_change_link = True


class PatentCheckInline(admin.TabularInline):
    model = PatentCheck
    extra = 0
    fields = ('patent_item', 'similarity_score', 'overlap_flag', 'explanation', 'created_at')
    readonly_fields = ('created_at',)
    show_change_link = True


@admin.register(Hypothesis)
class HypothesisAdmin(admin.ModelAdmin):
    list_display = (
        'hypothesis_text_short',
        'project',
        'gap',
        'testability',
        'confidence_score',
        'is_selected',
        'reviewed',
        'created_at',
    )
    list_filter = ('reviewed', 'testability', 'is_selected', 'created_at')
    search_fields = ('hypothesis_text', 'rationale', 'falsification_criteria', 'project__title', 'gap__gap_title')
    readonly_fields = ('id', 'created_at', 'updated_at')
    inlines = [ExperimentDesignInline, PatentCheckInline]
    actions = ['mark_as_reviewed', 'mark_as_unreviewed']

    def hypothesis_text_short(self, obj):
        return obj.hypothesis_text[:75] + '...' if len(obj.hypothesis_text) > 75 else obj.hypothesis_text
    hypothesis_text_short.short_description = 'Hypothesis'

    @admin.action(description="✅ Mark selected hypotheses as Reviewed")
    def mark_as_reviewed(self, request, queryset):
        count = queryset.update(reviewed=True)
        self.message_user(request, f"Marked {count} hypothesis(es) as reviewed.")

    @admin.action(description="⏳ Mark selected hypotheses as Unreviewed")
    def mark_as_unreviewed(self, request, queryset):
        count = queryset.update(reviewed=False)
        self.message_user(request, f"Marked {count} hypothesis(es) as unreviewed.")
