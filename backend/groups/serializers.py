from rest_framework import serializers
from django.contrib.auth.models import User
from .models import ResearchGroup, GroupMembership


class UserSimpleSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ['id', 'username', 'email', 'first_name', 'last_name']


class GroupMembershipSerializer(serializers.ModelSerializer):
    user_details = UserSimpleSerializer(source='user', read_only=True)
    role_display = serializers.CharField(source='get_role_display', read_only=True)
    status_display = serializers.CharField(source='get_status_display', read_only=True)
    invited_by_username = serializers.CharField(source='invited_by.username', read_only=True, default='')

    class Meta:
        model = GroupMembership
        fields = [
            'id',
            'user',
            'user_details',
            'invited_email',
            'role',
            'role_display',
            'status',
            'status_display',
            'invited_by_username',
            'joined_at',
            'updated_at',
        ]
        read_only_fields = ['id', 'joined_at', 'updated_at']


class ResearchGroupSerializer(serializers.ModelSerializer):
    created_by_details = UserSimpleSerializer(source='created_by', read_only=True)
    memberships = GroupMembershipSerializer(many=True, read_only=True)
    member_count = serializers.SerializerMethodField()
    project_count = serializers.SerializerMethodField()
    current_user_role = serializers.SerializerMethodField()

    class Meta:
        model = ResearchGroup
        fields = [
            'id',
            'name',
            'slug',
            'institution',
            'department',
            'description',
            'research_domains',
            'created_by',
            'created_by_details',
            'member_count',
            'project_count',
            'current_user_role',
            'memberships',
            'created_at',
            'updated_at',
        ]
        read_only_fields = ['id', 'slug', 'created_by', 'created_at', 'updated_at']

    def get_member_count(self, obj):
        return obj.memberships.filter(status=GroupMembership.Status.ACTIVE).count()

    def get_project_count(self, obj):
        # Linked projects
        if hasattr(obj, 'projects'):
            return obj.projects.filter(archived=False).count()
        return 0

    def get_current_user_role(self, obj):
        request = self.context.get('request')
        if not request or not request.user.is_authenticated:
            return None
        if obj.created_by == request.user:
            return 'ADMIN'
        membership = obj.memberships.filter(user=request.user, status=GroupMembership.Status.ACTIVE).first()
        return membership.role if membership else None


class InviteMemberSerializer(serializers.Serializer):
    identifier = serializers.CharField(
        required=True,
        help_text="Username or email of the researcher to invite."
    )
    role = serializers.ChoiceField(
        choices=GroupMembership.Role.choices,
        default=GroupMembership.Role.CONTRIBUTOR
    )
