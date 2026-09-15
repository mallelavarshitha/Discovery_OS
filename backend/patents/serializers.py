from rest_framework import serializers
from .models import PatentCheck


class PatentCheckSerializer(serializers.ModelSerializer):
    overlap_flag_display = serializers.CharField(source='get_overlap_flag_display', read_only=True)
    hypothesis_text = serializers.CharField(source='hypothesis.hypothesis_text', read_only=True)
    hypothesis_testability = serializers.CharField(source='hypothesis.get_testability_display', read_only=True)
    patent_title = serializers.CharField(source='patent_item.title', read_only=True)
    patent_abstract = serializers.CharField(source='patent_item.abstract', read_only=True)
    patent_source_url = serializers.CharField(source='patent_item.source_url', read_only=True)
    patent_doi_or_id = serializers.CharField(source='patent_item.doi_or_id', read_only=True)
    patent_authors = serializers.JSONField(source='patent_item.authors', read_only=True)
    patent_published_date = serializers.CharField(source='patent_item.published_date', read_only=True)

    class Meta:
        model = PatentCheck
        fields = [
            'id',
            'project',
            'hypothesis',
            'hypothesis_text',
            'hypothesis_testability',
            'patent_item',
            'patent_title',
            'patent_abstract',
            'patent_source_url',
            'patent_doi_or_id',
            'patent_authors',
            'patent_published_date',
            'similarity_score',
            'overlap_flag',
            'overlap_flag_display',
            'explanation',
            'metadata',
            'created_at',
            'updated_at',
        ]
        read_only_fields = ['id', 'project', 'hypothesis', 'patent_item', 'created_at', 'updated_at']
