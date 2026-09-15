"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Lightbulb,
  BookOpen,
  GitPullRequestDraft,
  FlaskConical,
  TestTube2,
  FileText,
  ArrowUpRight,
  Sparkles,
  TrendingUp,
  Clock,
  CheckCircle2,
  AlertCircle,
  Plus,
  Play,
  Layers,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { useAuth } from "@/contexts/AuthContext";
import { fetchApi } from "@/lib/api";

export default function DashboardPage() {
  const { user } = useAuth();
  const [projectsCount, setProjectsCount] = useState<number>(3);
  const [papersCount, setPapersCount] = useState<number>(142);
  const [hypothesesCount, setHypothesesCount] = useState<number>(18);
  const [activeTasks, setActiveTasks] = useState<number>(4);

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Top Banner / Hero */}
      <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 pb-2 border-b border-slate-800/80">
        <div>
          <div className="flex items-center gap-2.5 mb-1">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              Welcome back, {user?.first_name || user?.username || "Researcher"}
            </h1>
            <Badge variant="primary" size="sm" dot>
              Active Session
            </Badge>
          </div>
          <p className="text-xs sm:text-sm text-slate-400">
            {user?.profile?.role || "Lead Researcher"} • {user?.profile?.organization || "Discovery Lab Network"}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link href="/dashboard/ideas">
            <Button
              variant="glow"
              size="sm"
              leftIcon={<Plus className="w-4 h-4" />}
            >
              Formulate Idea
            </Button>
          </Link>
          <Link href="/dashboard/knowledge">
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<BookOpen className="w-4 h-4" />}
            >
              Ingest Papers
            </Button>
          </Link>
        </div>
      </div>

      {/* Metrics Row (4 Card Panels with thin blue left border) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Metric 1 */}
        <Card accentBorder="blue" hoverEffect className="p-5">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Active Projects</span>
            <div className="p-2 rounded-lg bg-navy-900 text-electric-400 border border-slate-800">
              <Layers className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-white mb-1">{projectsCount}</div>
          <div className="flex items-center gap-1.5 text-xs text-emerald-400">
            <TrendingUp className="w-3.5 h-3.5" />
            <span>2 in active validation</span>
          </div>
        </Card>

        {/* Metric 2 */}
        <Card accentBorder="blue" hoverEffect className="p-5">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Synthesized Papers</span>
            <div className="p-2 rounded-lg bg-navy-900 text-electric-400 border border-slate-800">
              <BookOpen className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-white mb-1">{papersCount}</div>
          <div className="flex items-center gap-1.5 text-xs text-electric-300">
            <Sparkles className="w-3.5 h-3.5" />
            <span>28 semantic clusters</span>
          </div>
        </Card>

        {/* Metric 3 */}
        <Card accentBorder="blue" hoverEffect className="p-5">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Generated Hypotheses</span>
            <div className="p-2 rounded-lg bg-navy-900 text-electric-400 border border-slate-800">
              <FlaskConical className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-white mb-1">{hypothesesCount}</div>
          <div className="flex items-center gap-1.5 text-xs text-indigo-400">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>7 high-confidence scoring</span>
          </div>
        </Card>

        {/* Metric 4 */}
        <Card accentBorder="blue" hoverEffect className="p-5">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Async Tasks</span>
            <div className="p-2 rounded-lg bg-navy-900 text-electric-400 border border-slate-800">
              <TestTube2 className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-white mb-1">{activeTasks}</div>
          <div className="flex items-center gap-1.5 text-xs text-amber-400">
            <Clock className="w-3.5 h-3.5 animate-spin" />
            <span>Celery worker active</span>
          </div>
        </Card>
      </div>

      {/* Main Grid: Active Research Pipelines + AI Insights */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Active Projects & Workflows */}
        <div className="lg:col-span-2 space-y-6">
          <Card accentBorder="blue">
            <CardHeader className="flex flex-row items-center justify-between border-b border-slate-800/80 pb-4">
              <div>
                <CardTitle className="text-base">Active Research Initiatives</CardTitle>
                <CardDescription>Live project workflows and computational stages</CardDescription>
              </div>
              <Link href="/dashboard/ideas">
                <Button variant="ghost" size="sm" rightIcon={<ArrowUpRight className="w-3.5 h-3.5" />}>
                  View All
                </Button>
              </Link>
            </CardHeader>

            <CardContent className="p-5 space-y-4">
              {/* Project 1 */}
              <div className="p-4 rounded-xl bg-navy-900/60 border border-slate-800/80 hover:border-slate-700 transition-colors space-y-3">
                <div className="flex items-start justify-between">
                  <div>
                    <h4 className="font-bold text-sm text-white flex items-center gap-2">
                      Targeted KRAS G12D Allosteric Inhibitor Pipeline
                      <Badge variant="primary" size="sm">Phase 2</Badge>
                    </h4>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Multi-omics binding affinity prediction & patent whitespace scan
                    </p>
                  </div>
                  <span className="text-xs font-mono text-electric-400 font-semibold">68% Done</span>
                </div>

                {/* Progress Bar */}
                <div className="w-full bg-navy-950 rounded-full h-1.5 overflow-hidden">
                  <div className="bg-gradient-to-r from-electric-600 to-electric-400 h-1.5 rounded-full w-[68%]" />
                </div>

                {/* Stages Pills */}
                <div className="flex items-center gap-2 flex-wrap pt-1 text-[11px] font-mono">
                  <span className="text-emerald-400 bg-emerald-950/60 border border-emerald-800/50 px-2 py-0.5 rounded">
                    ✓ Lit Review
                  </span>
                  <span className="text-emerald-400 bg-emerald-950/60 border border-emerald-800/50 px-2 py-0.5 rounded">
                    ✓ Gaps Identified
                  </span>
                  <span className="text-electric-300 bg-electric-950/60 border border-electric-800/50 px-2 py-0.5 rounded animate-pulse">
                    ● Hypotheses Formulation
                  </span>
                  <span className="text-slate-500 bg-navy-950 px-2 py-0.5 rounded border border-slate-800">
                    ○ In Vitro Screen
                  </span>
                </div>
              </div>

              {/* Project 2 */}
              <div className="p-4 rounded-xl bg-navy-900/60 border border-slate-800/80 hover:border-slate-700 transition-colors space-y-3">
                <div className="flex items-start justify-between">
                  <div>
                    <h4 className="font-bold text-sm text-white flex items-center gap-2">
                      Perovskite Solar Cell Degradation Kinetics
                      <Badge variant="success" size="sm">Active</Badge>
                    </h4>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Automated literature meta-analysis of moisture barrier materials
                    </p>
                  </div>
                  <span className="text-xs font-mono text-emerald-400 font-semibold">92% Done</span>
                </div>

                <div className="w-full bg-navy-950 rounded-full h-1.5 overflow-hidden">
                  <div className="bg-gradient-to-r from-emerald-600 to-emerald-400 h-1.5 rounded-full w-[92%]" />
                </div>

                <div className="flex items-center gap-2 flex-wrap pt-1 text-[11px] font-mono">
                  <span className="text-emerald-400 bg-emerald-950/60 border border-emerald-800/50 px-2 py-0.5 rounded">
                    ✓ 342 Papers
                  </span>
                  <span className="text-emerald-400 bg-emerald-950/60 border border-emerald-800/50 px-2 py-0.5 rounded">
                    ✓ 12 Patents
                  </span>
                  <span className="text-emerald-400 bg-emerald-950/60 border border-emerald-800/50 px-2 py-0.5 rounded">
                    ✓ 4 Hypotheses
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right Col: AI Discovery Feed & Quick Navigation */}
        <div className="space-y-6">
          <Card accentBorder="blue">
            <CardHeader className="border-b border-slate-800/80 pb-4">
              <CardTitle className="text-base flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-electric-400" />
                <span>AI Discovery Feed</span>
              </CardTitle>
              <CardDescription>Live notifications from background workers</CardDescription>
            </CardHeader>

            <CardContent className="p-4 space-y-3">
              <div className="p-3 rounded-lg bg-navy-900 border border-slate-800 text-xs space-y-1">
                <div className="flex items-center justify-between text-electric-400 font-semibold">
                  <span className="flex items-center gap-1">
                    <GitPullRequestDraft className="w-3.5 h-3.5" /> Research Gap Found
                  </span>
                  <span className="text-[10px] text-slate-500 font-mono">10m ago</span>
                </div>
                <p className="text-slate-300">
                  Contradiction identified between Nature Biotech (2025) and Cell (2024) regarding off-target cleavage.
                </p>
              </div>

              <div className="p-3 rounded-lg bg-navy-900 border border-slate-800 text-xs space-y-1">
                <div className="flex items-center justify-between text-emerald-400 font-semibold">
                  <span className="flex items-center gap-1">
                    <FlaskConical className="w-3.5 h-3.5" /> Hypothesis Validated
                  </span>
                  <span className="text-[10px] text-slate-500 font-mono">1h ago</span>
                </div>
                <p className="text-slate-300">
                  Confidence score 0.89 for covalent ligand binding candidate #4B.
                </p>
              </div>

              <div className="p-3 rounded-lg bg-navy-900 border border-slate-800 text-xs space-y-1">
                <div className="flex items-center justify-between text-amber-400 font-semibold">
                  <span className="flex items-center gap-1">
                    <FileText className="w-3.5 h-3.5" /> Patent Whitespace
                  </span>
                  <span className="text-[10px] text-slate-500 font-mono">3h ago</span>
                </div>
                <p className="text-slate-300">
                  Unclaimed chemical space detected in US Class 514/235.
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Quick Module Launchpad */}
          <Card accentBorder="blue" className="p-4 bg-navy-900/40">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
              Workspace Fast-Launch
            </h4>
            <div className="grid grid-cols-2 gap-2">
              <Link href="/dashboard/gaps">
                <Button variant="secondary" size="sm" className="w-full text-xs justify-start gap-2">
                  <GitPullRequestDraft className="w-3.5 h-3.5 text-electric-400" />
                  <span>Gaps</span>
                </Button>
              </Link>
              <Link href="/dashboard/hypotheses">
                <Button variant="secondary" size="sm" className="w-full text-xs justify-start gap-2">
                  <FlaskConical className="w-3.5 h-3.5 text-electric-400" />
                  <span>Hypotheses</span>
                </Button>
              </Link>
              <Link href="/dashboard/experiments">
                <Button variant="secondary" size="sm" className="w-full text-xs justify-start gap-2">
                  <TestTube2 className="w-3.5 h-3.5 text-electric-400" />
                  <span>Experiments</span>
                </Button>
              </Link>
              <Link href="/dashboard/patents">
                <Button variant="secondary" size="sm" className="w-full text-xs justify-start gap-2">
                  <FileText className="w-3.5 h-3.5 text-electric-400" />
                  <span>Patents</span>
                </Button>
              </Link>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
