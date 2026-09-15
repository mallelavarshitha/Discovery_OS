"use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import {
  Layers,
  ArrowRight,
  Sparkles,
  ShieldCheck,
  Zap,
  BookOpen,
  FlaskConical,
  GitPullRequestDraft,
  FileText,
  Activity,
  Server,
  RefreshCw,
  CheckCircle2,
  XCircle,
  Cpu,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { useAuth } from "@/contexts/AuthContext";
import { API_BASE_URL } from "@/lib/api";

export default function LandingPage() {
  const { isAuthenticated, user } = useAuth();
  const [backendHealth, setBackendHealth] = useState<{
    status: string;
    service: string;
    version: string;
    timestamp: string;
  } | null>(null);
  const [healthStatus, setHealthStatus] = useState<"checking" | "connected" | "error">("checking");
  const [latency, setLatency] = useState<number | null>(null);

  const checkHealth = useCallback(async () => {
    setHealthStatus("checking");
    const startTime = performance.now();
    try {
      const res = await fetch(`${API_BASE_URL}/api/health/`, { cache: "no-store" });
      const endTime = performance.now();
      setLatency(Math.round(endTime - startTime));
      if (res.ok) {
        const data = await res.json();
        setBackendHealth(data);
        setHealthStatus("connected");
      } else {
        setHealthStatus("error");
      }
    } catch {
      setHealthStatus("error");
    }
  }, []);

  useEffect(() => {
    checkHealth();
  }, [checkHealth]);

  return (
    <div className="min-h-screen bg-navy-950 text-slate-100 flex flex-col relative overflow-hidden selection:bg-electric-600 selection:text-white">
      {/* Background Decorative Tech Elements */}
      <div className="fixed inset-0 pointer-events-none bg-[radial-gradient(ellipse_80%_60%_at_50%_-15%,rgba(37,99,235,0.2),rgba(10,14,26,0))]" />
      <div className="fixed inset-0 pointer-events-none bg-grid-pattern opacity-40" />

      {/* Navigation Header */}
      <header className="w-full max-w-7xl mx-auto px-6 py-6 flex items-center justify-between z-20">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-electric-600/20 text-electric-400 border border-electric-500/30 shadow-glow-sm">
            <Layers className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xl font-black tracking-tight text-white">
              Discovery<span className="text-electric-400">OS</span>
            </span>
            <span className="hidden sm:inline-block ml-2.5 text-[11px] font-mono text-slate-400 bg-navy-900 border border-slate-800 px-2 py-0.5 rounded">
              v1.0.0
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {isAuthenticated ? (
            <Link href="/dashboard">
              <Button variant="glow" size="sm" rightIcon={<ArrowRight className="w-4 h-4" />}>
                Go to Dashboard
              </Button>
            </Link>
          ) : (
            <>
              <Link href="/login">
                <Button variant="ghost" size="sm">
                  Sign In
                </Button>
              </Link>
              <Link href="/signup">
                <Button variant="glow" size="sm" rightIcon={<ArrowRight className="w-4 h-4" />}>
                  Get Started
                </Button>
              </Link>
            </>
          )}
        </div>
      </header>

      {/* Hero Section */}
      <section className="w-full max-w-5xl mx-auto px-6 pt-16 pb-12 flex flex-col items-center text-center z-10 space-y-8">
        <Badge variant="primary" size="md" dot className="animate-fade-in">
          Autonomous Research & Innovation Platform
        </Badge>

        <h1 className="text-4xl sm:text-6xl md:text-7xl font-extrabold tracking-tight text-white max-w-4xl leading-[1.1]">
          DiscoveryOS — <br className="hidden sm:inline" />
          <span className="bg-gradient-to-r from-electric-400 via-electric-300 to-white bg-clip-text text-transparent">
            AI-powered Innovation
          </span>{" "}
          Operating System
        </h1>

        <p className="text-base sm:text-xl text-slate-300 max-w-2xl font-normal leading-relaxed">
          Unify literature discovery, patent whitespace analysis, automated hypothesis generation,
          and experimental workflow orchestration into one coordinated intelligence engine.
        </p>

        {/* Call to Actions */}
        <div className="flex flex-col sm:flex-row items-center gap-4 pt-4">
          <Link href={isAuthenticated ? "/dashboard" : "/signup"}>
            <Button
              variant="glow"
              size="lg"
              className="text-base px-8 py-3.5"
              rightIcon={<ArrowRight className="w-5 h-5" />}
            >
              {isAuthenticated ? "Open Workspace" : "Get Started Free"}
            </Button>
          </Link>
          <Link href="/login">
            <Button
              variant="secondary"
              size="lg"
              className="text-base px-7 py-3.5"
            >
              Explore Live Demo
            </Button>
          </Link>
        </div>

        {/* Backend Connection Status Pill */}
        <div className="pt-6 flex items-center justify-center">
          <div className="inline-flex items-center gap-2.5 px-4 py-2 rounded-full bg-navy-900/90 border border-slate-800 text-xs font-mono shadow-xl backdrop-blur-md">
            <Server className="w-4 h-4 text-electric-400" />
            <span className="text-slate-400">System State:</span>
            {healthStatus === "checking" ? (
              <span className="text-slate-400 flex items-center gap-1.5">
                <RefreshCw className="w-3.5 h-3.5 animate-spin text-electric-400" /> Connecting...
              </span>
            ) : healthStatus === "connected" ? (
              <span className="text-emerald-400 flex items-center gap-1.5 font-semibold">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> Backend Connected ({latency}ms)
              </span>
            ) : (
              <span className="text-rose-400 flex items-center gap-1.5 font-semibold">
                <XCircle className="w-3.5 h-3.5 text-rose-400" /> Backend Offline
              </span>
            )}
          </div>
        </div>
      </section>

      {/* Problem & Solution Grid */}
      <section className="w-full max-w-6xl mx-auto px-6 py-16 z-10">
        <div className="text-center space-y-3 mb-12">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Bridging the Research-to-Breakthrough Chasm
          </h2>
          <p className="text-sm text-slate-400 max-w-xl mx-auto">
            Traditional R&D struggles with siloed information, slow literature synthesis, and fragmented execution.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Problem Card */}
          <Card accentBorder={false} className="p-6 bg-navy-900/50 border-slate-800">
            <div className="flex items-center gap-2.5 text-rose-400 mb-4 font-semibold text-sm">
              <span className="p-1 rounded bg-rose-950/60 border border-rose-800/40">✕</span>
              <span>The R&D Bottleneck</span>
            </div>
            <ul className="space-y-3 text-xs sm:text-sm text-slate-300">
              <li className="flex items-start gap-2.5">
                <span className="text-rose-400 font-bold">•</span>
                <span><strong>Literature Overload:</strong> Over 5,000 papers published daily makes manual meta-analysis impossible.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="text-rose-400 font-bold">•</span>
                <span><strong>Patent Blindspots:</strong> Identifying white space requires months of legal and technical cross-referencing.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="text-rose-400 font-bold">•</span>
                <span><strong>Disconnected Hypotheses:</strong> Experimental workflows lack continuous grounding in multi-omics and physical data.</span>
              </li>
            </ul>
          </Card>

          {/* Solution Card with Signature Thin Blue Left Border */}
          <Card accentBorder="blue" hoverEffect className="p-6 bg-navy-850">
            <div className="flex items-center gap-2.5 text-electric-400 mb-4 font-semibold text-sm">
              <span className="p-1 rounded bg-electric-950 border border-electric-700/60">✓</span>
              <span>The DiscoveryOS Solution</span>
            </div>
            <ul className="space-y-3 text-xs sm:text-sm text-slate-200">
              <li className="flex items-start gap-2.5">
                <span className="text-electric-400 font-bold">•</span>
                <span><strong>Neural Literature Synthesis:</strong> Graph-based indexing reveals hidden cross-domain research gaps automatically.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="text-electric-400 font-bold">•</span>
                <span><strong>Automated Hypothesis Generation:</strong> Generative models propose falsifiable hypotheses backed by scientific citations.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="text-electric-400 font-bold">•</span>
                <span><strong>End-to-End Orchestration:</strong> Celery task pipeline triggers autonomous simulation and experimental tracking.</span>
              </li>
            </ul>
          </Card>
        </div>
      </section>

      {/* Core Platform Modules */}
      <section className="w-full max-w-6xl mx-auto px-6 py-12 z-10">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h3 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
              Integrated Innovation Modules
            </h3>
            <p className="text-xs text-slate-400">Everything needed to take scientific concepts to validated discovery.</p>
          </div>
          <Badge variant="primary" size="sm">
            8 Subsystems
          </Badge>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {/* Card 1 */}
          <Card accentBorder="blue" hoverEffect className="p-5">
            <div className="p-2.5 rounded-lg bg-navy-900 border border-slate-700/60 text-electric-400 w-fit mb-3">
              <BookOpen className="w-5 h-5" />
            </div>
            <h4 className="font-bold text-sm text-white mb-1.5">Knowledge Base</h4>
            <p className="text-xs text-slate-400 leading-relaxed">
              Ingest papers, patents, and datasets with automated semantic extraction.
            </p>
          </Card>

          {/* Card 2 */}
          <Card accentBorder="blue" hoverEffect className="p-5">
            <div className="p-2.5 rounded-lg bg-navy-900 border border-slate-700/60 text-electric-400 w-fit mb-3">
              <GitPullRequestDraft className="w-5 h-5" />
            </div>
            <h4 className="font-bold text-sm text-white mb-1.5">Research Gaps</h4>
            <p className="text-xs text-slate-400 leading-relaxed">
              Identify unaddressed contradictions and whitespace in global research.
            </p>
          </Card>

          {/* Card 3 */}
          <Card accentBorder="blue" hoverEffect className="p-5">
            <div className="p-2.5 rounded-lg bg-navy-900 border border-slate-700/60 text-electric-400 w-fit mb-3">
              <FlaskConical className="w-5 h-5" />
            </div>
            <h4 className="font-bold text-sm text-white mb-1.5">Hypotheses Engine</h4>
            <p className="text-xs text-slate-400 leading-relaxed">
              AI-formulated propositions with statistical confidence scoring.
            </p>
          </Card>

          {/* Card 4 */}
          <Card accentBorder="blue" hoverEffect className="p-5">
            <div className="p-2.5 rounded-lg bg-navy-900 border border-slate-700/60 text-electric-400 w-fit mb-3">
              <FileText className="w-5 h-5" />
            </div>
            <h4 className="font-bold text-sm text-white mb-1.5">Patent Intelligence</h4>
            <p className="text-xs text-slate-400 leading-relaxed">
              Real-time claim mapping, prior art scans, and IP defensibility metrics.
            </p>
          </Card>
        </div>
      </section>

      {/* Footer */}
      <footer className="w-full max-w-7xl mx-auto px-6 py-8 mt-16 border-t border-slate-900 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 gap-4 z-10">
        <div className="flex items-center gap-2">
          <Layers className="w-4 h-4 text-electric-400" />
          <span>DiscoveryOS • AI-powered Innovation Operating System</span>
        </div>
        <div className="flex items-center gap-6">
          <Link href="/login" className="hover:text-slate-300 transition-colors">
            Sign In
          </Link>
          <Link href="/signup" className="hover:text-slate-300 transition-colors">
            Create Account
          </Link>
          <Link href="/dashboard" className="hover:text-slate-300 transition-colors">
            Dashboard
          </Link>
        </div>
      </footer>
    </div>
  );
}
