"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  Layers,
  ArrowRight,
  BookOpen,
  GitPullRequestDraft,
  FlaskConical,
  FileText,
  Server,
  CheckCircle2,
  XCircle,
  RefreshCw,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { useAuth } from "@/contexts/AuthContext";
import { API_BASE_URL } from "@/lib/api";

export default function LandingPage() {
  const { isAuthenticated } = useAuth();
  const [healthStatus, setHealthStatus] = useState<"checking" | "connected" | "error">("checking");
  const [latency, setLatency] = useState<number | null>(null);

  const checkHealth = useCallback(async () => {
    setHealthStatus("checking");
    const startTime = performance.now();
    try {
      const res = await fetch(`${API_BASE_URL}/api/health/`, {
        cache: "no-store",
        headers: { Accept: "application/json" },
      });
      const endTime = performance.now();
      if (res.ok) {
        setHealthStatus("connected");
        setLatency(Math.round(endTime - startTime));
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
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex flex-col relative overflow-hidden selection:bg-[#4C1D95] selection:text-white">
      {/* Background Decorative Iris Subtle Glow */}
      <div className="fixed inset-0 pointer-events-none bg-[radial-gradient(ellipse_80%_60%_at_50%_-15%,rgba(76,29,149,0.08),rgba(248,250,252,0))]" />

      {/* Navigation Header */}
      <header className="w-full max-w-7xl mx-auto px-6 py-6 flex items-center justify-between z-20">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-[#F5F3FF] text-[#4C1D95] border border-[#DDD6FE] shadow-xs">
            <Layers className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xl font-black tracking-tight text-[#1E1B4B]">
              Discovery<span className="text-[#4C1D95]">OS</span>
            </span>
            <span className="hidden sm:inline-block ml-2.5 text-[11px] font-mono text-[#64748B] bg-[#F1F5F9] border border-[#E2E8F0] px-2 py-0.5 rounded font-medium">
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
        <Badge variant="primary" size="md" dot className="animate-fade-in font-medium">
          Autonomous Research & Innovation Platform
        </Badge>

        <h1 className="text-4xl sm:text-6xl md:text-7xl font-extrabold tracking-tight text-[#0F172A] max-w-4xl leading-[1.1]">
          DiscoveryOS — <br className="hidden sm:inline" />
          <span className="bg-gradient-to-r from-[#4C1D95] via-[#3B0764] to-[#4338CA] bg-clip-text text-transparent">
            AI-powered Innovation
          </span>{" "}
          Operating System
        </h1>

        <p className="text-base sm:text-xl text-[#334155] max-w-2xl font-normal leading-relaxed">
          Unify literature discovery, patent whitespace analysis, automated hypothesis generation,
          and experimental workflow orchestration into one coordinated intelligence engine.
        </p>

        {/* Call to Actions */}
        <div className="flex flex-col sm:flex-row items-center gap-4 pt-4">
          <Link href={isAuthenticated ? "/dashboard" : "/signup"}>
            <Button
              variant="glow"
              size="lg"
              className="text-base px-8 py-3.5 font-semibold"
              rightIcon={<ArrowRight className="w-5 h-5" />}
            >
              {isAuthenticated ? "Open Workspace" : "Get Started Free"}
            </Button>
          </Link>
          <Link href="/login">
            <Button
              variant="secondary"
              size="lg"
              className="text-base px-7 py-3.5 font-medium"
            >
              Explore Live Demo
            </Button>
          </Link>
        </div>

        {/* Backend Connection Status Pill */}
        <div className="pt-6 flex items-center justify-center">
          <div className="inline-flex items-center gap-2.5 px-4 py-2 rounded-full bg-[#FFFFFF] border border-[#EDE9FE] text-xs font-mono shadow-sm">
            <Server className="w-4 h-4 text-[#4C1D95]" />
            <span className="text-[#64748B]">System State:</span>
            {healthStatus === "checking" ? (
              <span className="text-[#64748B] flex items-center gap-1.5">
                <RefreshCw className="w-3.5 h-3.5 animate-spin text-[#4C1D95]" /> Connecting...
              </span>
            ) : healthStatus === "connected" ? (
              <span className="text-[#047857] flex items-center gap-1.5 font-semibold">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#047857]" /> Backend Connected ({latency}ms)
              </span>
            ) : (
              <span className="text-[#B91C1C] flex items-center gap-1.5 font-semibold">
                <XCircle className="w-3.5 h-3.5 text-[#B91C1C]" /> Backend Offline
              </span>
            )}
          </div>
        </div>
      </section>

      {/* Problem & Solution Grid */}
      <section className="w-full max-w-6xl mx-auto px-6 py-16 z-10">
        <div className="text-center space-y-3 mb-12">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0F172A] tracking-tight">
            Bridging the Research-to-Breakthrough Chasm
          </h2>
          <p className="text-sm text-[#475569] max-w-xl mx-auto">
            Traditional R&D struggles with siloed information, slow literature synthesis, and fragmented execution.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Problem Card */}
          <Card accentBorder={false} className="p-6 bg-[#FFFFFF] border border-[#FECACA] shadow-sm">
            <div className="flex items-center gap-2.5 text-[#B91C1C] mb-4 font-semibold text-sm">
              <span className="p-1 rounded bg-[#FEF2F2] border border-[#FECACA]">✕</span>
              <span>The R&D Bottleneck</span>
            </div>
            <ul className="space-y-3 text-xs sm:text-sm text-[#334155]">
              <li className="flex items-start gap-2.5">
                <span className="text-[#B91C1C] font-bold">•</span>
                <span><strong className="text-[#0F172A]">Literature Overload:</strong> Over 5,000 papers published daily makes manual meta-analysis impossible.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="text-[#B91C1C] font-bold">•</span>
                <span><strong className="text-[#0F172A]">Patent Blindspots:</strong> Identifying white space requires months of legal and technical cross-referencing.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="text-[#B91C1C] font-bold">•</span>
                <span><strong className="text-[#0F172A]">Disconnected Hypotheses:</strong> Experimental workflows lack continuous grounding in multi-omics and physical data.</span>
              </li>
            </ul>
          </Card>

          {/* Solution Card with Signature Thin Iris Left Border */}
          <Card accentBorder="purple" hoverEffect className="p-6 bg-[#FFFFFF] border border-[#EDE9FE] shadow-sm">
            <div className="flex items-center gap-2.5 text-[#4C1D95] mb-4 font-semibold text-sm">
              <span className="p-1 rounded bg-[#F5F3FF] border border-[#DDD6FE]">✓</span>
              <span>The DiscoveryOS Solution</span>
            </div>
            <ul className="space-y-3 text-xs sm:text-sm text-[#334155]">
              <li className="flex items-start gap-2.5">
                <span className="text-[#4C1D95] font-bold">•</span>
                <span><strong className="text-[#0F172A]">Neural Literature Synthesis:</strong> Graph-based indexing reveals hidden cross-domain research gaps automatically.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="text-[#4C1D95] font-bold">•</span>
                <span><strong className="text-[#0F172A]">Automated Hypothesis Generation:</strong> Generative models propose falsifiable hypotheses backed by scientific citations.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="text-[#4C1D95] font-bold">•</span>
                <span><strong className="text-[#0F172A]">End-to-End Orchestration:</strong> Celery task pipeline triggers autonomous simulation and experimental tracking.</span>
              </li>
            </ul>
          </Card>
        </div>
      </section>

      {/* Core Platform Modules */}
      <section className="w-full max-w-6xl mx-auto px-6 py-12 z-10">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h3 className="text-xl sm:text-2xl font-bold text-[#0F172A] tracking-tight">
              Integrated Innovation Modules
            </h3>
            <p className="text-xs text-[#475569]">Everything needed to take scientific concepts to validated discovery.</p>
          </div>
          <Badge variant="primary" size="sm">
            8 Subsystems
          </Badge>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {/* Card 1 */}
          <Card accentBorder="purple" hoverEffect className="p-5 bg-[#FFFFFF] border border-[#EDE9FE] shadow-xs">
            <div className="p-2.5 rounded-lg bg-[#F5F3FF] border border-[#DDD6FE] text-[#4C1D95] w-fit mb-3">
              <BookOpen className="w-5 h-5" />
            </div>
            <h4 className="font-bold text-sm text-[#0F172A] mb-1.5">Knowledge Base</h4>
            <p className="text-xs text-[#475569] leading-relaxed">
              Ingest papers, patents, and datasets with automated semantic extraction.
            </p>
          </Card>

          {/* Card 2 */}
          <Card accentBorder="purple" hoverEffect className="p-5 bg-[#FFFFFF] border border-[#EDE9FE] shadow-xs">
            <div className="p-2.5 rounded-lg bg-[#F5F3FF] border border-[#DDD6FE] text-[#4C1D95] w-fit mb-3">
              <GitPullRequestDraft className="w-5 h-5" />
            </div>
            <h4 className="font-bold text-sm text-[#0F172A] mb-1.5">Research Gaps</h4>
            <p className="text-xs text-[#475569] leading-relaxed">
              Identify unaddressed contradictions and whitespace in global research.
            </p>
          </Card>

          {/* Card 3 */}
          <Card accentBorder="purple" hoverEffect className="p-5 bg-[#FFFFFF] border border-[#EDE9FE] shadow-xs">
            <div className="p-2.5 rounded-lg bg-[#F5F3FF] border border-[#DDD6FE] text-[#4C1D95] w-fit mb-3">
              <FlaskConical className="w-5 h-5" />
            </div>
            <h4 className="font-bold text-sm text-[#0F172A] mb-1.5">Hypotheses Engine</h4>
            <p className="text-xs text-[#475569] leading-relaxed">
              AI-formulated propositions with statistical confidence scoring.
            </p>
          </Card>

          {/* Card 4 */}
          <Card accentBorder="purple" hoverEffect className="p-5 bg-[#FFFFFF] border border-[#EDE9FE] shadow-xs">
            <div className="p-2.5 rounded-lg bg-[#F5F3FF] border border-[#DDD6FE] text-[#4C1D95] w-fit mb-3">
              <FileText className="w-5 h-5" />
            </div>
            <h4 className="font-bold text-sm text-[#0F172A] mb-1.5">Patent Intelligence</h4>
            <p className="text-xs text-[#475569] leading-relaxed">
              Real-time claim mapping, prior art scans, and IP defensibility metrics.
            </p>
          </Card>
        </div>
      </section>

      {/* Footer */}
      <footer className="w-full max-w-7xl mx-auto px-6 py-8 mt-16 border-t border-[#E2E8F0] flex flex-col sm:flex-row items-center justify-between text-xs text-[#64748B] gap-4 z-10">
        <div className="flex items-center gap-2">
          <Layers className="w-4 h-4 text-[#4C1D95]" />
          <span>DiscoveryOS • AI-powered Innovation Operating System</span>
        </div>
        <div className="flex items-center gap-6">
          <Link href="/login" className="hover:text-[#0F172A] transition-colors">
            Sign In
          </Link>
          <Link href="/signup" className="hover:text-[#0F172A] transition-colors">
            Create Account
          </Link>
          <Link href="/dashboard" className="hover:text-[#0F172A] transition-colors">
            Dashboard
          </Link>
        </div>
      </footer>
    </div>
  );
}
