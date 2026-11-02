"""
Celery & Background Tasks for Hypothesis Generation
"""

import threading
from celery import shared_task
from .services import generate_hypotheses_for_project


@shared_task(bind=True, name="generate_hypotheses_task")
def generate_hypotheses_task(self, project_id: str, gap_ids: list = None):
    """
    Celery background task to execute hypothesis generation.
    """
    print(f"[Celery] Starting generate_hypotheses_task for project {project_id}")
    result = generate_hypotheses_for_project(project_id, gap_ids)
    print(f"[Celery] generate_hypotheses_task completed: {len(result)} hypotheses generated.")
    return result


import socket

def is_celery_broker_available(host='127.0.0.1', port=6379, timeout=0.1) -> bool:
    """Fast non-blocking check for local/cloud Celery broker availability."""
    try:
        with socket.create_connection((host, port), timeout=timeout):
            return True
    except (socket.timeout, ConnectionRefusedError, OSError):
        return False


def dispatch_hypothesis_generation(project_id: str, gap_ids: list = None) -> bool:
    """
    Dispatch hypothesis generation asynchronously.
    Tries Celery first, falls back to background daemon thread in local development.
    """
    if is_celery_broker_available():
        try:
            from celery import current_app
            res = generate_hypotheses_task.delay(project_id, gap_ids)
            print(f"[Hypothesis Dispatcher] Dispatched to Celery task ID: {res.id}")
            return True
        except Exception as e:
            print(f"[Hypothesis Dispatcher] Celery dispatch note ({e}), using background thread fallback.")

    # High-speed background thread fallback
    thread = threading.Thread(
        target=generate_hypotheses_for_project,
        args=(project_id, gap_ids),
        daemon=True
    )
    thread.start()
    return True

