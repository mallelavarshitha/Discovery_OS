"""
Celery & Background Tasks for Experiment Design
"""

import threading
from celery import shared_task
from .services import design_experiment_for_hypothesis


@shared_task(bind=True, name="design_experiment_task")
def design_experiment_task(self, hypothesis_id: str):
    """
    Celery background task to execute experiment design.
    """
    print(f"[Celery] Starting design_experiment_task for hypothesis {hypothesis_id}")
    result = design_experiment_for_hypothesis(hypothesis_id)
    print(f"[Celery] design_experiment_task completed.")
    return result


def dispatch_experiment_design(hypothesis_id: str) -> bool:
    """
    Dispatch experiment design asynchronously.
    Tries Celery first, falls back to background daemon thread in local development.
    """
    try:
        from celery import current_app
        res = design_experiment_task.delay(hypothesis_id)
        print(f"[Experiment Dispatcher] Dispatched to Celery task ID: {res.id}")
        return True
    except Exception as e:
        print(f"[Experiment Dispatcher] Celery unavailable ({e}), using background thread fallback.")
        thread = threading.Thread(
            target=design_experiment_for_hypothesis,
            args=(hypothesis_id,),
            daemon=True
        )
        thread.start()
        return True
