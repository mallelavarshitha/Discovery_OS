import os
import sys
import django

if sys.platform == "win32":
    sys.stdout.reconfigure(encoding='utf-8')

backend_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if backend_dir not in sys.path:
    sys.path.insert(0, backend_dir)
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'discoveryos.settings')
django.setup()

from django.test import Client
from django.contrib.auth.models import User
from rest_framework_simplejwt.tokens import RefreshToken

def run_health_check():
    client = Client()
    print("=" * 60)
    print("DISCOVERYOS FULL SYSTEM HEALTH CHECK")
    print("=" * 60)

    # 1. Check Users & Credentials
    test_users = ['varshitha', 'chinni', 'rajasekharan']
    tokens = {}
    for username in test_users:
        user = User.objects.filter(username=username).first()
        if not user:
            print(f"❌ User '{username}' missing from database!")
            return False
        refresh = RefreshToken.for_user(user)
        tokens[username] = str(refresh.access_token)
        print(f"✅ User '{username}' (Admin: {user.is_staff or user.is_superuser}) - Auth Token generated successfully.")

    # 2. Test Core Endpoints for Varshitha (Admin / PI)
    admin_token = tokens['varshitha']
    headers = {'HTTP_AUTHORIZATION': f'Bearer {admin_token}'}

    endpoints = [
        ("GET", "/api/health/", {}, 200),
        ("GET", "/api/accounts/me/", headers, 200),
        ("GET", "/api/projects/", headers, 200),
        ("GET", "/api/knowledge/", headers, 200),
        ("GET", "/api/knowledge/graph/", headers, 200),
        ("GET", "/api/gaps/", headers, 200),
        ("GET", "/api/hypotheses/", headers, 200),
        ("GET", "/api/experiments/", headers, 200),
        ("GET", "/api/patents/", headers, 200),
    ]

    print("\n--- Testing Backend API Endpoints ---")
    for method, path, hdrs, expected_status in endpoints:
        if method == "GET":
            response = client.get(path, **hdrs)
        else:
            response = client.post(path, **hdrs)
        
        if response.status_code == expected_status:
            print(f"✅ [{method}] {path} -> HTTP {response.status_code} OK")
        else:
            print(f"❌ [{method}] {path} -> HTTP {response.status_code} (Expected {expected_status})")
            print("Response:", response.content[:200])

    # 3. Test Chatbot Endpoint
    print("\n--- Testing Raja AI Chatbot API ---")
    chat_payload = {
        "message": "What is DiscoveryOS?",
        "persona": "general"
    }
    chat_res = client.post("/api/chat/", data=chat_payload, content_type="application/json", **headers)
    if chat_res.status_code == 200:
        chat_data = chat_res.json()
        print(f"✅ [POST] /api/chat/ -> HTTP 200 OK (Response length: {len(chat_data.get('response', ''))} chars)")
    else:
        print(f"❌ [POST] /api/chat/ -> HTTP {chat_res.status_code}: {chat_res.content}")

    # 4. Test User Switching for Non-Admin (Rajasekharan)
    print("\n--- Testing Researcher Project Filtering (Rajasekharan) ---")
    raja_token = tokens['rajasekharan']
    raja_headers = {'HTTP_AUTHORIZATION': f'Bearer {raja_token}'}
    raja_proj_res = client.get("/api/projects/", **raja_headers)
    if raja_proj_res.status_code == 200:
        projects = raja_proj_res.json()
        results = projects.get('results', projects) if isinstance(projects, dict) else projects
        print(f"✅ Rajasekharan retrieved {len(results)} assigned project(s): {[p.get('title', '')[:30] + '...' for p in results]}")
    else:
        print(f"❌ Failed to retrieve Rajasekharan projects: {raja_proj_res.status_code}")

    print("\n" + "=" * 60)
    print("BACKEND & DATABASE VERIFICATION COMPLETED")
    print("=" * 60)
    return True

if __name__ == '__main__':
    run_health_check()
