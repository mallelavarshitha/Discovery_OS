from rest_framework import serializers
from .models import ResearchGap
from knowledge.models import KnowledgeItem
from knowledge.serializers import KnowledgeItemSerializer


class ResearchGapSerializer(serializers.ModelSerializer):
    confidence_display = serializers.CharField(source='get_confidence_display', read_only=True)
    gap_type_display = serializers.CharField(source='get_gap_type_display', read_only=True)
    evidence_items = serializers.SerializerMethodField()

    class Meta:
        model = ResearchGap
        fields = [
            'id',
            'project',
            'gap_title',
            'description',
            'gap_type',
            'gap_type_display',
            'confidence',
            'confidence_display',
            'impact_score',
            'evidence',
            'evidence_items',
            'suggested_direction',
            'created_at',
            'updated_at',
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']

    def get_evidence_items(self, obj) -> list[dict]:
        """
        Resolve the evidence list of KnowledgeItem IDs/objects into serialized items.
        """
        evidence_list = obj.evidence or []
        item_ids = []
        for ev in evidence_list:
            if isinstance(ev, dict) and 'item_id' in ev:
                item_ids.append(ev['item_id'])
            elif isinstance(ev, str):
                item_ids.append(ev)

        if not item_ids:
            return []

        items = KnowledgeItem.objects.filter(id__in=item_ids)
        item_map = {str(it.id): it for it in items}

        resolved = []
        for ev in evidence_list:
            doc_id = ev.get('item_id') if isinstance(ev, dict) else ev
            if doc_id in item_map:
                it = item_map[doc_id]
                resolved.append({
                    'id': str(it.id),
                    'item_type': it.item_type,
                    'title': it.title,
                    'published_date': it.published_date,
                    'authors': it.authors,
                    'source_url': it.source_url,
                    'doi_or_id': it.doi_or_id,
                    'citation_count': it.metadata.get('citationCount', 0) if isinstance(it.metadata, dict) else 0,
                    'cite_reason': ev.get('cite_reason', '') if isinstance(ev, dict) else '',
                })
        return resolved
