"use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  Lightbulb,
  BookOpen,
  GitPullRequestDraft,
  FlaskConical,
  TestTube2,
  FileText,
  CheckCircle2,
  Circle,
  ArrowLeft,
  ArrowRight,
  Clock,
  Sparkles,
  Layers,
  Calendar,
  User,
  RefreshCw,
  AlertCircle,
  ChevronRight,
  Download,
  Award,
  ShieldCheck,
  Zap,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { fetchApi, API_BASE_URL } from "@/lib/api";
import { getAccessToken } from "@/lib/cookies";
import { KnowledgeCollectionSection } from "@/components/knowledge/KnowledgeCollectionSection";
import { GapAnalysisSection } from "@/components/gaps/GapAnalysisSection";
import { HypothesisGenerationSection } from "@/components/hypotheses/HypothesisGenerationSection";
import { ExperimentDesignSection } from "@/components/experiments/ExperimentDesignSection";
import { PatentCheckSection } from "@/components/patents/PatentCheckSection";

interface ProjectDetail {
  id: string;
  title: string;
  description: string;
  workflow_stage: string;
  workflow_stage_display: string;
  owner_username: string;
  created_at: string;
  updated_at: string;
  metadata?: Record<string, any>;
}

const STAGES = [
  {
    key: "IDEA_GENERATION",
    label: "Idea Generation",
    step: 1,
    icon: <Lightbulb className="w-4 h-4" />,
    description: "Initial hypothesis framing, scope definition, and core problem formulation.",
  },
  {
    key: "KNOWLEDGE_COLLECTION",
    label: "Knowledge Collection",
    step: 2,
    icon: <BookOpen className="w-4 h-4" />,
    description: "Multi-database literature ingestion, semantic parsing, and metadata indexing.",
  },
  {
    key: "GAP_ANALYSIS",
    label: "Gap Analysis",
    step: 3,
    icon: <GitPullRequestDraft className="w-4 h-4" />,
    description: "Uncovering contradictory findings, unproven assumptions, and research whitespace.",
  },
  {
    key: "HYPOTHESIS_GENERATION",
    label: "Hypothesis Generation",
    step: 4,
    icon: <FlaskConical className="w-4 h-4" />,
    description: "AI formulation of falsifiable propositions with Bayesian confidence metrics.",
  },
  {
    key: "EXPERIMENT_DESIGN",
    label: "Experiment Design",
    step: 5,
    icon: <TestTube2 className="w-4 h-4" />,
    description: "In silico assay protocols, parameter sweeps, and wet-lab execution steps.",
  },
  {
    key: "PATENT_CHECK",
    label: "Patent Check",
    step: 6,
    icon: <FileText className="w-4 h-4" />,
    description: "Freedom-to-operate scans, prior art evaluation, and claim defensibility mapping.",
  },
  {
    key: "COMPLETED",
    label: "Completed",
    step: 7,
    icon: <CheckCircle2 className="w-4 h-4" />,
    description: "Fully synthesized discovery portfolio ready for publication or clinical/lab deployment.",
  },
];

export default function ProjectDetailPage() {
  const params = useParams();
  const router = useRouter();
  const projectId = params?.id as string;

  const [project, setProject] = useState<ProjectDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [advancing, setAdvancing] = useState(false);
  const [downloadingReport, setDownloadingReport] = useState(false);
  const [error, setError] = useState("");
  const [selectedStageTab, setSelectedStageTab] = useState<string | null>(null);

  const fetchProject = useCallback(async () => {
    if (!projectId) return;
    setLoading(true);
    setError("");
    try {
      const data = await fetchApi<ProjectDetail>(`/api/projects/${projectId}/`);
      setProject(data);
      setSelectedStageTab((prev) =>
        prev || (data.workflow_stage === "IDEA_GENERATION" ? "IDEA_GENERATION" : data.workflow_stage)
      );
    } catch (err: any) {
      setError(err?.detail || "Failed to load project details.");
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    fetchProject();
  }, [fetchProject]);

  const handleAdvanceStage = async () => {
    if (!projectId) return;
    setAdvancing(true);
    try {
      const updated = await fetchApi<ProjectDetail>(`/api/projects/${projectId}/advance-stage/`, {
        method: "POST",
      });
      setProject(updated);
      setSelectedStageTab(updated.workflow_stage);
    } catch (err: any) {
      setError(err?.detail || "Failed to advance stage.");
    } finally {
      setAdvancing(false);
    }
  };

  const handleDownloadReport = async () => {
    if (!projectId) return;
    setDownloadingReport(true);
    try {
      const token = getAccessToken();
      const response = await fetch(`${API_BASE_URL}/api/projects/${projectId}/report/`, {
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });

      if (!response.ok) {
        throw new Error("Failed to generate and download PDF report.");
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      const safeTitle = project?.title
        ? project.title.replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 32)
        : projectId.slice(0, 8);
      a.download = `DiscoveryOS_Dossier_${safeTitle}.pdf`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (err: any) {
      console.error("PDF download error:", err);
      alert("Failed to download PDF report. Please try again.");
    } finally {
      setDownloadingReport(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[400px] flex flex-col items-center justify-center space-y-3">
        <RefreshCw className="w-6 h-6 animate-spin text-electric-400" />
        <p className="text-xs text-slate-400 font-mono">Loading Project Workspace...</p>
      </div>
    );
  }

  if (error || !project) {
    return (
      <div className="space-y-4">
        <Link href="/dashboard">
          <Button variant="ghost" size="sm" leftIcon={<ArrowLeft className="w-4 h-4" />}>
            Back to Dashboard
          </Button>
        </Link>
        <div className="p-6 rounded-xl bg-rose-950/60 border border-rose-800 text-rose-300 text-sm flex items-start gap-3">
          <AlertCircle className="w-5 h-5 flex-shrink-0 text-rose-400" />
          <div>
            <h4 className="font-bold">Error loading project</h4>
            <p className="text-xs text-rose-400 mt-1">{error || "Project not found."}</p>
          </div>
        </div>
      </div>
    );
  }

  const currentStageIndex = STAGES.findIndex((s) => s.key === project.workflow_stage);
  const activeTabKey = selectedStageTab || project.workflow_stage;
  const activeStageObj = STAGES.find((s) => s.key === activeTabKey) || STAGES[0];
  const activeStageIndex = STAGES.findIndex((s) => s.key === activeStageObj.key);

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Top Breadcrumb & Actions */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-2 border-b border-slate-800/80">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs text-slate-400 font-mono">
            <Link href="/dashboard" className="hover:text-slate-200 transition-colors">
              Dashboard
            </Link>
            <ChevronRight className="w-3.5 h-3.5 text-slate-600" />
            <span className="text-slate-200 truncate max-w-[200px]">{project.title}</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
            {project.title}
          </h1>
          <div className="flex items-center gap-3 text-xs text-slate-400 pt-0.5">
            <span className="flex items-center gap-1">
              <User className="w-3.5 h-3.5 text-slate-500" />
              <span>{project.owner_username}</span>
            </span>
            <span>•</span>
            <span className="flex items-center gap-1 font-mono">
              <Calendar className="w-3.5 h-3.5 text-slate-500" />
              <span>{new Date(project.created_at).toLocaleDateString()}</span>
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            variant="outline"
            size="sm"
            isLoading={downloadingReport}
            onClick={handleDownloadReport}
            leftIcon={<Download className="w-4 h-4 text-cyan-400" />}
          >
            Download Dossier (PDF)
          </Button>

          <Link href="/dashboard">
            <Button variant="secondary" size="sm" leftIcon={<ArrowLeft className="w-4 h-4" />}>
              Dashboard
            </Button>
          </Link>

          {currentStageIndex < STAGES.length - 1 && (
            <Button
              variant="glow"
              size="sm"
              isLoading={advancing}
              onClick={handleAdvanceStage}
              rightIcon={<ArrowRight className="w-4 h-4" />}
            >
              Advance Stage
            </Button>
          )}
        </div>
      </div>

      {/* Project Description Card */}
      <Card accentBorder="blue" className="p-5 bg-navy-900/80">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
          Initiative Overview & Abstract
        </h3>
        <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
          {project.description || "No description provided for this project."}
        </p>
      </Card>

      {/* Horizontal Stepper (8 / 7 Stages) */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Workflow Lifecycle & Stage Progression
          </h3>
          <span className="text-xs font-mono text-electric-400">
            Stage {currentStageIndex + 1} of {STAGES.length}: {project.workflow_stage_display}
          </span>
        </div>

        {/* Stepper Track */}
        <div className="p-4 sm:p-6 rounded-2xl bg-navy-900/90 border border-slate-800 shadow-xl backdrop-blur-md overflow-x-auto">
          <div className="flex items-center justify-between min-w-[720px] relative">
            {/* Connecting background line */}
            <div className="absolute top-4 left-6 right-6 h-[2px] bg-slate-800 -z-0" />

            {/* Connecting active progress line */}
            <div
              className="absolute top-4 left-6 h-[2px] bg-gradient-to-r from-emerald-500 via-electric-500 to-electric-400 -z-0 transition-all duration-500"
              style={{
                width: `${(currentStageIndex / (STAGES.length - 1)) * 100}%`,
              }}
            />

            {STAGES.map((stg, idx) => {
              const isPast = idx < currentStageIndex;
              const isCurrent = idx === currentStageIndex;
              const isSelected = activeTabKey === stg.key;

              return (
                <button
                  key={stg.key}
                  onClick={() => setSelectedStageTab(stg.key)}
                  className="flex flex-col items-center text-center group cursor-pointer focus:outline-none z-10"
                >
                  {/* Step Bubble Indicator */}
                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs transition-all duration-300 ${
                      isPast
                        ? "bg-emerald-600 text-white border-2 border-emerald-400 shadow-md"
                        : isCurrent
                        ? "bg-electric-600 text-white border-2 border-electric-300 shadow-glow animate-pulse"
                        : "bg-navy-950 text-slate-500 border-2 border-slate-700"
                    } ${isSelected ? "ring-2 ring-electric-400 ring-offset-2 ring-offset-navy-950" : ""}`}
                  >
                    {isPast ? <CheckCircle2 className="w-4 h-4" /> : <span>{stg.step}</span>}
                  </div>

                  {/* Stage Label */}
                  <span
                    className={`text-[11px] font-medium mt-2 max-w-[90px] leading-tight transition-colors ${
                      isCurrent
                        ? "text-electric-300 font-bold"
                        : isPast
                        ? "text-slate-300"
                        : "text-slate-500"
                    }`}
                  >
                    {stg.label}
                  </span>

                  {/* Status Indicator Pill */}
                  <span className="text-[9px] font-mono mt-0.5">
                    {isCurrent ? (
                      <span className="text-electric-400 font-semibold">Active</span>
                    ) : isPast ? (
                      <span className="text-emerald-400">Done</span>
                    ) : (
                      <span className="text-slate-600">Pending</span>
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Stage Content Area */}
      <div className="space-y-4">
        {activeTabKey === "KNOWLEDGE_COLLECTION" ? (
          <KnowledgeCollectionSection
            projectId={project.id}
            projectStage={project.workflow_stage}
            onProjectUpdated={fetchProject}
          />
        ) : activeTabKey === "GAP_ANALYSIS" ? (
          <GapAnalysisSection
            projectId={project.id}
            projectStage={project.workflow_stage}
            onProjectUpdated={fetchProject}
            onNavigateToHypotheses={() => setSelectedStageTab("HYPOTHESIS_GENERATION")}
          />
        ) : activeTabKey === "HYPOTHESIS_GENERATION" ? (
          <HypothesisGenerationSection
            projectId={project.id}
            projectStage={project.workflow_stage}
            onProjectUpdated={fetchProject}
            onNavigateToExperiments={() => setSelectedStageTab("EXPERIMENT_DESIGN")}
          />
        ) : activeTabKey === "EXPERIMENT_DESIGN" ? (
          <ExperimentDesignSection
            projectId={project.id}
            projectStage={project.workflow_stage}
            onProjectUpdated={fetchProject}
            onNavigateToPatentCheck={() => setSelectedStageTab("PATENT_CHECK")}
          />
        ) : activeTabKey === "PATENT_CHECK" ? (
          <PatentCheckSection
            projectId={project.id}
            projectStage={project.workflow_stage}
            onProjectUpdated={fetchProject}
          />
        ) : activeTabKey === "COMPLETED" ? (
          /* Stage 7: Completed Discovery Portfolio Dossier */
          <div className="space-y-6">
            <Card accentBorder="blue" className="p-8 bg-navy-900/90 shadow-2xl border-emerald-800/60">
              <div className="max-w-3xl mx-auto space-y-6 text-center">
                <div className="w-16 h-16 rounded-3xl bg-emerald-950 border border-emerald-600 text-emerald-400 flex items-center justify-center mx-auto shadow-glow">
                  <Award className="w-8 h-8" />
                </div>

                <div className="space-y-2">
                  <Badge variant="success" size="md">
                    Discovery Portfolio Complete & Verified
                  </Badge>
                  <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
                    Scientific Discovery Brief Ready for Publication & Deployment
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-300 leading-relaxed max-w-xl mx-auto">
                    All 6 scientific discovery phases (Literature Ingestion, Gap Reasoning, Falsifiable Hypotheses, Assay Protocols, and Prior-Art Patent Intelligence) have been executed with 100% deterministic lineage traceability.
                  </p>
                </div>

                {/* Quick Actions */}
                <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                  <Button
                    variant="glow"
                    size="lg"
                    isLoading={downloadingReport}
                    onClick={handleDownloadReport}
                    leftIcon={<Download className="w-5 h-5 text-white" />}
                  >
                    Download Complete Research Dossier (PDF)
                  </Button>
                </div>

                {/* Lineage Summary Banner */}
                <div className="p-4 rounded-xl bg-navy-950/80 border border-slate-800 text-xs font-mono text-slate-300 flex flex-wrap items-center justify-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                  <span>Deterministic Traceability Chain Certified • PDF Formatted with DiscoveryOS Print Styles</span>
                </div>
              </div>
            </Card>

            {/* Also show the patent check results in the completed view */}
            <PatentCheckSection
              projectId={project.id}
              projectStage={project.workflow_stage}
              onProjectUpdated={fetchProject}
            />
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Badge
                  variant={
                    activeStageIndex < currentStageIndex
                      ? "success"
                      : activeStageIndex === currentStageIndex
                      ? "primary"
                      : "default"
                  }
                  size="sm"
                >
                  Stage {activeStageObj.step}: {activeStageObj.label}
                </Badge>
                <span className="text-xs text-slate-400 font-mono">
                  {activeStageIndex === currentStageIndex
                    ? "Current In-Progress Stage"
                    : activeStageIndex < currentStageIndex
                    ? "Completed Stage"
                    : "Upcoming Stage"}
                </span>
              </div>

              <span className="text-xs font-mono text-slate-500">Phase Engine Hook</span>
            </div>

            <Card accentBorder="blue" className="p-8 bg-navy-900/60">
              <div className="flex flex-col items-center justify-center text-center py-6 space-y-4 max-w-md mx-auto">
                <div
                  className={`p-4 rounded-2xl border ${
                    activeStageIndex === currentStageIndex
                      ? "bg-electric-600/20 text-electric-400 border-electric-500/30 shadow-glow-sm"
                      : activeStageIndex < currentStageIndex
                      ? "bg-emerald-950/40 text-emerald-400 border-emerald-800/40"
                      : "bg-navy-950 text-slate-600 border-slate-800"
                  }`}
                >
                  {activeStageObj.icon}
                </div>

                <div className="space-y-1">
                  <h3 className="text-lg font-bold text-white">
                    {activeStageObj.label}
                  </h3>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    {activeStageObj.description}
                  </p>
                </div>

                <div className="pt-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setSelectedStageTab("KNOWLEDGE_COLLECTION")}
                    leftIcon={<BookOpen className="w-4 h-4 text-electric-400" />}
                  >
                    View Ingested Knowledge Base
                  </Button>
                </div>
              </div>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}
