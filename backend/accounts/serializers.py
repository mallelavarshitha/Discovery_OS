import re
from django.contrib.auth import authenticate
from django.contrib.auth.models import User
from rest_framework import serializers
from rest_framework_simplejwt.tokens import RefreshToken
from .models import UserProfile, LoginAuditLog


class UserProfileSerializer(serializers.ModelSerializer):
    is_locked = serializers.BooleanField(read_only=True)

    class Meta:
        model = UserProfile
        fields = [
            'role',
            'organization',
            'failed_login_attempts',
            'locked_until',
            'is_locked',
            'last_failed_login',
            'password_last_changed',
            'created_at',
            'updated_at',
        ]


class UserSerializer(serializers.ModelSerializer):
    profile = UserProfileSerializer(read_only=True)
    project_count = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = [
            'id',
            'username',
            'email',
            'first_name',
            'last_name',
            'is_staff',
            'is_superuser',
            'is_active',
            'project_count',
            'profile',
            'date_joined',
            'last_login',
        ]

    def get_project_count(self, obj):
        return obj.projects.count()


class SignupSerializer(serializers.Serializer):
    username = serializers.CharField(max_length=150, required=True)
    email = serializers.EmailField(required=True)
    password = serializers.CharField(write_only=True, min_length=8, required=True)
    first_name = serializers.CharField(max_length=150, required=False, allow_blank=True, default='')
    last_name = serializers.CharField(max_length=150, required=False, allow_blank=True, default='')
    role = serializers.CharField(max_length=50, required=False, default='Lead Researcher')
    organization = serializers.CharField(max_length=255, required=False, allow_blank=True, default='')

    def validate_username(self, value):
        if User.objects.filter(username__iexact=value).exists():
            raise serializers.ValidationError("A user with this username already exists.")
        return value

    def validate_email(self, value):
        if User.objects.filter(email__iexact=value).exists():
            raise serializers.ValidationError("A user with this email address already exists.")
        return value

    def validate_password(self, value):
        if len(value) < 8:
            raise serializers.ValidationError("Password must be at least 8 characters long.")
        if not re.search(r'[A-Z]', value):
            raise serializers.ValidationError("Password must contain at least one uppercase letter (A-Z).")
        if not re.search(r'[a-z]', value):
            raise serializers.ValidationError("Password must contain at least one lowercase letter (a-z).")
        if not re.search(r'[0-9]', value):
            raise serializers.ValidationError("Password must contain at least one numerical digit (0-9).")
        if not re.search(r'[!@#$%^&*(),.?":{}|<>_\-+=\[\]\\/~`]', value):
            raise serializers.ValidationError("Password must contain at least one special symbol (e.g. !@#$%^&*).")
        return value

    def create(self, validated_data):
        role = validated_data.pop('role', 'Lead Researcher')
        organization = validated_data.pop('organization', '')
        password = validated_data.pop('password')

        user = User.objects.create(
            username=validated_data['username'],
            email=validated_data['email'],
            first_name=validated_data.get('first_name', ''),
            last_name=validated_data.get('last_name', ''),
        )
        user.set_password(password)
        user.save()

        # Update or create UserProfile
        UserProfile.objects.update_or_create(
            user=user,
            defaults={'role': role, 'organization': organization}
        )

        return user


class LoginAuditLogSerializer(serializers.ModelSerializer):
    class Meta:
        model = LoginAuditLog
        fields = [
            'id',
            'user',
            'username_attempted',
            'ip_address',
            'user_agent',
            'status',
            'failure_reason',
            'timestamp',
        ]

