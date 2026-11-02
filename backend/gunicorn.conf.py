"""
Gunicorn Configuration for DiscoveryOS Production Deployment
"""

import multiprocessing
import os

bind = f"0.0.0.0:{os.environ.get('PORT', '8000')}"
workers = int(os.environ.get('WEB_CONCURRENCY', max(2, multiprocessing.cpu_count() // 2)))
threads = int(os.environ.get('GUNICORN_THREADS', '2'))
worker_class = 'gthread'
worker_connections = 1000
timeout = int(os.environ.get('GUNICORN_TIMEOUT', '120'))
keepalive = 5

accesslog = '-'
errorlog = '-'
loglevel = os.environ.get('LOG_LEVEL', 'info')
capture_output = True

# Security & Limits
max_requests = 1000
max_requests_jitter = 50
