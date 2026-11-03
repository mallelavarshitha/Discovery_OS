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
  Trash2,
  X,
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
import { DisciplineBadge } from "@/components/common/DisciplineBadge";

interface ProjectDetail {
  id: string;
  title: string;
  description: string;
  discipline?: string;
  discipline_display?: string;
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
    description: "Scope definition and research question framing.",
  },
  {
    key: "KNOWLEDGE_COLLECTION",
    label: "Knowledge Collection",
    step: 2,
    icon: <BookOpen className="w-4 h-4" />,
    description: "Literature harvesting and patent prior art ingestion.",
  },
  {
    key: "GAP_ANALYSIS",
    label: "Gap Analysis",
    step: 3,
    icon: <GitPullRequestDraft className="w-4 h-4" />,
    description: "Identifying research whitespace and contradictions.",
  },
  {
    key: "HYPOTHESIS_GENERATION",
    label: "Hypothesis Generation",
    step: 4,
    icon: <FlaskConical className="w-4 h-4" />,
    description: "Formulating testable scientific hypotheses.",
  },
  {
    key: "EXPERIMENT_DESIGN",
    label: "Experiment Design",
    step: 5,
    icon: <TestTube2 className="w-4 h-4" />,
    description: "In-silico protocols, benchmarks, and assay plans.",
  },
  {
    key: "PATENT_CHECK",
    label: "Patent Check",
    step: 6,
    icon: <FileText className="w-4 h-4" />,
    description: "Freedom-to-operate and novelty analysis.",
  },
  {
    key: "COMPLETED",
    label: "Completed",
    step: 7,
    icon: <CheckCircle2 className="w-4 h-4" />,
    description: "Synthesized portfolio ready for publication.",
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
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleting, setDeleting] = useState(false);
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

  const handleDeleteProject = async () => {
    if (!projectId) return;
    setDeleting(true);
    try {
      await fetchApi(`/api/projects/${projectId}/`, {
        method: "DELETE",
      });
      router.push("/dashboard/projects");
    } catch (err: any) {
      console.error("Failed to delete project:", err);
      alert(err?.detail || "Failed to delete project workspace.");
      setDeleting(false);
      setShowDeleteModal(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[400px] flex flex-col items-center justify-center space-y-3">
        <RefreshCw className="w-6 h-6 animate-spin text-[#4C1D95]" />
        <p className="text-xs text-[#475569] font-mono font-medium">Loading Project Workspace...</p>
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
        <div className="p-6 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-[#991B1B] text-sm flex items-start gap-3">
          <AlertCircle className="w-5 h-5 flex-shrink-0 text-[#DC2626]" />
          <div>
            <h4 className="font-bold text-[#991B1B]">Error loading project</h4>
            <p className="text-xs text-[#B91C1C] mt-1">{error || "Project not found."}</p>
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
    <div className="space-y-8 animate-fade-in text-[#0F172A]">
      {/* Top Breadcrumb & Actions */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-3 border-b border-[#EDE9FE]">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs text-[#64748B] font-mono">
            <Link href="/dashboard" className="hover:text-[#1E1B4B] transition-colors font-medium">
              Dashboard
            </Link>
            <ChevronRight className="w-3.5 h-3.5 text-[#94A3B8]" />
            <span className="text-[#1E1B4B] font-semibold truncate max-w-[200px]">{project.title}</span>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#1E1B4B] tracking-tight">
              {project.title}
            </h1>
            <DisciplineBadge discipline={project.discipline} size="md" />
          </div>
          <div className="flex items-center gap-3 text-xs text-[#64748B] pt-0.5">
            <span className="flex items-center gap-1 font-medium text-[#334155]">
              <User className="w-3.5 h-3.5 text-[#4C1D95]" />
              <span>{project.owner_username}</span>
            </span>
            <span>•</span>
            <span className="flex items-center gap-1 font-mono">
              <Calendar className="w-3.5 h-3.5 text-[#64748B]" />
              <span>{new Date(project.created_at).toLocaleDateString()}</span>
            </span>
            {project.discipline_display && (
              <>
                <span>•</span>
                <span className="text-[#4C1D95] font-semibold">
                  Discipline: {project.discipline_display}
                </span>
              </>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            variant="outline"
            size="sm"
            isLoading={downloadingReport}
            onClick={handleDownloadReport}
            leftIcon={<Download className="w-4 h-4 text-[#4C1D95]" />}
          >
            Download Dossier (PDF)
          </Button>

          <Link href="/dashboard/proposals">
            <Button
              variant="outline"
              size="sm"
              leftIcon={<Award className="w-4 h-4 text-[#4C1D95]" />}
            >
              Grant Proposals
            </Button>
          </Link>

          <Link href="/dashboard/graphical-abstract">
            <Button
              variant="outline"
              size="sm"
              leftIcon={<Layers className="w-4 h-4 text-[#4C1D95]" />}
            >
              Visual Abstract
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

          <Button
            variant="secondary"
            size="sm"
            onClick={() => setShowDeleteModal(true)}
            leftIcon={<Trash2 className="w-3.5 h-3.5 text-rose-600" />}
            className="border-rose-200 text-rose-700 hover:bg-rose-50 hover:border-rose-300"
          >
            Delete Workspace
          </Button>
        </div>
      </div>

      {/* Project Description Card */}
      <Card accentBorder="purple" className="p-5 bg-[#FFFFFF] border-[#EDE9FE] shadow-xs">
        <h3 className="text-xs font-bold uppercase tracking-wider text-[#64748B] mb-2">
          Project Overview
        </h3>
        <p className="text-xs sm:text-sm text-[#334155] leading-relaxed">
          {project.description || "No description provided for this project."}
        </p>
      </Card>

      {/* Horizontal Stepper (7 Stages) */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#64748B]">
            Workflow Progress
          </h3>
          <span className="text-xs font-mono text-[#4C1D95] font-bold">
            Stage {currentStageIndex + 1} of {STAGES.length}: {project.workflow_stage_display}
          </span>
        </div>

        {/* Stepper Track */}
        <div className="p-4 sm:p-5 rounded-2xl bg-[#FFFFFF] border border-[#EDE9FE] shadow-xs overflow-x-auto">
          <div className="flex items-center justify-between min-w-[720px] relative">
            {/* Connecting background line */}
            <div className="absolute top-4 left-6 right-6 h-[2px] bg-[#EDE9FE] -z-0" />

            {/* Connecting active progress line */}
            <div
              className="absolute top-4 left-6 h-[2px] bg-gradient-to-r from-[#10B981] via-[#4C1D95] to-[#4C1D95] -z-0 transition-all duration-500"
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
                        ? "bg-[#10B981] text-white border-2 border-[#059669] shadow-xs"
                        : isCurrent
                        ? "bg-[#4C1D95] text-white border-2 border-[#3B0764] shadow-xs animate-pulse"
                        : "bg-[#F8FAFC] text-[#94A3B8] border-2 border-[#CBD5E1]"
                    } ${isSelected ? "ring-2 ring-[#4C1D95] ring-offset-2 ring-offset-white" : ""}`}
                  >
                    {isPast ? <CheckCircle2 className="w-4 h-4" /> : <span>{stg.step}</span>}
                  </div>

                  {/* Stage Label */}
                  <span
                    className={`text-[11px] font-medium mt-2 max-w-[90px] leading-tight transition-colors ${
                      isCurrent
                        ? "text-[#4C1D95] font-bold"
                        : isPast
                        ? "text-[#1E1B4B] font-medium"
                        : "text-[#94A3B8]"
                    }`}
                  >
                    {stg.label}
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
            <Card accentBorder="emerald" className="p-8 bg-[#FFFFFF] shadow-sm border border-[#A7F3D0]">
              <div className="max-w-2xl mx-auto space-y-5 text-center">
                <div className="w-14 h-14 rounded-2xl bg-[#ECFDF5] border border-[#A7F3D0] text-[#059669] flex items-center justify-center mx-auto shadow-xs">
                  <Award className="w-7 h-7" />
                </div>

                <div className="space-y-2">
                  <Badge variant="success" size="md">
                    Discovery Portfolio Complete
                  </Badge>
                  <h2 className="text-xl sm:text-2xl font-bold text-[#1E1B4B] tracking-tight">
                    Research Dossier Ready for Publication & Deployment
                  </h2>
                  <p className="text-xs sm:text-sm text-[#334155] leading-relaxed">
                    All research stages—from literature and gap analysis to falsifiable hypotheses, protocols, and patent novelty checks—have been synthesized and verified.
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                  <Button
                    variant="glow"
                    size="md"
                    isLoading={downloadingReport}
                    onClick={handleDownloadReport}
                    leftIcon={<Download className="w-4 h-4 text-white" />}
                  >
                    Download Dossier (PDF)
                  </Button>
                </div>
              </div>
            </Card>

            <PatentCheckSection
              projectId={project.id}
              projectStage={project.workflow_stage}
              onProjectUpdated={fetchProject}
            />
          </div>
        ) : (
          <div className="space-y-4">
            <Card accentBorder="purple" className="p-8 bg-[#FFFFFF] border border-[#EDE9FE] shadow-xs">
              <div className="flex flex-col items-center justify-center text-center py-6 space-y-4 max-w-md mx-auto">
                <div className="p-4 rounded-2xl bg-[#F5F3FF] text-[#4C1D95] border border-[#DDD6FE] shadow-xs">
                  {activeStageObj.icon}
                </div>

                <div className="space-y-1">
                  <h3 className="text-lg font-bold text-[#1E1B4B]">
                    {activeStageObj.label}
                  </h3>
                  <p className="text-xs text-[#475569] leading-relaxed">
                    {activeStageObj.description}
                  </p>
                </div>

                <div className="pt-2">
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => setSelectedStageTab("KNOWLEDGE_COLLECTION")}
                    rightIcon={<ArrowRight className="w-4 h-4" />}
                  >
                    Proceed to Knowledge Collection
                  </Button>
                </div>
              </div>
            </Card>
          </div>
        )}
      </div>

      {/* Delete Confirmation Modal */}
      {showDeleteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4 animate-fade-in">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-[#EDE9FE] space-y-4 animate-scale-up">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center flex-shrink-0">
                <Trash2 className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h3 className="text-base font-bold text-[#0F172A]">
                  Delete Project Workspace?
                </h3>
                <p className="text-xs text-[#64748B] leading-relaxed">
                  Are you sure you want to permanently delete <strong className="text-[#0F172A]">{project.title}</strong>? All associated research gaps, hypotheses, simulation protocols, patent checks, and startup roadmaps will be permanently removed.
                </p>
              </div>
            </div>

            <div className="p-3 bg-rose-50 rounded-xl border border-rose-200 text-xs text-rose-700 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0 text-rose-600" />
              <span>This action is permanent and cannot be undone.</span>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <Button
                variant="secondary"
                size="sm"
                disabled={deleting}
                onClick={() => setShowDeleteModal(false)}
              >
                Cancel
              </Button>
              <Button
                variant="danger"
                size="sm"
                isLoading={deleting}
                onClick={handleDeleteProject}
                leftIcon={<Trash2 className="w-3.5 h-3.5" />}
              >
                {deleting ? "Deleting Workspace..." : "Delete Permanently"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
