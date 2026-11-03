"use client";

import React, { useEffect, useState, useCallback, useMemo } from "react";
import Link from "next/link";
import {
  Sparkles,
  ArrowRight,
  Plus,
  BookOpen,
  FlaskConical,
  TestTube2,
  Calendar,
  CheckCircle2,
  Clock,
  User as UserIcon,
  RefreshCw,
  FolderOpen,
  SlidersHorizontal,
  FileText,
  Rocket,
  Trash2,
  AlertCircle,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { useAuth } from "@/contexts/AuthContext";
import { fetchApi } from "@/lib/api";
import { DisciplineBadge } from "@/components/common/DisciplineBadge";
import { DISCIPLINE_PRESETS, DisciplineId, DisciplineInfo } from "@/types/discipline";

interface ProjectItem {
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
  const [selectedDiscipline, setSelectedDiscipline] = useState<string>("ALL");
  const [projectToDelete, setProjectToDelete] = useState<ProjectItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const handleDeleteProject = async () => {
    if (!projectToDelete) return;
    setDeleting(true);
    try {
      await fetchApi(`/api/projects/${projectToDelete.id}/`, {
        method: "DELETE",
      });
      setProjects((prev) => prev.filter((p) => p.id !== projectToDelete.id));
      setProjectToDelete(null);
    } catch (err: any) {
      console.error("Failed to delete project:", err);
      alert(err?.detail || "Failed to delete project workspace.");
    } finally {
      setDeleting(false);
    }
  };

  const loadProjects = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await fetchApi<ProjectItem[]>("/api/projects/");
      setProjects(Array.isArray(data) ? data : []);
    } catch (err: any) {
      setError(err?.detail || "Failed to load projects.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProjects();
  }, [loadProjects]);

  // Compute active discipline counts
  const disciplineCounts = useMemo(() => {
    const counts: Record<string, number> = { ALL: projects.length };
    projects.forEach((p) => {
      const d = p.discipline || "GENERAL";
      counts[d] = (counts[d] || 0) + 1;
    });
    return counts;
  }, [projects]);

  // Filter projects based on selected discipline
  const filteredProjects = useMemo(() => {
    if (selectedDiscipline === "ALL") return projects;
    return projects.filter((p) => (p.discipline || "GENERAL") === selectedDiscipline);
  }, [projects, selectedDiscipline]);

  return (
    <div className="space-y-8 animate-fade-in text-[#1E1B4B]">
      {/* Top Banner / Hero */}
      <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 pb-4 border-b border-[#EDE9FE]">
        <div>
          <div className="flex items-center gap-2.5 mb-1">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#1E1B4B] tracking-tight">
              Welcome back, {user?.first_name || user?.username || "Researcher"}
            </h1>
            <Badge variant="primary" size="sm" dot>
              Active Session
            </Badge>
          </div>
          <p className="text-xs sm:text-sm text-[#6B7280]">
            {user?.profile?.role || "Lead Researcher"} • {user?.profile?.organization || "Discovery Lab Network"}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link href="/dashboard/ideas">
            <Button
              variant="primary"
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
              Knowledge Base
            </Button>
          </Link>
          <Link href="/dashboard/patents">
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<FileText className="w-4 h-4" />}
            >
              Patent Radar
            </Button>
          </Link>
        </div>
      </div>

      {/* Top High-Level Metrics Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Metric 1 */}
        <Card accentBorder="blue" hoverEffect className="p-5 bg-[#FFFFFF] border-[#EDE9FE]">
          <div className="flex items-center justify-between text-[#6B7280] mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Active Projects</span>
            <div className="p-2 rounded-lg bg-[#F5F3FF] text-[#4C1D95] border border-[#EDE9FE]">
              <FolderOpen className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-[#1E1B4B] mb-1">{projects.length}</div>
          <div className="flex items-center gap-1.5 text-xs text-[#10B981]">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Multi-discipline active</span>
          </div>
        </Card>

        {/* Metric 2 */}
        <Card accentBorder="blue" hoverEffect className="p-5 bg-[#FFFFFF] border-[#EDE9FE]">
          <div className="flex items-center justify-between text-[#6B7280] mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Indexed Papers</span>
            <div className="p-2 rounded-lg bg-[#F5F3FF] text-[#4C1D95] border border-[#EDE9FE]">
              <BookOpen className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-[#1E1B4B] mb-1">94</div>
          <div className="flex items-center gap-1.5 text-xs text-[#4C1D95]">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Crossref, OpenAlex, arXiv</span>
          </div>
        </Card>

        {/* Metric 3 */}
        <Card accentBorder="blue" hoverEffect className="p-5 bg-[#FFFFFF] border-[#EDE9FE]">
          <div className="flex items-center justify-between text-[#6B7280] mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Hypotheses</span>
            <div className="p-2 rounded-lg bg-[#F5F3FF] text-[#4C1D95] border border-[#EDE9FE]">
              <FlaskConical className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-[#1E1B4B] mb-1">12</div>
          <div className="flex items-center gap-1.5 text-xs text-[#10B981]">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Bayesian updated</span>
          </div>
        </Card>

        {/* Metric 4 */}
        <Card accentBorder="blue" hoverEffect className="p-5 bg-[#FFFFFF] border-[#EDE9FE]">
          <div className="flex items-center justify-between text-[#6B7280] mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Disciplines Covered</span>
            <div className="p-2 rounded-lg bg-[#F5F3FF] text-[#4C1D95] border border-[#EDE9FE]">
              <SlidersHorizontal className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-[#1E1B4B] mb-1">
            {Object.keys(disciplineCounts).filter((k) => k !== "ALL" && disciplineCounts[k] > 0).length || 1}
          </div>
          <div className="flex items-center gap-1.5 text-xs text-[#4C1D95]">
            <Sparkles className="w-3.5 h-3.5" />
            <span>9 Specialized Modes</span>
          </div>
        </Card>
      </div>


      {/* Projects Section */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-[#1E1B4B] tracking-tight">Your Research Initiatives</h2>
            <p className="text-xs text-[#6B7280]">
              Autonomous innovation initiatives across all disciplines and their active workflow stages.
            </p>
          </div>

          <Link href="/dashboard/ideas">
            <Button variant="primary" size="sm" leftIcon={<Plus className="w-4 h-4" />}>
              New Idea
            </Button>
          </Link>
        </div>

        {/* Multi-Discipline Filter Pills */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 pt-1 no-scrollbar">
          <button
            type="button"
            onClick={() => setSelectedDiscipline("ALL")}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
              selectedDiscipline === "ALL"
                ? "bg-[#4C1D95] text-white shadow-xs"
                : "bg-[#FFFFFF] text-[#6B7280] hover:text-[#1E1B4B] border border-[#EDE9FE] hover:bg-[#F5F3FF]"
            }`}
          >
            <span>All Disciplines</span>
            <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${
              selectedDiscipline === "ALL" ? "bg-white/20 text-white" : "bg-[#F5F3FF] text-[#6B7280]"
            }`}>
              {disciplineCounts.ALL || 0}
            </span>
          </button>

          {(Object.entries(DISCIPLINE_PRESETS) as [DisciplineId, DisciplineInfo][]).map(([key, info]) => {
            const count = disciplineCounts[key] || 0;
            const isSelected = selectedDiscipline === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setSelectedDiscipline(key)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
                  isSelected
                    ? "bg-[#4C1D95] text-white shadow-xs"
                    : "bg-[#FFFFFF] text-[#6B7280] hover:text-[#1E1B4B] border border-[#EDE9FE] hover:bg-[#F5F3FF]"
                }`}
              >
                <span>{info.name}</span>
                {count > 0 && (
                  <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                    isSelected ? "bg-white/20 text-white" : "bg-[#F5F3FF] text-[#4C1D95] font-bold"
                  }`}>
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {loading ? (
          <div className="p-12 rounded-2xl bg-[#FFFFFF] border border-[#EDE9FE] flex flex-col items-center justify-center space-y-3">
            <RefreshCw className="w-6 h-6 animate-spin text-[#4C1D95]" />
            <p className="text-xs text-[#6B7280] font-mono">Loading initiatives...</p>
          </div>
        ) : filteredProjects.length === 0 ? (
          /* Empty State */
          <Card accentBorder="blue" className="p-12 bg-[#FFFFFF] border-[#EDE9FE] text-center">
            <div className="max-w-md mx-auto space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-[#F5F3FF] text-[#4C1D95] border border-[#EDE9FE] flex items-center justify-center mx-auto shadow-xs">
                <FolderOpen className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-[#1E1B4B]">
                {selectedDiscipline === "ALL" ? "No research projects yet" : "No projects in this discipline"}
              </h3>
              <p className="text-xs text-[#6B7280] leading-relaxed">
                {selectedDiscipline === "ALL"
                  ? "Create your first research idea to launch the automated discovery workflow."
                  : `Start a new initiative under ${DISCIPLINE_PRESETS[selectedDiscipline as DisciplineId]?.name || "this discipline"}.`}
              </p>
              <Link href="/dashboard/ideas">
                <Button variant="primary" size="md" rightIcon={<ArrowRight className="w-4 h-4" />}>
                  Create your first research idea
                </Button>
              </Link>
            </div>
          </Card>
        ) : (
          /* Projects Grid Cards */
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredProjects.map((proj) => {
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
                    className="p-5 h-full flex flex-col justify-between bg-[#FFFFFF] border-[#EDE9FE] group-hover:border-[#DDD6FE]"
                  >
                    <div className="space-y-3">
                      {/* Top Badges & Direct Delete */}
                      <div className="flex flex-wrap items-center justify-between gap-1.5">
                        <DisciplineBadge discipline={proj.discipline} size="sm" />
                        <div className="flex items-center gap-1.5">
                          <span className="text-[11px] font-mono text-[#4C1D95] font-semibold">
                            Stage {stepNumber} ({progressPct}%)
                          </span>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              setProjectToDelete(proj);
                            }}
                            title="Delete Workspace"
                            className="p-1 rounded-lg text-[#94A3B8] hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {/* Project Title */}
                      <h3 className="font-bold text-base text-[#1E1B4B] group-hover:text-[#4C1D95] transition-colors leading-snug">
                        {proj.title}
                      </h3>

                      {/* Description snippet */}
                      <p className="text-xs text-[#6B7280] line-clamp-2 leading-relaxed">
                        {proj.description || "No description provided."}
                      </p>
                    </div>

                    {/* Footer */}
                    <div className="pt-4 mt-4 border-t border-[#EDE9FE] flex items-center justify-between text-xs text-[#6B7280]">
                      <span className="flex items-center gap-1.5 font-mono text-[11px]">
                        <Calendar className="w-3.5 h-3.5 text-[#6B7280]" />
                        <span>{new Date(proj.created_at).toLocaleDateString()}</span>
                      </span>

                      <span className="text-[#4C1D95] group-hover:translate-x-1 transition-transform flex items-center gap-1 text-xs font-semibold">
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
      {/* Delete Confirmation Modal */}
      {projectToDelete && (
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
                  Are you sure you want to permanently delete <strong className="text-[#0F172A]">{projectToDelete.title}</strong>? All associated literature papers, research gaps, hypotheses, simulation protocols, patent checks, and startup roadmaps will be removed.
                </p>
              </div>
            </div>

            <div className="p-3 bg-rose-50 rounded-xl border border-rose-200 text-xs text-rose-700 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0 text-rose-600" />
              <span>This action cannot be undone.</span>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <Button
                variant="secondary"
                size="sm"
                disabled={deleting}
                onClick={() => setProjectToDelete(null)}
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
                {deleting ? "Deleting..." : "Delete Permanently"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
