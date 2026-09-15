from django.contrib import admin
from .models import ExperimentDesign


@admin.register(ExperimentDesign)
class ExperimentDesignAdmin(admin.ModelAdmin):
    list_display = ('id', 'title', 'project', 'estimated_duration_weeks', 'estimated_risk', 'estimated_cost_usd', 'created_at')
    list_filter = ('estimated_risk', 'estimated_duration_weeks', 'created_at')
    search_fields = ('title', 'methodology', 'project__title', 'hypothesis__hypothesis_text')
