"""
Discovery_OS Development Server

Starts a robust local HTTP server running the Discovery_OS WSGI application.
Handles all DRF APIs and static assets on port 8000.
"""

import os
import sys
from wsgiref.simple_server import WSGIServer, WSGIRequestHandler, make_server
from socketserver import ThreadingMixIn

backend_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if backend_dir not in sys.path:
    sys.path.insert(0, backend_dir)
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'discoveryos.settings')

import django
django.setup()

from discoveryos.wsgi import application


class ThreadedWSGIServer(ThreadingMixIn, WSGIServer):
    daemon_threads = True
    allow_reuse_address = True


def run(host='0.0.0.0', port=8000):
    print(f"=== Discovery_OS Backend Server ===")
    print(f"Server running at http://localhost:{port}/")
    print(f"Health check at http://localhost:{port}/api/health/")
    print(f"Press CTRL+C to stop.")

    httpd = make_server(host, port, application, server_class=ThreadedWSGIServer)
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        print("\nStopping Discovery_OS Backend Server...")
        httpd.server_close()


if __name__ == '__main__':
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8000
    run(port=port)
