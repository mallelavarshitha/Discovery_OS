from django.contrib import admin
from .models import Project


@admin.register(Project)
class ProjectAdmin(admin.ModelAdmin):
    list_display = ('title', 'workflow_stage', 'owner', 'created_at', 'updated_at')
    list_filter = ('workflow_stage', 'created_at')
    search_fields = ('title', 'description', 'owner__username')
