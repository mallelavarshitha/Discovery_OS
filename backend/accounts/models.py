from django.db import models
from django.contrib.auth.models import User
from django.utils import timezone

# User models and profile extensions for Discovery_OS
class UserProfile(models.Model):
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='profile')
    role = models.CharField(max_length=50, default='Researcher')
    organization = models.CharField(max_length=255, blank=True, default='')
    failed_login_attempts = models.IntegerField(default=0)
    locked_until = models.DateTimeField(null=True, blank=True)
    last_failed_login = models.DateTimeField(null=True, blank=True)
    password_last_changed = models.DateTimeField(default=timezone.now)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    @property
    def is_locked(self):
        from django.utils import timezone
        if self.locked_until and self.locked_until > timezone.now():
            return True
        return False

    class Meta:
        verbose_name = 'Researcher Profile'
        verbose_name_plural = 'Researcher Profiles'
        permissions = [
            ('view_audit_trail', 'Can view security audit trail and login attempt logs'),
            ('manage_security_policies', 'Can configure and audit enterprise password & lockout policies'),
        ]

    def __str__(self):
        return f"{self.user.username} ({self.role})"


class LoginAuditLog(models.Model):
    STATUS_CHOICES = (
        ('SUCCESS', 'Success'),
        ('FAILED', 'Failed Attempt'),
        ('LOCKED', 'Account Locked'),
        ('BLOCKED', 'Rate Limited / Blocked'),
    )

    user = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name='audit_logs')
    username_attempted = models.CharField(max_length=150)
    ip_address = models.GenericIPAddressField(null=True, blank=True)
    user_agent = models.TextField(blank=True, default='')
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='SUCCESS')
    failure_reason = models.CharField(max_length=255, blank=True, default='')
    timestamp = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-timestamp']

    def __str__(self):
        return f"[{self.timestamp}] {self.username_attempted} - {self.status} ({self.ip_address})"

