"use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import {
  Lightbulb,
  BookOpen,
  GitPullRequestDraft,
  FlaskConical,
  TestTube2,
  FileText,
  ArrowRight,
  Sparkles,
  TrendingUp,
  Clock,
  CheckCircle2,
  Plus,
  Layers,
  Calendar,
  User as UserIcon,
  RefreshCw,
  FolderOpen,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { useAuth } from "@/contexts/AuthContext";
import { fetchApi } from "@/lib/api";

interface ProjectItem {
  id: string;
  title: string;
  description: string;
  workflow_stage: string;
  workflow_stage_display: string;
  owner_username: string;
  created_at: string;
  updated_at: string;
}

const STAGE_ORDER = [
  "IDEA_GENERATION",
  "KNOWLEDGE_COLLECTION",
  "GAP_ANALYSIS",
  "HYPOTHESIS_GENERATION",
  "EXPERIMENT_DESIGN",
  "PATENT_CHECK",
  "COMPLETED",
];

export default function DashboardPage() {
  const { user } = useAuth();
  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadProjects = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await fetchApi<ProjectItem[]>("/api/projects/");
      setProjects(data);
    } catch (err: any) {
      setError(err?.detail || "Failed to load projects.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProjects();
  }, [loadProjects]);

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
              Formulate New Idea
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

      {/* Metrics Row (4 Card Panels) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Metric 1 */}
        <Card accentBorder="blue" hoverEffect className="p-5">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Active Projects</span>
            <div className="p-2 rounded-lg bg-navy-900 text-electric-400 border border-slate-800">
              <Layers className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-white mb-1">{projects.length}</div>
          <div className="flex items-center gap-1.5 text-xs text-emerald-400">
            <TrendingUp className="w-3.5 h-3.5" />
            <span>Scoped to your workspace</span>
          </div>
        </Card>

        {/* Metric 2 */}
        <Card accentBorder="blue" hoverEffect className="p-5">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Knowledge Base</span>
            <div className="p-2 rounded-lg bg-navy-900 text-electric-400 border border-slate-800">
              <BookOpen className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-white mb-1">142</div>
          <div className="flex items-center gap-1.5 text-xs text-electric-300">
            <Sparkles className="w-3.5 h-3.5" />
            <span>28 semantic clusters</span>
          </div>
        </Card>

        {/* Metric 3 */}
        <Card accentBorder="blue" hoverEffect className="p-5">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Hypotheses</span>
            <div className="p-2 rounded-lg bg-navy-900 text-electric-400 border border-slate-800">
              <FlaskConical className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-white mb-1">18</div>
          <div className="flex items-center gap-1.5 text-xs text-indigo-400">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>7 high confidence</span>
          </div>
        </Card>

        {/* Metric 4 */}
        <Card accentBorder="blue" hoverEffect className="p-5">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Background Tasks</span>
            <div className="p-2 rounded-lg bg-navy-900 text-electric-400 border border-slate-800">
              <TestTube2 className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-white mb-1">4</div>
          <div className="flex items-center gap-1.5 text-xs text-amber-400">
            <Clock className="w-3.5 h-3.5 animate-spin" />
            <span>Celery & Redis online</span>
          </div>
        </Card>
      </div>

      {/* Projects Section */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-white tracking-tight">Your Research Projects</h2>
            <p className="text-xs text-slate-400">
              Autonomous innovation initiatives and their active workflow stages.
            </p>
          </div>

          <Link href="/dashboard/ideas">
            <Button variant="glow" size="sm" leftIcon={<Plus className="w-4 h-4" />}>
              New Idea
            </Button>
          </Link>
        </div>

        {loading ? (
          <div className="p-12 rounded-2xl bg-navy-900/60 border border-slate-800 flex flex-col items-center justify-center space-y-3">
            <RefreshCw className="w-6 h-6 animate-spin text-electric-400" />
            <p className="text-xs text-slate-400 font-mono">Loading projects...</p>
          </div>
        ) : projects.length === 0 ? (
          /* Empty State */
          <Card accentBorder="blue" className="p-12 bg-navy-900/40 text-center">
            <div className="max-w-md mx-auto space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-electric-600/20 text-electric-400 border border-electric-500/30 flex items-center justify-center mx-auto shadow-glow-sm">
                <FolderOpen className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-white">No research projects yet</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Formulate your first scientific idea to initiate the 7-stage autonomous synthesis pipeline.
              </p>
              <Link href="/dashboard/ideas">
                <Button variant="glow" size="md" rightIcon={<ArrowRight className="w-4 h-4" />}>
                  Create your first research idea
                </Button>
              </Link>
            </div>
          </Card>
        ) : (
          /* Projects Grid Cards */
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {projects.map((proj) => {
              const stageIdx = STAGE_ORDER.indexOf(proj.workflow_stage);
              const stepNumber = stageIdx >= 0 ? stageIdx + 1 : 1;
              const progressPct = Math.round((stepNumber / STAGE_ORDER.length) * 100);

              return (
                <Link
                  key={proj.id}
                  href={`/dashboard/projects/${proj.id}`}
                  className="block group"
                >
                  <Card
                    accentBorder="blue"
                    hoverEffect
                    className="p-5 h-full flex flex-col justify-between bg-navy-900/80 group-hover:border-slate-700"
                  >
                    <div className="space-y-3">
                      {/* Top Badges */}
                      <div className="flex items-center justify-between">
                        <Badge variant="primary" size="sm" dot>
                          Stage {stepNumber}: {proj.workflow_stage_display}
                        </Badge>
                        <span className="text-[11px] font-mono text-electric-400">
                          {progressPct}%
                        </span>
                      </div>

                      {/* Project Title */}
                      <h3 className="font-bold text-base text-white group-hover:text-electric-300 transition-colors leading-snug">
                        {proj.title}
                      </h3>

                      {/* Description snippet */}
                      <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed">
                        {proj.description || "No description provided."}
                      </p>
                    </div>

                    {/* Footer */}
                    <div className="pt-4 mt-4 border-t border-slate-800/80 flex items-center justify-between text-xs text-slate-400">
                      <span className="flex items-center gap-1.5 font-mono text-[11px]">
                        <Calendar className="w-3.5 h-3.5 text-slate-500" />
                        <span>{new Date(proj.created_at).toLocaleDateString()}</span>
                      </span>

                      <span className="text-electric-400 group-hover:translate-x-1 transition-transform flex items-center gap-1 text-xs font-semibold">
                        <span>Workspace</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </Card>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
