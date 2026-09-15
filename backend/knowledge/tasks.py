"""
Asynchronous tasks for Knowledge Collection
"""

import socket
import threading
from urllib.parse import urlparse
from django.conf import settings
from celery import shared_task
from .services import collect_knowledge_for_project


@shared_task(bind=True, name='knowledge.collect_knowledge_task')
def collect_knowledge_task(self, project_id: str):
    """
    Celery task that executes automated knowledge collection for a project.
    """
    print(f"[Celery Task] Starting knowledge collection for project: {project_id}")
    result = collect_knowledge_for_project(project_id)
    print(f"[Celery Task] Completed knowledge collection for project {project_id}: {result}")
    return result


def is_redis_available() -> bool:
    """Fast non-blocking probe to check if Redis broker is reachable."""
    broker_url = getattr(settings, 'CELERY_BROKER_URL', 'redis://localhost:6379/0')
    try:
        parsed = urlparse(broker_url)
        host = parsed.hostname or 'localhost'
        port = parsed.port or 6379
        with socket.create_connection((host, port), timeout=0.3):
            return True
    except Exception:
        return False


def dispatch_knowledge_collection(project_id: str):
    """
    Dispatches knowledge collection task.
    If Redis is running, queues to Celery; otherwise immediately dispatches to background thread.
    """
    if is_redis_available():
        try:
            task = collect_knowledge_task.delay(project_id)
            print(f"[Task Dispatch] Queued via Celery task ID: {task.id}")
            return {'mode': 'celery', 'task_id': task.id}
        except Exception as e:
            print(f"[Task Dispatch] Celery error ({e}). Falling back to thread.")

    print(f"[Task Dispatch] Dispatching knowledge collection in background daemon thread.")
    thread = threading.Thread(
        target=collect_knowledge_for_project,
        args=(project_id,),
        daemon=True,
        name=f"knowledge-collection-{project_id}"
    )
    thread.start()
    return {'mode': 'thread', 'status': 'RUNNING'}
