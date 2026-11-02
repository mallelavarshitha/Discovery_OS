from datetime import timedelta
from django.utils import timezone
from django.contrib.auth import authenticate
from django.contrib.auth.models import User
from rest_framework import status, permissions
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.exceptions import TokenError

from .models import UserProfile, LoginAuditLog
from .serializers import (
    SignupSerializer,
    UserSerializer,
)


def get_client_ip(request):
    """Extract client IP address handling proxies and direct connections."""
    x_forwarded_for = request.META.get('HTTP_X_FORWARDED_FOR')
    if x_forwarded_for:
        return x_forwarded_for.split(',')[0].strip()
    return request.META.get('REMOTE_ADDR')


def get_tokens_for_user(user):
    refresh = RefreshToken.for_user(user)
    return {
        'refresh': str(refresh),
        'access': str(refresh.access_token),
    }


class SignupView(APIView):
    """
    Register a new user and return JWT authentication tokens with security audit.
    """
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        serializer = SignupSerializer(data=request.data)
        ip = get_client_ip(request)
        user_agent = request.META.get('HTTP_USER_AGENT', '')

        if serializer.is_valid():
            user = serializer.save()
            # Log registration event
            LoginAuditLog.objects.create(
                user=user,
                username_attempted=user.username,
                ip_address=ip,
                user_agent=user_agent,
                status='SUCCESS',
                failure_reason='Account Registration & Session Created'
            )
            tokens = get_tokens_for_user(user)
            return Response(
                {
                    'message': 'User registered successfully with DiscoveryOS enterprise security profile.',
                    'tokens': tokens,
                    'user': UserSerializer(user).data,
                },
                status=status.HTTP_201_CREATED,
            )

        # Log failed signup attempt if username provided
        attempted_username = request.data.get('username', 'anonymous')
        LoginAuditLog.objects.create(
            user=None,
            username_attempted=attempted_username,
            ip_address=ip,
            user_agent=user_agent,
            status='FAILED',
            failure_reason='Registration Validation Failure'
        )
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class LoginView(APIView):
    """
    Authenticate user with brute-force protection, account lockout, and security audit logs.
    """
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        identifier = str(request.data.get('username_or_email', '')).strip()
        password = str(request.data.get('password', ''))
        ip = get_client_ip(request)
        user_agent = request.META.get('HTTP_USER_AGENT', '')

        if not identifier or not password:
            return Response(
                {'error': 'Username/email and password are required.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Locate user record by email or username
        target_user = None
        if '@' in identifier:
            target_user = User.objects.filter(email__iexact=identifier).first()
        else:
            target_user = User.objects.filter(username__iexact=identifier).first()

        # Check account lockout before attempting password authentication
        if target_user:
            profile, _ = UserProfile.objects.get_or_create(user=target_user)

            if profile.is_locked:
                remaining_time = profile.locked_until - timezone.now()
                remaining_minutes = max(1, int(remaining_time.total_seconds() // 60) + 1)
                
                LoginAuditLog.objects.create(
                    user=target_user,
                    username_attempted=identifier,
                    ip_address=ip,
                    user_agent=user_agent,
                    status='LOCKED',
                    failure_reason=f'Attempt while locked out. {remaining_minutes}m remaining.'
                )
                return Response(
                    {
                        'error': f'Account is temporarily locked due to repeated failed login attempts. Please try again in ~{remaining_minutes} minute(s) or contact an administrator.',
                        'is_locked': True,
                        'locked_until': profile.locked_until,
                    },
                    status=status.HTTP_403_FORBIDDEN
                )

            # Check if active
            if not target_user.is_active:
                LoginAuditLog.objects.create(
                    user=target_user,
                    username_attempted=identifier,
                    ip_address=ip,
                    user_agent=user_agent,
                    status='BLOCKED',
                    failure_reason='Account deactivated by administrator'
                )
                return Response(
                    {'error': 'This account has been deactivated. Please contact your system administrator.'},
                    status=status.HTTP_403_FORBIDDEN
                )

            # Authenticate password
            authenticated_user = authenticate(username=target_user.username, password=password)

            if authenticated_user:
                # Reset failed attempts upon successful login
                profile.failed_login_attempts = 0
                profile.locked_until = None
                profile.last_failed_login = None
                profile.save()

                LoginAuditLog.objects.create(
                    user=target_user,
                    username_attempted=identifier,
                    ip_address=ip,
                    user_agent=user_agent,
                    status='SUCCESS',
                    failure_reason='Password authentication passed'
                )

                tokens = get_tokens_for_user(target_user)
                return Response(
                    {
                        'message': 'Login successful',
                        'tokens': tokens,
                        'user': UserSerializer(target_user).data,
                    },
                    status=status.HTTP_200_OK
                )
            else:
                # Failed login attempt
                profile.failed_login_attempts += 1
                profile.last_failed_login = timezone.now()
                
                # Check if threshold reached (5 attempts)
                if profile.failed_login_attempts >= 5:
                    profile.locked_until = timezone.now() + timedelta(minutes=15)
                    profile.save()

                    LoginAuditLog.objects.create(
                        user=target_user,
                        username_attempted=identifier,
                        ip_address=ip,
                        user_agent=user_agent,
                        status='LOCKED',
                        failure_reason='Threshold of 5 failed attempts reached. Account locked for 15 minutes.'
                    )
                    return Response(
                        {
                            'error': 'Account locked for 15 minutes due to 5 consecutive failed attempts. Contact an administrator to unlock sooner.',
                            'is_locked': True,
                            'remaining_attempts': 0,
                            'failed_attempts': profile.failed_login_attempts,
                        },
                        status=status.HTTP_403_FORBIDDEN
                    )
                else:
                    profile.save()
                    remaining_attempts = 5 - profile.failed_login_attempts
                    LoginAuditLog.objects.create(
                        user=target_user,
                        username_attempted=identifier,
                        ip_address=ip,
                        user_agent=user_agent,
                        status='FAILED',
                        failure_reason=f'Incorrect password ({profile.failed_login_attempts}/5)'
                    )
                    return Response(
                        {
                            'error': f'Invalid credentials. You have {remaining_attempts} attempt{"s" if remaining_attempts != 1 else ""} remaining before your account is locked.',
                            'is_locked': False,
                            'remaining_attempts': remaining_attempts,
                            'failed_attempts': profile.failed_login_attempts,
                        },
                        status=status.HTTP_401_UNAUTHORIZED
                    )
        else:
            # User not found
            LoginAuditLog.objects.create(
                user=None,
                username_attempted=identifier,
                ip_address=ip,
                user_agent=user_agent,
                status='FAILED',
                failure_reason='User account does not exist'
            )
            return Response(
                {'error': 'Invalid credentials. Please verify your username/email and password.'},
                status=status.HTTP_401_UNAUTHORIZED
            )



class LogoutView(APIView):
    """
    Blacklist the refresh token to securely log out.
    """
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        refresh_token = request.data.get('refresh')
        if not refresh_token:
            return Response(
                {'error': 'Refresh token is required to log out.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        try:
            token = RefreshToken(refresh_token)
            token.blacklist()
            return Response(
                {'message': 'Successfully logged out.'},
                status=status.HTTP_200_OK,
            )
        except TokenError:
            # If the token is already expired or blacklisted, session is already terminated
            return Response(
                {'message': 'Session already terminated or token expired.'},
                status=status.HTTP_200_OK,
            )



class CurrentUserView(APIView):
    """
    Retrieve or update authenticated user profile and details.
    """
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        serializer = UserSerializer(request.user)
        return Response(serializer.data, status=status.HTTP_200_OK)

    def patch(self, request):
        user = request.user
        data = request.data

        first_name = data.get('first_name')
        last_name = data.get('last_name')
        email = data.get('email')
        role = data.get('role')
        organization = data.get('organization')

        if first_name is not None:
            user.first_name = str(first_name).strip()
        if last_name is not None:
            user.last_name = str(last_name).strip()
        if email is not None and str(email).strip():
            clean_email = str(email).strip()
            # Verify uniqueness if changing email
            if clean_email.lower() != user.email.lower():
                existing = User.objects.filter(email__iexact=clean_email).exclude(id=user.id).exists()
                if existing:
                    return Response({'error': 'This email address is already registered to another user.'}, status=status.HTTP_400_BAD_REQUEST)
                user.email = clean_email

        user.save()

        profile, _ = UserProfile.objects.get_or_create(user=user)
        if role is not None:
            profile.role = str(role).strip()
        if organization is not None:
            profile.organization = str(organization).strip()
        profile.save()

        serializer = UserSerializer(user)
        return Response(
            {
                'message': 'Profile updated successfully.',
                'user': serializer.data,
            },
            status=status.HTTP_200_OK
        )

    def put(self, request):
        return self.patch(request)



class SwitchAccountView(APIView):
    """
    Switch active session between registered accounts (e.g., Admin <-> User)
    with audit logging and newly issued JWT access/refresh tokens.
    """
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        target_username = request.data.get('target_username', '').strip()
        ip = get_client_ip(request)
        user_agent = request.META.get('HTTP_USER_AGENT', '')

        if not target_username:
            return Response(
                {'error': 'target_username is required.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        target_user = User.objects.filter(username__iexact=target_username).first()
        if not target_user:
            return Response(
                {'error': f'Account "{target_username}" does not exist.'},
                status=status.HTTP_404_NOT_FOUND
            )

        if not target_user.is_active:
            return Response(
                {'error': f'Account "{target_username}" is deactivated.'},
                status=status.HTTP_403_FORBIDDEN
            )

        # Reset any failed attempts
        profile, _ = UserProfile.objects.get_or_create(user=target_user)
        profile.failed_login_attempts = 0
        profile.locked_until = None
        profile.save()

        # Emit audit log
        current_name = request.user.username if (request.user and request.user.is_authenticated) else 'Anonymous'
        LoginAuditLog.objects.create(
            user=target_user,
            username_attempted=target_user.username,
            ip_address=ip,
            user_agent=user_agent,
            status='SUCCESS',
            failure_reason=f'Switched session from {current_name} to {target_user.username}'
        )

        tokens = get_tokens_for_user(target_user)
        return Response(
            {
                'message': f'Switched account to {target_user.username}',
                'tokens': tokens,
                'user': UserSerializer(target_user).data,
            },
            status=status.HTTP_200_OK
        )

