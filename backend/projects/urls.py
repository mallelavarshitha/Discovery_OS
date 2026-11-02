from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import (
    ProjectViewSet,
    StartupPlanViewSet,
    DatabaseBackupView,
    DatabaseBackupDownloadView,
    DatabaseBackupDeleteView,
)

app_name = 'projects'

router = DefaultRouter()
router.register(r'startup-plans', StartupPlanViewSet, basename='startup-plan')
router.register(r'', ProjectViewSet, basename='project')

urlpatterns = [
    path('backups/', DatabaseBackupView.as_view(), name='database-backups'),
    path('backups/<uuid:backup_id>/download/', DatabaseBackupDownloadView.as_view(), name='database-backup-download'),
    path('backups/<uuid:backup_id>/', DatabaseBackupDeleteView.as_view(), name='database-backup-delete'),
    path('', include(router.urls)),
]

