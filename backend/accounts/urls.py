from django.urls import path
from rest_framework_simplejwt.views import TokenRefreshView
from .views import SignupView, LoginView, LogoutView, CurrentUserView, SwitchAccountView
from .admin_views import (
    AdminStatsView,
    AdminTaskHealthView,
    AdminApiHealthView,
    AdminFlaggedOutputView,
    AdminUserManagementView,
    AdminUserDetailView,
    AdminAuditLogsView,
    AdminProjectsOverviewView,
    AdminMaintenanceView,
    AdminFeedbackListView,
)

app_name = 'accounts'

urlpatterns = [
    path('signup/', SignupView.as_view(), name='signup'),
    path('login/', LoginView.as_view(), name='login'),
    path('logout/', LogoutView.as_view(), name='logout'),
    path('switch/', SwitchAccountView.as_view(), name='switch-account'),
    path('token/refresh/', TokenRefreshView.as_view(), name='token-refresh'),
    path('me/', CurrentUserView.as_view(), name='current-user'),

    # Admin Governance & Telemetry Endpoints
    path('admin/stats/', AdminStatsView.as_view(), name='admin-stats'),
    path('admin/task-health/', AdminTaskHealthView.as_view(), name='admin-task-health'),
    path('admin/api-health/', AdminApiHealthView.as_view(), name='admin-api-health'),
    path('admin/flagged-output/', AdminFlaggedOutputView.as_view(), name='admin-flagged-output'),
    path('admin/users/', AdminUserManagementView.as_view(), name='admin-users'),
    path('admin/users/<int:pk>/', AdminUserDetailView.as_view(), name='admin-user-detail'),
    path('admin/audit-logs/', AdminAuditLogsView.as_view(), name='admin-audit-logs'),
    path('admin/projects/', AdminProjectsOverviewView.as_view(), name='admin-projects'),
    path('admin/feedbacks/', AdminFeedbackListView.as_view(), name='admin-feedbacks'),
    path('admin/maintenance/', AdminMaintenanceView.as_view(), name='admin-maintenance'),
]


