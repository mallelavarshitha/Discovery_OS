from projects.models import ExternalApiHealthLog

def log_api_call(service_name: str, endpoint: str, status: str = 'OK', status_code: int = 200, latency_ms: float = 0.0, error_message: str = ''):
    try:
        ExternalApiHealthLog.objects.create(
            service_name=service_name,
            endpoint=endpoint[:255],
            status=status,
            status_code=status_code,
            latency_ms=round(latency_ms, 2),
            error_message=str(error_message)[:500],
        )
    except Exception as e:
        print(f"[API Health Logger] Error: {e}")
