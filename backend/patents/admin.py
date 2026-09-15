from django.contrib import admin
from .models import PatentCheck


@admin.register(PatentCheck)
class PatentCheckAdmin(admin.ModelAdmin):
    list_display = ('hypothesis', 'patent_item', 'similarity_score', 'overlap_flag', 'created_at')
    list_filter = ('overlap_flag', 'created_at')
    search_fields = ('hypothesis__hypothesis_text', 'patent_item__title', 'explanation')
    readonly_fields = ('created_at', 'updated_at')
