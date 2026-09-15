from rest_framework import viewsets, permissions
from .models import KnowledgeItem
from .serializers import KnowledgeItemSerializer


class KnowledgeItemViewSet(viewsets.ModelViewSet):
    """
    API endpoint for managing literature and patent knowledge items.
    """
    queryset = KnowledgeItem.objects.all().order_by('-created_at')
    serializer_class = KnowledgeItemSerializer
    permission_classes = [permissions.AllowAny]
