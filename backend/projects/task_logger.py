"""
DiscoveryOS Celery & Pipeline Task Logger

Provides automatic task lifecycle logging (PENDING, RUNNING, SUCCESS, FAILURE, RETRY)
into the TaskLog model for staff telemetry and Celery task health monitoring.
"""

import time
import uuid
import logging
from django.utils import timezone
from .models import Project, TaskLog

logger = logging.getLogger('discoveryos.tasks')


def start_task_log(
    task_name: str,
    project_id: str | None = None,
    task_id: str | None = None,
    metadata: dict | None = None
) -> TaskLog:
    """
    Creates a new TaskLog entry in RUNNING state.
    """
    project_obj = None
    if project_id:
        project_obj = Project.objects.filter(id=project_id).first()

    log = TaskLog.objects.create(
        task_name=task_name,
        task_id=task_id or str(uuid.uuid4()),
        project=project_obj,
        status=TaskLog.TaskStatus.RUNNING,
        metadata=metadata or {}
    )
    logger.info(f"[TaskLog START] {task_name} (TaskID: {log.task_id}) Project: {project_id}")
    return log


def finish_task_log(
    log: TaskLog,
    status: str = TaskLog.TaskStatus.SUCCESS,
    error_message: str = '',
    extra_metadata: dict | None = None
) -> TaskLog:
    """
    Finalizes a TaskLog record with duration, completion timestamp, and result status.
    """
    now = timezone.now()
    log.finished_at = now
    log.status = status
    log.error_message = error_message

    if log.started_at:
        duration = (now - log.started_at).total_seconds()
        log.duration_seconds = round(duration, 3)

    if extra_metadata:
        log.metadata.update(extra_metadata)

    log.save()
    logger.info(f"[TaskLog FINISH] {log.task_name} status={status} duration={log.duration_seconds}s")
    return log
