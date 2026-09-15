from django.contrib import admin
from .models import Project, WorkflowStage


class WorkflowStageInline(admin.TabularInline):
    model = WorkflowStage
    extra = 1


@admin.register(Project)
class ProjectAdmin(admin.ModelAdmin):
    list_display = ('name', 'owner', 'created_at', 'updated_at')
    search_fields = ('name', 'description')
    inlines = [WorkflowStageInline]


@admin.register(WorkflowStage)
class WorkflowStageAdmin(admin.ModelAdmin):
    list_display = ('name', 'project', 'order', 'status', 'created_at')
    list_filter = ('status', 'project')
    search_fields = ('name',)
