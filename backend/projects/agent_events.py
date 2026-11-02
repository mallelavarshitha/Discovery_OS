"""
DiscoveryOS Agent Event Dispatcher & Stream Management

Provides real-time multi-agent activity logging, database persistence,
and Server-Sent Events (SSE) streaming generators for the frontend live terminal.
"""

import time
import json
import logging
from typing import Generator
from django.utils import timezone
from .models import Project, AgentActivityEvent

logger = logging.getLogger('discoveryos.agents')


def log_agent_event(
    project: Project | str,
    agent_name: str,
    status: str,
    message: str,
    level: str = 'INFO',
    step_number: int = 1,
    metadata: dict | None = None
) -> AgentActivityEvent | None:
    """
    Persists an agent action/reasoning step to the database and logs it.
    Can accept either a Project instance or project_id string.
    """
    try:
        if isinstance(project, str):
            project_obj = Project.objects.filter(id=project).first()
            if not project_obj:
                logger.warning(f"[AgentEvent] Project with id {project} not found.")
                return None
        else:
            project_obj = project

        event = AgentActivityEvent.objects.create(
            project=project_obj,
            agent_name=agent_name,
            status=status,
            message=message,
            level=level,
            step_number=step_number,
            metadata=metadata or {},
        )

        logger.info(f"[{agent_name} -> {status}] {message}")
        return event
    except Exception as e:
        logger.error(f"[AgentEvent] Error logging agent event: {e}")
        return None


def serialize_agent_event(event: AgentActivityEvent) -> dict:
    """Helper to convert AgentActivityEvent model instance to serializable JSON dict."""
    return {
        'id': str(event.id),
        'project_id': str(event.project_id),
        'agent_name': event.agent_name,
        'agent_display': event.get_agent_name_display(),
        'status': event.status,
        'status_display': event.get_status_display(),
        'message': event.message,
        'level': event.level,
        'step_number': event.step_number,
        'metadata': event.metadata,
        'created_at': event.created_at.isoformat(),
    }


def stream_agent_events_generator(project_id: str, timeout_seconds: int = 45) -> Generator[str, None, None]:
    """
    SSE Generator function yielding SSE formatted messages.
    First yields all historical events, then polls for new events in real time.
    """
    last_checked_time = timezone.now() - timezone.timedelta(days=7)
    start_time = time.time()

    # Initial batch of all prior events for this project
    initial_events = AgentActivityEvent.objects.filter(
        project_id=project_id
    ).order_by('created_at')

    for evt in initial_events:
        data_json = json.dumps(serialize_agent_event(evt))
        yield f"data: {data_json}\n\n"
        if evt.created_at > last_checked_time:
            last_checked_time = evt.created_at

    # Real-time streaming loop
    while time.time() - start_time < timeout_seconds:
        new_events = AgentActivityEvent.objects.filter(
            project_id=project_id,
            created_at__gt=last_checked_time
        ).order_by('created_at')

        for evt in new_events:
            data_json = json.dumps(serialize_agent_event(evt))
            yield f"data: {data_json}\n\n"
            last_checked_time = evt.created_at

        # Send heartbeat ping to keep connection alive
        yield ": ping\n\n"
        time.sleep(1.0)
