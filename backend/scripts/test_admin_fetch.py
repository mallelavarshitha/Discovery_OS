import urllib.request

try:
    req = urllib.request.Request("http://127.0.0.1:8000/admin/", headers={"User-Agent": "Mozilla/5.0"})
    with urllib.request.urlopen(req, timeout=5) as resp:
        html = resp.read().decode('utf-8')
        print(f"Django Admin Status: {resp.getcode()}")
        print("Caption style present in HTML:", "table caption a" in html)
except Exception as e:
    print(f"Error fetching admin: {e}")
