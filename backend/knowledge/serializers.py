from rest_framework import serializers
from .models import KnowledgeItem


class KnowledgeItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = KnowledgeItem
        fields = [
            'id', 'title', 'item_type', 'authors', 'abstract',
            'doi_or_id', 'source_url', 'published_date', 'metadata',
            'created_at', 'updated_at'
        ]
