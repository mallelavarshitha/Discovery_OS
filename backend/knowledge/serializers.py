from rest_framework import serializers
from .models import KnowledgeItem


class KnowledgeItemSerializer(serializers.ModelSerializer):
    item_type_display = serializers.CharField(source='get_item_type_display', read_only=True)

    class Meta:
        model = KnowledgeItem
        fields = [
            'id',
            'project',
            'item_type',
            'item_type_display',
            'title',
            'abstract',
            'source_url',
            'authors',
            'published_date',
            'doi_or_id',
            'metadata',
            'created_at',
            'updated_at',
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']
