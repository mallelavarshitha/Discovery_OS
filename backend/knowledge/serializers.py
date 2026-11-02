from rest_framework import serializers
from .models import KnowledgeItem


class KnowledgeItemSerializer(serializers.ModelSerializer):
    item_type_display = serializers.CharField(source='get_item_type_display', read_only=True)
    advantages = serializers.SerializerMethodField()
    disadvantages = serializers.SerializerMethodField()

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
            'advantages',
            'disadvantages',
            'created_at',
            'updated_at',
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']

    def get_advantages(self, obj):
        if obj.item_type != 'PAPER':
            return []
        from .services import generate_paper_advantages_and_disadvantages
        pros_cons = generate_paper_advantages_and_disadvantages(obj.title, obj.abstract, obj.metadata)
        return pros_cons.get('advantages', [])

    def get_disadvantages(self, obj):
        if obj.item_type != 'PAPER':
            return []
        from .services import generate_paper_advantages_and_disadvantages
        pros_cons = generate_paper_advantages_and_disadvantages(obj.title, obj.abstract, obj.metadata)
        return pros_cons.get('disadvantages', [])

