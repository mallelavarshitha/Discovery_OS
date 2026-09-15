"use client";

import { useEffect, useState, useCallback } from "react";
import {
  CheckCircle2,
  XCircle,
  RefreshCw,
  Server,
  Layers,
  Users,
  FolderKanban,
  BookOpen,
  Cpu,
  Database,
  ExternalLink,
} from "lucide-react";

interface HealthData {
  status: string;
  service: string;
  version: string;
  timestamp: string;
}

export default function Home() {
  const [healthData, setHealthData] = useState<HealthData | null>(null);
  const [isConnected, setIsConnected] = useState<boolean | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [latency, setLatency] = useState<number | null>(null);
  const [errorMsg, setErrorMsg] = useState<string>("");

  const apiUrl =
    process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

  const checkHealth = useCallback(async () => {
    setLoading(true);
    setErrorMsg("");
    const startTime = performance.now();

    try {
      const response = await fetch(`${apiUrl}/api/health/`, {
        cache: "no-store",
      });

      const endTime = performance.now();
      setLatency(Math.round(endTime - startTime));

      if (response.ok) {
        const data = await response.json();
        setHealthData(data);
        setIsConnected(true);
      } else {
        setIsConnected(false);
        setErrorMsg(`HTTP ${response.status} ${response.statusText}`);
      }
    } catch (err: unknown) {
      setIsConnected(false);
      const message =
        err instanceof Error ? err.message : "Failed to connect to backend server.";
      setErrorMsg(message);
    } finally {
      setLoading(false);
    }
  }, [apiUrl]);

  useEffect(() => {
    checkHealth();
  }, [checkHealth]);

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 flex flex-col items-center justify-between p-6 sm:p-12 md:p-16 selection:bg-indigo-500 selection:text-white">
      {/* Background radial glow */}
      <div className="fixed inset-0 pointer-events-none bg-[radial-gradient(ellipse_80%_60%_at_50%_-20%,rgba(99,102,241,0.15),rgba(255,255,255,0))]" />

      {/* Header / Nav */}
      <div className="w-full max-w-5xl flex items-center justify-between z-10 border-b border-slate-800/80 pb-6 mb-12">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-indigo-600/20 border border-indigo-500/30 text-indigo-400">
            <Layers className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight bg-gradient-to-r from-white via-slate-200 to-slate-400 bg-clip-text text-transparent">
              Discovery_OS
            </h1>
            <p className="text-xs text-slate-400 font-mono">Phase 0 • Full-Stack Foundation</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <a
            href={`${apiUrl}/admin/`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 text-xs text-slate-400 hover:text-slate-200 transition-colors px-3 py-1.5 rounded-lg border border-slate-800 hover:border-slate-700 bg-slate-900/50"
          >
            <span>Django Admin</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-indigo-950 text-indigo-300 border border-indigo-800/50">
            Next.js 14 + DRF
          </span>
        </div>
      </div>

      {/* Main Content */}
      <div className="w-full max-w-5xl flex-1 flex flex-col items-center justify-center z-10 space-y-10 my-4">
        {/* Hero Title */}
        <div className="text-center space-y-3 max-w-2xl">
          <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-100">
            Unified Scientific Discovery Platform
          </h2>
          <p className="text-sm sm:text-base text-slate-400 leading-relaxed">
            Discovery_OS coordinates literature discovery, project workflows, and asynchronous
            computation pipeline tasks.
          </p>
        </div>

        {/* Backend Connection Status Card */}
        <div className="w-full max-w-xl rounded-2xl border border-slate-800 bg-slate-900/80 backdrop-blur-sm p-6 sm:p-8 shadow-2xl shadow-indigo-950/20">
          <div className="flex items-start justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-slate-800 text-slate-300">
                <Server className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-semibold text-slate-200 text-sm">System Health</h3>
                <p className="text-xs text-slate-500 font-mono">{apiUrl}/api/health/</p>
              </div>
            </div>

            <button
              onClick={checkHealth}
              disabled={loading}
              className="flex items-center gap-1.5 text-xs font-medium text-slate-400 hover:text-white bg-slate-800/60 hover:bg-slate-800 px-3 py-1.5 rounded-lg transition-colors border border-slate-700/50 disabled:opacity-50"
              title="Test connection again"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
              <span>{loading ? "Checking..." : "Recheck"}</span>
            </button>
          </div>

          {/* Primary Connection Indicator */}
          <div className="p-4 rounded-xl mb-5 flex items-center justify-between border transition-all duration-300">
            {loading ? (
              <div className="flex items-center gap-3 w-full justify-center py-2 text-slate-400 text-sm">
                <RefreshCw className="w-5 h-5 animate-spin text-indigo-400" />
                <span>Checking backend connection...</span>
              </div>
            ) : isConnected ? (
              <div className="flex items-center justify-between w-full">
                <div className="flex items-center gap-3">
                  <CheckCircle2 className="w-6 h-6 text-emerald-400 flex-shrink-0" />
                  <div>
                    <span className="text-emerald-400 font-semibold text-base block">
                      Backend connected
                    </span>
                    <span className="text-xs text-slate-400">
                      {healthData?.service || "Discovery_OS Backend"} • v{healthData?.version || "1.0.0"}
                    </span>
                  </div>
                </div>
                {latency !== null && (
                  <span className="text-xs font-mono text-emerald-400/90 bg-emerald-950/60 border border-emerald-800/50 px-2 py-0.5 rounded-md">
                    {latency} ms
                  </span>
                )}
              </div>
            ) : (
              <div className="flex items-center justify-between w-full">
                <div className="flex items-center gap-3">
                  <XCircle className="w-6 h-6 text-rose-400 flex-shrink-0" />
                  <div>
                    <span className="text-rose-400 font-semibold text-base block">
                      Backend not reachable
                    </span>
                    <span className="text-xs text-slate-400">
                      {errorMsg || "Ensure Django server is running on port 8000"}
                    </span>
                  </div>
                </div>
                <span className="text-xs font-mono text-rose-400/90 bg-rose-950/60 border border-rose-800/50 px-2 py-0.5 rounded-md">
                  Offline
                </span>
              </div>
            )}
          </div>

          {/* Detailed Metadata Grid */}
          {isConnected && healthData && (
            <div className="grid grid-cols-2 gap-2 text-xs font-mono bg-slate-950/60 p-3 rounded-xl border border-slate-800/80">
              <div className="text-slate-500">Status</div>
              <div className="text-slate-300 text-right capitalize">{healthData.status}</div>
              <div className="text-slate-500">Response Timestamp</div>
              <div className="text-slate-300 text-right truncate" title={healthData.timestamp}>
                {new Date(healthData.timestamp).toLocaleTimeString()}
              </div>
            </div>
          )}
        </div>

        {/* Architecture Modules Overview */}
        <div className="w-full max-w-5xl">
          <div className="flex items-center justify-between mb-4">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Configured Subsystems & Apps
            </h4>
            <span className="text-xs text-slate-500 font-mono">DRF API Layer</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Accounts */}
            <div className="p-4 rounded-xl bg-slate-900/50 border border-slate-800/80 hover:border-slate-700 transition-colors">
              <div className="flex items-center gap-2.5 text-indigo-400 mb-2">
                <Users className="w-4 h-4" />
                <h5 className="font-semibold text-sm text-slate-200">accounts</h5>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed mb-3">
                User authentication, profiles, role management, and permissions.
              </p>
              <span className="text-[11px] font-mono text-slate-500 bg-slate-950 px-2 py-0.5 rounded border border-slate-800">
                /api/accounts/
              </span>
            </div>

            {/* Projects */}
            <div className="p-4 rounded-xl bg-slate-900/50 border border-slate-800/80 hover:border-slate-700 transition-colors">
              <div className="flex items-center gap-2.5 text-indigo-400 mb-2">
                <FolderKanban className="w-4 h-4" />
                <h5 className="font-semibold text-sm text-slate-200">projects</h5>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed mb-3">
                Research initiatives, lifecycle workflows, and stage tracking.
              </p>
              <span className="text-[11px] font-mono text-slate-500 bg-slate-950 px-2 py-0.5 rounded border border-slate-800">
                /api/projects/
              </span>
            </div>

            {/* Knowledge */}
            <div className="p-4 rounded-xl bg-slate-900/50 border border-slate-800/80 hover:border-slate-700 transition-colors">
              <div className="flex items-center gap-2.5 text-indigo-400 mb-2">
                <BookOpen className="w-4 h-4" />
                <h5 className="font-semibold text-sm text-slate-200">knowledge</h5>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed mb-3">
                Scientific literature, patents, metadata, and cross-references.
              </p>
              <span className="text-[11px] font-mono text-slate-500 bg-slate-950 px-2 py-0.5 rounded border border-slate-800">
                /api/knowledge/
              </span>
            </div>

            {/* Celery & Postgres */}
            <div className="p-4 rounded-xl bg-slate-900/50 border border-slate-800/80 hover:border-slate-700 transition-colors">
              <div className="flex items-center gap-2.5 text-indigo-400 mb-2">
                <Cpu className="w-4 h-4" />
                <h5 className="font-semibold text-sm text-slate-200">async & db</h5>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed mb-3">
                PostgreSQL persistence with Celery & Redis task queue infrastructure.
              </p>
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] font-mono text-slate-500 bg-slate-950 px-2 py-0.5 rounded border border-slate-800">
                  Celery
                </span>
                <span className="text-[11px] font-mono text-slate-500 bg-slate-950 px-2 py-0.5 rounded border border-slate-800">
                  PostgreSQL
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="w-full max-w-5xl z-10 border-t border-slate-900 pt-6 mt-8 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 gap-4">
        <p>Discovery_OS • Built with Next.js 14, Django REST Framework, PostgreSQL & Celery</p>
        <div className="flex items-center gap-4">
          <span>Frontend: http://localhost:3000</span>
          <span>Backend: http://localhost:8000</span>
        </div>
      </footer>
    </main>
  );
}
