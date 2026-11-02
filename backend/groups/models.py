import uuid
from django.db import models
from django.contrib.auth.models import User
from django.utils.text import slugify


class ResearchGroup(models.Model):
    """
    Represents a scientific lab, research team, or organizational unit collaborating
    on discovery workflows and shared knowledge repositories.
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    name = models.CharField(max_length=255)
    slug = models.SlugField(max_length=255, unique=True, blank=True)
    institution = models.CharField(max_length=255, blank=True, default='')
    department = models.CharField(max_length=255, blank=True, default='')
    description = models.TextField(blank=True, default='')
    research_domains = models.JSONField(default=list, blank=True)
    created_by = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name='created_groups'
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']
        verbose_name = 'Research Group'
        verbose_name_plural = 'Research Groups'
        permissions = [
            ('manage_members', 'Can invite, modify roles, and remove lab group members'),
            ('manage_group_settings', 'Can update group research domains and department info'),
            ('delete_group', 'Can dissolve research group and unbind shared projects'),
        ]

    def save(self, *args, **kwargs):
        if not self.slug:
            base_slug = slugify(self.name) or "group"
            candidate = base_slug
            counter = 1
            while ResearchGroup.objects.filter(slug=candidate).exclude(id=self.id).exists():
                candidate = f"{base_slug}-{counter}"
                counter += 1
            self.slug = candidate
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.name} ({self.institution or 'Independent Lab'})"


class GroupMembership(models.Model):
    """
    Membership linking individual users to research groups with role-based permissions.
    """
    class Role(models.TextChoices):
        ADMIN = 'ADMIN', 'Group Admin / PI'
        LEAD = 'LEAD', 'Lead Researcher'
        CONTRIBUTOR = 'CONTRIBUTOR', 'Contributor / Analyst'
        VIEWER = 'VIEWER', 'Viewer / Reviewer'

    class Status(models.TextChoices):
        ACTIVE = 'ACTIVE', 'Active'
        INVITED = 'INVITED', 'Invited'
        DECLINED = 'DECLINED', 'Declined'

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    group = models.ForeignKey(
        ResearchGroup,
        on_delete=models.CASCADE,
        related_name='memberships'
    )
    user = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name='group_memberships'
    )
    invited_email = models.EmailField(blank=True, default='')
    role = models.CharField(
        max_length=20,
        choices=Role.choices,
        default=Role.CONTRIBUTOR
    )
    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.ACTIVE
    )
    invited_by = models.ForeignKey(
        User,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='sent_group_invites'
    )
    joined_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['role', '-joined_at']
        unique_together = ('group', 'user')

    def __str__(self):
        uname = self.user.username if self.user else self.invited_email
        return f"{uname} -> {self.group.name} [{self.get_role_display()}]"
