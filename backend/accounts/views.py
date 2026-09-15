from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from django.contrib.auth.models import User
from .serializers import UserSerializer


class CurrentUserView(APIView):
    """
    Returns the currently authenticated user or guest info.
    """
    def get(self, request):
        if request.user.is_authenticated:
            serializer = UserSerializer(request.user)
            return Response(serializer.data)
        return Response({"authenticated": False, "message": "Guest user"}, status=status.HTTP_200_OK)
