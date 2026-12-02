from rest_framework import permissions

class IsOwnerOrAdmin(permissions.BasePermission):
    """
    Strict object-level permission:
    - Administrators (is_staff or is_superuser) can view, edit, and manage all objects.
    - End users (regular users) can strictly only access objects they own.
    """
    def has_object_permission(self, request, view, obj):
        user = request.user
        if not user or not user.is_authenticated:
            return False

        # Administrators / Staff have global visibility
        if user.is_staff or user.is_superuser:
            return True

        # If object is a Project
        if hasattr(obj, 'owner'):
            return obj.owner == user

        # If object is directly linked to a Project (e.g. ResearchGap, KnowledgeItem, PatentCheck)
        if hasattr(obj, 'project') and obj.project:
            return obj.project.owner == user

        # If object is linked via hypothesis (e.g. ExperimentDesign)
        if hasattr(obj, 'hypothesis') and obj.hypothesis and hasattr(obj.hypothesis, 'project') and obj.hypothesis.project:
            return obj.hypothesis.project.owner == user

        return False


class IsAdminOrStaff(permissions.BasePermission):
    """Restricts access strictly to authenticated staff or superuser accounts."""
    def has_permission(self, request, view):
        return bool(
            request.user
            and request.user.is_authenticated
            and (request.user.is_staff or request.user.is_superuser)
        )
