"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  FolderOpen,
  Plus,
  Search,
  Calendar,
  ArrowRight,
  Trash2,
  AlertCircle,
  RefreshCw,
  Layers,
  Sparkles,
  ExternalLink,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Input } from "@/components/ui/Input";
import { fetchApi } from "@/lib/api";
import { DisciplineBadge } from "@/components/common/DisciplineBadge";

interface ProjectItem {
  id: string;
  title: string;
  description: string;
  discipline?: string;
  workflow_stage: string;
  workflow_stage_display?: string;
  owner_username?: string;
  created_at: string;
  updated_at?: string;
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

export default function ProjectWorkspacesPage() {
  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedDiscipline, setSelectedDiscipline] = useState<string>("ALL");

  // Delete State
  const [projectToDelete, setProjectToDelete] = useState<ProjectItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadProjects = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchApi<any>("/api/projects/");
      const list: ProjectItem[] = Array.isArray(data) ? data : data?.results || [];
      setProjects(list);
    } catch (err: any) {
      console.error("Failed to load projects", err);
      setError(err?.detail || "Failed to load project workspaces.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProjects();
  }, []);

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

  const filteredProjects = projects.filter((p) => {
    const matchesSearch =
      searchTerm === "" ||
      p.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (p.description && p.description.toLowerCase().includes(searchTerm.toLowerCase()));

    const matchesDiscipline =
      selectedDiscipline === "ALL" || p.discipline === selectedDiscipline;

    return matchesSearch && matchesDiscipline;
  });

  const uniqueDisciplines = Array.from(
    new Set(projects.map((p) => p.discipline).filter(Boolean))
  ) as string[];

  return (
    <div className="space-y-6 animate-fade-in pb-16">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-3 border-b border-[#EDE9FE]">
        <div>
          <div className="flex items-center gap-2">
            <Badge variant="primary" size="sm">
              Workspaces Hub
            </Badge>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#F5F3FF] text-[#4C1D95] border border-[#DDD6FE] font-bold">
              {projects.length} Active {projects.length === 1 ? "Initiative" : "Initiatives"}
            </span>
          </div>
          <h1 className="text-2xl font-bold text-[#0F172A] tracking-tight flex items-center gap-2 mt-1">
            <FolderOpen className="w-6 h-6 text-[#4C1D95]" />
            Research Project Workspaces
          </h1>
          <p className="text-xs sm:text-sm text-[#475569]">
            Access and manage your end-to-end scientific discovery workspaces, active pipelines, and experimental lineages.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Button
            variant="secondary"
            size="sm"
            onClick={loadProjects}
            leftIcon={<RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />}
          >
            Refresh
          </Button>

          <Link href="/dashboard/ideas">
            <Button variant="primary" size="sm" leftIcon={<Plus className="w-4 h-4" />}>
              New Research Idea
            </Button>
          </Link>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        {/* Discipline Filters */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs no-scrollbar">
          <button
            onClick={() => setSelectedDiscipline("ALL")}
            className={`px-3 py-1.5 rounded-full font-semibold transition-all cursor-pointer whitespace-nowrap ${
              selectedDiscipline === "ALL"
                ? "bg-[#4C1D95] text-white shadow-xs"
                : "bg-white text-[#475569] border border-[#CBD5E1] hover:text-[#0F172A]"
            }`}
          >
            All Workspaces ({projects.length})
          </button>
          {uniqueDisciplines.map((d) => (
            <button
              key={d}
              onClick={() => setSelectedDiscipline(d)}
              className={`px-3 py-1.5 rounded-full font-semibold transition-all cursor-pointer whitespace-nowrap ${
                selectedDiscipline === d
                  ? "bg-[#4C1D95] text-white shadow-xs"
                  : "bg-white text-[#475569] border border-[#CBD5E1] hover:text-[#0F172A]"
              }`}
            >
              {d.replace(/_/g, " ")} ({projects.filter((p) => p.discipline === d).length})
            </button>
          ))}
        </div>

        {/* Search */}
        <div className="max-w-xs w-full">
          <Input
            placeholder="Search workspaces..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            leftIcon={<Search className="w-4 h-4 text-[#64748B]" />}
          />
        </div>
      </div>

      {/* Main Content / Grid */}
      {loading ? (
        <div className="min-h-[300px] flex flex-col items-center justify-center space-y-3 bg-white rounded-2xl border border-[#CBD5E1]">
          <RefreshCw className="w-6 h-6 animate-spin text-[#4C1D95]" />
          <p className="text-xs text-[#64748B] font-mono">Loading project workspaces...</p>
        </div>
      ) : error ? (
        <div className="p-6 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-3">
          <AlertCircle className="w-5 h-5 flex-shrink-0 text-rose-600" />
          <span>{error}</span>
        </div>
      ) : filteredProjects.length === 0 ? (
        <Card accentBorder="purple" className="p-12 text-center bg-white border-dashed border-[#CBD5E1]">
          <div className="max-w-md mx-auto space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-[#F5F3FF] text-[#4C1D95] border border-[#DDD6FE] flex items-center justify-center mx-auto">
              <FolderOpen className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-[#0F172A]">No Workspaces Found</h3>
            <p className="text-xs text-[#64748B]">
              {searchTerm || selectedDiscipline !== "ALL"
                ? "No research projects match your current filters. Try clearing search or discipline filters."
                : "You don't have any research initiatives yet. Launch your first project with New Idea."}
            </p>
            <Link href="/dashboard/ideas">
              <Button variant="primary" size="sm" leftIcon={<Plus className="w-4 h-4" />}>
                Create Research Idea
              </Button>
            </Link>
          </div>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredProjects.map((proj) => {
            const stageIdx = STAGE_ORDER.indexOf(proj.workflow_stage);
            const stepNumber = stageIdx >= 0 ? stageIdx + 1 : 1;
            const progressPct = Math.round((stepNumber / STAGE_ORDER.length) * 100);

            return (
              <Card
                key={proj.id}
                accentBorder="purple"
                hoverEffect
                className="p-5 bg-white border-[#EDE9FE] shadow-xs flex flex-col justify-between transition-all"
              >
                <div className="space-y-3">
                  {/* Top Badges & Delete Button */}
                  <div className="flex items-center justify-between gap-2">
                    <DisciplineBadge discipline={proj.discipline} size="sm" />

                    <div className="flex items-center gap-1.5">
                      <span className="text-[10px] font-mono font-bold text-[#4C1D95] bg-[#F5F3FF] border border-[#DDD6FE] px-2 py-0.5 rounded-full">
                        Stage {stepNumber} of 7 ({progressPct}%)
                      </span>
                      <button
                        type="button"
                        onClick={() => setProjectToDelete(proj)}
                        title="Delete Workspace"
                        className="p-1 rounded-lg text-[#94A3B8] hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Title */}
                  <Link href={`/dashboard/projects/${proj.id}`} className="block group">
                    <h3 className="font-bold text-base text-[#0F172A] group-hover:text-[#4C1D95] transition-colors leading-snug line-clamp-2">
                      {proj.title}
                    </h3>
                  </Link>

                  {/* Description */}
                  <p className="text-xs text-[#475569] line-clamp-2 leading-relaxed">
                    {proj.description || "No project overview provided."}
                  </p>
                </div>

                {/* Footer with Actions */}
                <div className="pt-4 mt-4 border-t border-[#F1F5F9] flex items-center justify-between text-xs">
                  <span className="flex items-center gap-1 text-[11px] font-mono text-[#64748B]">
                    <Calendar className="w-3.5 h-3.5 text-[#94A3B8]" />
                    <span>{new Date(proj.created_at).toLocaleDateString()}</span>
                  </span>

                  <div className="flex items-center gap-2">
                    <Link href={`/dashboard/projects/${proj.id}`}>
                      <Button variant="primary" size="sm" rightIcon={<ArrowRight className="w-3.5 h-3.5" />}>
                        Open Workspace
                      </Button>
                    </Link>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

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
