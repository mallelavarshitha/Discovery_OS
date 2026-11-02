from django.contrib import admin
from .models import ResearchGap
from hypotheses.models import Hypothesis


class HypothesisInline(admin.TabularInline):
    model = Hypothesis
    extra = 0
    fields = ('hypothesis_text', 'testability', 'confidence_score', 'is_selected', 'created_at')
    readonly_fields = ('created_at',)
    show_change_link = True


@admin.register(ResearchGap)
class ResearchGapAdmin(admin.ModelAdmin):
    list_display = (
        'gap_title_short',
        'project',
        'gap_type',
        'confidence',
        'impact_score',
        'reviewed',
        'created_at',
    )
    list_filter = ('reviewed', 'confidence', 'gap_type', 'created_at')
    search_fields = ('gap_title', 'description', 'suggested_direction', 'project__title')
    readonly_fields = ('id', 'created_at', 'updated_at')
    inlines = [HypothesisInline]
    actions = ['mark_as_reviewed', 'mark_as_unreviewed']

    def gap_title_short(self, obj):
        return obj.gap_title[:75] + '...' if len(obj.gap_title) > 75 else obj.gap_title
    gap_title_short.short_description = 'Research Gap'

    @admin.action(description="✅ Mark selected gaps as Reviewed")
    def mark_as_reviewed(self, request, queryset):
        count = queryset.update(reviewed=True)
        self.message_user(request, f"Marked {count} research gap(s) as reviewed.")

    @admin.action(description="⏳ Mark selected gaps as Unreviewed")
    def mark_as_unreviewed(self, request, queryset):
        count = queryset.update(reviewed=False)
        self.message_user(request, f"Marked {count} research gap(s) as unreviewed.")
