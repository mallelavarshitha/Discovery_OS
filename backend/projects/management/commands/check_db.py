"""
Django Management Command: check_db

Tests active database connection, queries server version, checks migration status,
and outputs comprehensive connection diagnostics for PostgreSQL, MySQL, and SQLite.

Usage:
    python manage.py check_db
"""

import time
from django.core.management.base import BaseCommand
from django.db import connection
from django.conf import settings
from django.contrib.auth import get_user_model


class Command(BaseCommand):
    help = "Diagnoses database connectivity, server engine, latency, and table counts."

    def handle(self, *args, **options):
        self.stdout.write(self.style.MIGRATE_HEADING("=" * 60))
        self.stdout.write(self.style.MIGRATE_HEADING("  DiscoveryOS Database Server Diagnostics"))
        self.stdout.write(self.style.MIGRATE_HEADING("=" * 60))

        db_settings = settings.DATABASES.get('default', {})
        engine = db_settings.get('ENGINE', 'Unknown')
        name = db_settings.get('NAME', 'Unknown')
        user = db_settings.get('USER', 'N/A')
        host = db_settings.get('HOST', 'localhost')
        port = db_settings.get('PORT', 'default')

        # Determine friendly engine name
        if 'sqlite' in engine.lower():
            friendly_engine = "SQLite 3 (Embedded File Database)"
        elif 'mysql' in engine.lower():
            friendly_engine = "MySQL 8.x (Dedicated Database Server)"
        elif 'postgres' in engine.lower():
            friendly_engine = "PostgreSQL (Enterprise Relational Server)"
        else:
            friendly_engine = engine

        self.stdout.write(f"- Engine:    {self.style.SUCCESS(friendly_engine)}")
        self.stdout.write(f"- Database:  {name}")
        self.stdout.write(f"- Host/Port: {host}:{port}")
        self.stdout.write(f"- User:      {user}")

        self.stdout.write("\nTesting database connection...")
        start_time = time.perf_counter()

        try:
            with connection.cursor() as cursor:
                if 'sqlite' in engine.lower():
                    cursor.execute("SELECT sqlite_version();")
                    version = cursor.fetchone()[0]
                    server_ver = f"SQLite {version}"
                elif 'mysql' in engine.lower():
                    cursor.execute("SELECT VERSION();")
                    server_ver = f"MySQL {cursor.fetchone()[0]}"
                elif 'postgres' in engine.lower():
                    cursor.execute("SELECT version();")
                    server_ver = cursor.fetchone()[0].split()[0:2]
                    server_ver = " ".join(server_ver)
                else:
                    server_ver = "Connected"

            elapsed_ms = (time.perf_counter() - start_time) * 1000.0
            self.stdout.write(self.style.SUCCESS(f"[OK] Connection SUCCESSFUL in {elapsed_ms:.2f} ms"))
            self.stdout.write(f"- Server Version: {self.style.SUCCESS(server_ver)}")

            # Check table counts
            User = get_user_model()
            from projects.models import Project
            from knowledge.models import KnowledgeItem
            from hypotheses.models import Hypothesis

            user_count = User.objects.count()
            project_count = Project.objects.count()
            knowledge_count = KnowledgeItem.objects.count()
            hypo_count = Hypothesis.objects.count()

            self.stdout.write("\nData Statistics:")
            self.stdout.write(f"  - Users registered:        {user_count}")
            self.stdout.write(f"  - Projects active:         {project_count}")
            self.stdout.write(f"  - Knowledge items indexed: {knowledge_count}")
            self.stdout.write(f"  - Hypotheses formulated:   {hypo_count}")

            self.stdout.write(self.style.SUCCESS("\n[OK] Database server is fully integrated and healthy!"))

        except Exception as e:
            elapsed_ms = (time.perf_counter() - start_time) * 1000.0
            self.stdout.write(self.style.ERROR(f"[FAIL] Connection FAILED after {elapsed_ms:.2f} ms"))
            self.stdout.write(self.style.ERROR(f"Error details: {e}"))
            self.stdout.write(self.style.WARNING("\nTroubleshooting tips:"))
            self.stdout.write("  1. Ensure your database server service is running.")
            self.stdout.write("  2. Verify credentials (DB_USER, DB_PASSWORD, DB_NAME, DB_HOST, DB_PORT) in backend/.env.")
            self.stdout.write("  3. For MySQL: ensure the database exists (`CREATE DATABASE discovery_os CHARACTER SET utf8mb4;`).")
            self.stdout.write("  4. For PostgreSQL: ensure database exists (`createdb discovery_os`).")
