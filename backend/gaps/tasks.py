"""
Celery Task and Background Worker for Research Gap Analysis
"""

import threading
import logging
from celery import shared_task
from .services import analyze_research_gaps_for_project

logger = logging.getLogger(__name__)


@shared_task(name='gaps.tasks.analyze_gaps_task')
def analyze_gaps_task(project_id: str) -> dict:
    """
    Celery task executing research gap reasoning asynchronously.
    """
    logger.info(f"[Celery] Starting research gap analysis task for project: {project_id}")
    gaps = analyze_research_gaps_for_project(project_id)
    return {
        'status': 'COMPLETED',
        'project_id': project_id,
        'gaps_count': len(gaps),
    }


import socket

def is_celery_broker_available(host='127.0.0.1', port=6379, timeout=0.1) -> bool:
    """Fast non-blocking check for local/cloud Celery broker availability."""
    try:
        with socket.create_connection((host, port), timeout=timeout):
            return True
    except (socket.timeout, ConnectionRefusedError, OSError):
        return False


def dispatch_gap_analysis(project_id: str) -> dict:
    """
    Dispatch gap analysis task. Checks Celery/Redis connection and falls back
    to a background worker thread if Celery/Redis is not running in local dev.
    """
    if is_celery_broker_available():
        try:
            from discoveryos.celery import app
            res = analyze_gaps_task.delay(project_id)
            return {'mode': 'celery', 'task_id': str(res.id), 'status': 'dispatched'}
        except Exception as e:
            logger.info(f"[Gap Dispatcher] Celery dispatch note ({e}). Falling back to worker thread.")

    # High-speed background thread fallback
    logger.info("[Gap Dispatcher] Running gap reasoning in background worker thread.")
    thread = threading.Thread(
        target=analyze_research_gaps_for_project,
        args=(project_id,),
        daemon=True
    )
    thread.start()
    return {'mode': 'thread', 'status': 'dispatched'}

