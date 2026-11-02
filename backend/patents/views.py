from rest_framework import viewsets, permissions, status
from rest_framework.views import APIView
from rest_framework.response import Response
from .models import PatentCheck
from .serializers import PatentCheckSerializer
from .services import verify_idea_patentability


class PatentCheckViewSet(viewsets.ReadOnlyModelViewSet):
    """
    Read-only viewset listing automated patent intelligence checks for the authenticated user's projects.
    """
    serializer_class = PatentCheckSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        if user.is_staff or user.is_superuser:
            return PatentCheck.objects.all().select_related('hypothesis', 'patent_item', 'project')
        return PatentCheck.objects.filter(project__owner=user).select_related(
            'hypothesis', 'patent_item', 'project'
        )


class IdeaPatentabilityVerifyView(APIView):
    """
    Live API endpoint to evaluate whether an idea or invention is already patented.
    Accepts idea_title and idea_description, federates queries across USPTO, Google Patents,
    and WIPO PCT feeds, and returns the Freedom-To-Operate verdict and prior-art citations.
    """
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        title = request.data.get('idea_title', '').strip()
        description = request.data.get('idea_description', '').strip()
        keywords = request.data.get('keywords', [])

        if not title:
            return Response(
                {"error": "idea_title is required for patentability verification."},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            result = verify_idea_patentability(title, description, keywords=keywords)
            return Response(result, status=status.HTTP_200_OK)
        except Exception as e:
            return Response(
                {"error": f"Patent verification engine error: {str(e)}"},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )
