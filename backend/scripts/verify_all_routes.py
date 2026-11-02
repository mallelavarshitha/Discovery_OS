import urllib.request

routes = [
    "/",
    "/dashboard",
    "/dashboard/gaps",
    "/dashboard/knowledge",
    "/dashboard/hypotheses",
    "/dashboard/experiments",
    "/dashboard/patents",
    "/dashboard/ideas",
    "/dashboard/settings",
    "/dashboard/admin",
    "/login",
    "/signup"
]

all_ok = True
for r in routes:
    try:
        url = f"http://localhost:3000{r}"
        req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
        with urllib.request.urlopen(req, timeout=5) as resp:
            status = resp.getcode()
            print(f"[{status}] {r}")
    except Exception as e:
        print(f"[ERR] {r}: {e}")
        all_ok = False

if all_ok:
    print("\nALL ROUTES RESPONDED WITH HTTP 200 OK!")
