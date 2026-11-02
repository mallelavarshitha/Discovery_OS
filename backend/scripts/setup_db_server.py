"""
DiscoveryOS Database Server Setup & Migration Utility

Automates connecting DiscoveryOS to external database servers (MySQL, PostgreSQL, or Cloud DB),
creating the target database, running all Django schema migrations, and seeding research data.

Usage:
    python setup_db_server.py --engine mysql --user root --password YOUR_PASSWORD --host 127.0.0.1 --port 3306 --name discovery_os
    python setup_db_server.py --engine postgres --user postgres --password YOUR_PASSWORD --host 127.0.0.1 --port 5432 --name discovery_os
    python setup_db_server.py --url "postgres://user:pass@ep-cool-db.us-east-2.aws.neon.tech/discovery_os?sslmode=require"
    python setup_db_server.py --sqlite
"""

import argparse
import sys
import os
import subprocess
from pathlib import Path

SCRIPT_DIR = Path(__file__).resolve().parent
BASE_DIR = SCRIPT_DIR.parent if (SCRIPT_DIR.parent / "manage.py").exists() else SCRIPT_DIR
ENV_FILE = BASE_DIR / ".env"


def update_env_database(db_url: str):
    """Updates or adds DATABASE_URL in backend/.env"""
    lines = []
    found = False

    if ENV_FILE.exists():
        with open(ENV_FILE, "r", encoding="utf-8") as f:
            lines = f.readlines()

    new_lines = []
    for line in lines:
        if line.strip().startswith("DATABASE_URL="):
            new_lines.append(f"DATABASE_URL={db_url}\n")
            found = True
        else:
            new_lines.append(line)

    if not found:
        new_lines.append(f"\nDATABASE_URL={db_url}\n")

    with open(ENV_FILE, "w", encoding="utf-8") as f:
        f.writelines(new_lines)
    print(f"[OK] Updated backend/.env with DATABASE_URL: {db_url.split('@')[-1] if '@' in db_url else db_url}")


def create_mysql_database(host, port, user, password, db_name):
    """Connects to MySQL server and creates the database if it doesn't exist."""
    import pymysql
    print(f"Connecting to MySQL server at {host}:{port} as '{user}'...")
    try:
        conn = pymysql.connect(
            host=host,
            port=int(port),
            user=user,
            password=password,
            connect_timeout=5
        )
        with conn.cursor() as cur:
            cur.execute(f"CREATE DATABASE IF NOT EXISTS `{db_name}` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;")
            print(f"[OK] Database `{db_name}` is ready on MySQL server.")
        conn.close()
        return True
    except Exception as e:
        print(f"[ERROR] Failed to connect to MySQL server: {e}")
        return False


def create_postgres_database(host, port, user, password, db_name):
    """Connects to PostgreSQL server and creates the database if it doesn't exist."""
    import psycopg
    print(f"Connecting to PostgreSQL server at {host}:{port} as '{user}'...")
    try:
        # Connect to default 'postgres' database
        conn = psycopg.connect(
            f"host={host} port={port} user={user} password={password} dbname=postgres",
            autocommit=True
        )
        with conn.cursor() as cur:
            cur.execute("SELECT 1 FROM pg_database WHERE datname = %s;", (db_name,))
            if not cur.fetchone():
                cur.execute(f'CREATE DATABASE "{db_name}" ENCODING "UTF8";')
                print(f"[OK] Database `{db_name}` created on PostgreSQL server.")
            else:
                print(f"[OK] Database `{db_name}` already exists on PostgreSQL server.")
        conn.close()
        return True
    except Exception as e:
        print(f"[ERROR] Failed to connect to PostgreSQL server: {e}")
        return False


def run_migrations_and_seed(python_exe):
    """Runs makemigrations, migrate, and seed_demo_data."""
    print("\nApplying database schema migrations...")
    res = subprocess.run([python_exe, "manage.py", "migrate"], cwd=BASE_DIR)
    if res.returncode != 0:
        print("[ERROR] Migration failed. Check database credentials.")
        return False

    print("\nSeeding initial demo research data...")
    res = subprocess.run([python_exe, "manage.py", "seed_demo_data"], cwd=BASE_DIR)
    if res.returncode != 0:
        print("[WARN] Seeding command encountered an issue, but schema is intact.")

    print("\nRunning database diagnostics...")
    subprocess.run([python_exe, "manage.py", "check_db"], cwd=BASE_DIR)
    return True


def main():
    parser = argparse.ArgumentParser(description="Connect DiscoveryOS to a Database Server")
    parser.add_argument("--engine", choices=["mysql", "postgres", "sqlite"], help="Database engine type")
    parser.add_argument("--host", default="127.0.0.1", help="Database server host")
    parser.add_argument("--port", default=None, help="Database server port")
    parser.add_argument("--user", default=None, help="Database username")
    parser.add_argument("--password", default="", help="Database password")
    parser.add_argument("--name", default="discovery_os", help="Database name")
    parser.add_argument("--url", default=None, help="Complete DATABASE_URL string")
    parser.add_argument("--sqlite", action="store_true", help="Switch back to SQLite embedded database")

    args = parser.parse_args()
    python_exe = sys.executable

    if args.sqlite:
        update_env_database("sqlite:///db.sqlite3")
        run_migrations_and_seed(python_exe)
        print("\n[SUCCESS] DiscoveryOS is now connected to SQLite database!")
        return

    if args.url:
        update_env_database(args.url)
        run_migrations_and_seed(python_exe)
        print("\n[SUCCESS] DiscoveryOS is now connected to external database via URL!")
        return

    if not args.engine:
        print("Please specify an engine (--engine mysql | postgres | sqlite) or --url or --sqlite")
        parser.print_help()
        sys.exit(1)

    if args.engine == "mysql":
        port = args.port or "3306"
        user = args.user or "root"
        if not create_mysql_database(args.host, port, user, args.password, args.name):
            sys.exit(1)
        db_url = f"mysql://{user}:{args.password}@{args.host}:{port}/{args.name}"
        update_env_database(db_url)
        run_migrations_and_seed(python_exe)
        print(f"\n[SUCCESS] DiscoveryOS is now connected to MySQL Server ({args.host}:{port}/{args.name})!")

    elif args.engine == "postgres":
        port = args.port or "5432"
        user = args.user or "postgres"
        if not create_postgres_database(args.host, port, user, args.password, args.name):
            sys.exit(1)
        db_url = f"postgres://{user}:{args.password}@{args.host}:{port}/{args.name}"
        update_env_database(db_url)
        run_migrations_and_seed(python_exe)
        print(f"\n[SUCCESS] DiscoveryOS is now connected to PostgreSQL Server ({args.host}:{port}/{args.name})!")


if __name__ == "__main__":
    main()
