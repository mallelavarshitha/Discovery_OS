from django.contrib import admin
from .models import ResearchGroup, GroupMembership


class GroupMembershipInline(admin.TabularInline):
    model = GroupMembership
    extra = 1
    raw_id_fields = ('user', 'invited_by')


@admin.register(ResearchGroup)
class ResearchGroupAdmin(admin.ModelAdmin):
    list_display = ('name', 'institution', 'department', 'created_by', 'created_at')
    search_fields = ('name', 'institution', 'department', 'description', 'created_by__username')
    prepopulated_fields = {'slug': ('name',)}
    inlines = [GroupMembershipInline]
    ordering = ('-created_at',)


@admin.register(GroupMembership)
class GroupMembershipAdmin(admin.ModelAdmin):
    list_display = ('group', 'user', 'invited_email', 'role', 'status', 'joined_at')
    list_filter = ('role', 'status', 'group')
    search_fields = ('user__username', 'user__email', 'invited_email', 'group__name')
    raw_id_fields = ('user', 'group', 'invited_by')
