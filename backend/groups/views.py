from rest_framework import viewsets, status, permissions
from rest_framework.decorators import action
from rest_framework.response import Response
from django.contrib.auth.models import User
from django.db.models import Q
from .models import ResearchGroup, GroupMembership
from .serializers import (
    ResearchGroupSerializer,
    GroupMembershipSerializer,
    InviteMemberSerializer,
)


class IsGroupMemberOrAdmin(permissions.BasePermission):
    """
    Custom permission ensuring only active group members can view,
    and only group Admins or Lead Researchers can mutate group settings.
    """
    def has_object_permission(self, request, view, obj):
        if not request.user.is_authenticated:
            return False
        if request.user.is_superuser or obj.created_by == request.user:
            return True

        membership = obj.memberships.filter(
            user=request.user,
            status=GroupMembership.Status.ACTIVE
        ).first()

        if not membership:
            return False

        if request.method in permissions.SAFE_METHODS:
            return True

        return membership.role in [GroupMembership.Role.ADMIN, GroupMembership.Role.LEAD]


class ResearchGroupViewSet(viewsets.ModelViewSet):
    """
    CRUD ViewSet for managing collaborative scientific research groups and lab teams.
    """
    serializer_class = ResearchGroupSerializer
    permission_classes = [permissions.IsAuthenticated, IsGroupMemberOrAdmin]
    lookup_field = 'id'

    def get_queryset(self):
        user = self.request.user
        if not user.is_authenticated:
            return ResearchGroup.objects.none()

        if user.is_superuser:
            return ResearchGroup.objects.all().prefetch_related('memberships', 'memberships__user')

        return ResearchGroup.objects.filter(
            Q(created_by=user) |
            Q(memberships__user=user, memberships__status=GroupMembership.Status.ACTIVE)
        ).distinct().prefetch_related('memberships', 'memberships__user')

    def perform_create(self, serializer):
        group = serializer.save(created_by=self.request.user)
        # Automatically add the creator as the founding Group Admin / PI
        GroupMembership.objects.create(
            group=group,
            user=self.request.user,
            role=GroupMembership.Role.ADMIN,
            status=GroupMembership.Status.ACTIVE,
            invited_by=self.request.user
        )

    @action(detail=True, methods=['post'], url_path='invite')
    def invite_member(self, request, id=None):
        """
        Invite a researcher to this group by username or email.
        """
        group = self.get_object()

        # Verify requester is Admin or Lead
        is_admin_or_creator = (
            request.user == group.created_by or
            request.user.is_superuser or
            group.memberships.filter(
                user=request.user,
                role__in=[GroupMembership.Role.ADMIN, GroupMembership.Role.LEAD],
                status=GroupMembership.Status.ACTIVE
            ).exists()
        )
        if not is_admin_or_creator:
            return Response(
                {'error': 'Only Group Admins and Lead Researchers can invite new members.'},
                status=status.HTTP_403_FORBIDDEN
            )

        serializer = InviteMemberSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        identifier = serializer.validated_data['identifier'].strip()
        role = serializer.validated_data.get('role', GroupMembership.Role.CONTRIBUTOR)

        # Search by username or email
        target_user = User.objects.filter(
            Q(username__iexact=identifier) | Q(email__iexact=identifier)
        ).first()

        if target_user:
            membership, created = GroupMembership.objects.get_or_create(
                group=group,
                user=target_user,
                defaults={
                    'role': role,
                    'status': GroupMembership.Status.ACTIVE,
                    'invited_by': request.user,
                }
            )
            if not created:
                membership.role = role
                membership.status = GroupMembership.Status.ACTIVE
                membership.save(update_fields=['role', 'status', 'updated_at'])

            return Response({
                'message': f"Researcher '{target_user.username}' successfully added as {membership.get_role_display()}.",
                'membership': GroupMembershipSerializer(membership).data
            }, status=status.HTTP_200_OK if not created else status.HTTP_201_CREATED)
        else:
            # If user is not yet registered, create pending invited membership by email
            if '@' in identifier:
                membership, created = GroupMembership.objects.get_or_create(
                    group=group,
                    invited_email=identifier.lower(),
                    defaults={
                        'role': role,
                        'status': GroupMembership.Status.INVITED,
                        'invited_by': request.user,
                    }
                )
                return Response({
                    'message': f"Invitation dispatched to '{identifier}'. Membership will activate upon signup.",
                    'membership': GroupMembershipSerializer(membership).data
                }, status=status.HTTP_201_CREATED)
            else:
                return Response(
                    {'error': f"No user found with username or email '{identifier}'."},
                    status=status.HTTP_404_NOT_FOUND
                )

    @action(detail=True, methods=['post'], url_path='remove-member')
    def remove_member(self, request, id=None):
        """
        Remove a member from the group. (Group Admin only)
        """
        group = self.get_object()

        is_admin = (
            request.user == group.created_by or
            request.user.is_superuser or
            group.memberships.filter(
                user=request.user,
                role=GroupMembership.Role.ADMIN,
                status=GroupMembership.Status.ACTIVE
            ).exists()
        )
        if not is_admin:
            return Response(
                {'error': 'Only Group Admins can remove members.'},
                status=status.HTTP_403_FORBIDDEN
            )

        membership_id = request.data.get('membership_id')
        user_id = request.data.get('user_id')

        query = Q(group=group)
        if membership_id:
            query &= Q(id=membership_id)
        elif user_id:
            query &= Q(user_id=user_id)
        else:
            return Response(
                {'error': 'membership_id or user_id is required.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        membership = GroupMembership.objects.filter(query).first()
        if not membership:
            return Response({'error': 'Membership record not found.'}, status=status.HTTP_404_NOT_FOUND)

        if membership.user == group.created_by:
            return Response(
                {'error': 'Cannot remove the primary Group Creator / PI.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        membership.delete()
        return Response({'message': 'Member successfully removed from group.'}, status=status.HTTP_200_OK)

    @action(detail=True, methods=['post'], url_path='update-role')
    def update_role(self, request, id=None):
        """
        Change a member's role (Admin, Lead, Contributor, Viewer).
        """
        group = self.get_object()

        is_admin = (
            request.user == group.created_by or
            request.user.is_superuser or
            group.memberships.filter(
                user=request.user,
                role=GroupMembership.Role.ADMIN,
                status=GroupMembership.Status.ACTIVE
            ).exists()
        )
        if not is_admin:
            return Response(
                {'error': 'Only Group Admins can modify member roles.'},
                status=status.HTTP_403_FORBIDDEN
            )

        membership_id = request.data.get('membership_id')
        new_role = request.data.get('role')

        if not new_role or new_role not in GroupMembership.Role.values:
            return Response(
                {'error': f"Invalid role. Must be one of: {', '.join(GroupMembership.Role.values)}"},
                status=status.HTTP_400_BAD_REQUEST
            )

        membership = GroupMembership.objects.filter(id=membership_id, group=group).first()
        if not membership:
            return Response({'error': 'Membership record not found.'}, status=status.HTTP_404_NOT_FOUND)

        membership.role = new_role
        membership.save(update_fields=['role', 'updated_at'])

        return Response({
            'message': f"Role updated to {membership.get_role_display()}.",
            'membership': GroupMembershipSerializer(membership).data
        }, status=status.HTTP_200_OK)

    @action(detail=True, methods=['get'], url_path='projects')
    def group_projects(self, request, id=None):
        """
        Retrieve all research projects associated with this group.
        """
        group = self.get_object()
        from projects.models import Project
        from projects.serializers import ProjectSerializer

        projects = Project.objects.filter(group=group, archived=False).order_by('-updated_at')
        serializer = ProjectSerializer(projects, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)
