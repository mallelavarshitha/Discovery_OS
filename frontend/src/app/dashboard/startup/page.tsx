"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  Rocket,
  Plus,
  RefreshCw,
  Building2,
  ArrowLeft,
  Search,
  Sparkles,
  Calendar,
  AlertTriangle,
  FileText,
  DollarSign,
  TrendingUp,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { fetchApi } from "@/lib/api";
import { StartupPlanData, SavedStartupPlan } from "@/types/startup";
import { StartupPlanCanvas } from "@/components/startup/StartupPlanCanvas";

interface ProjectOption {
  id: string;
  title: string;
  description: string;
  discipline_display?: string;
}

export default function StartupStudioPage() {
  const [projects, setProjects] = useState<ProjectOption[]>([]);
  const [savedPlans, setSavedPlans] = useState<SavedStartupPlan[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<string>("");
  const [ideaTitle, setIdeaTitle] = useState("");
  const [ideaDescription, setIdeaDescription] = useState("");
  const [targetIndustry, setTargetIndustry] = useState("");
  const [loading, setLoading] = useState(false);
  const [loadingSaved, setLoadingSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activePlan, setActivePlan] = useState<StartupPlanData | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Load existing projects for auto-fill
  const loadProjects = useCallback(async () => {
    try {
      const data = await fetchApi<ProjectOption[]>("/api/projects/");
      if (Array.isArray(data)) {
        setProjects(data);
      }
    } catch (e) {
      console.warn("Could not load projects for auto-fill", e);
    }
  }, []);

  // Load saved startup plans
  const loadSavedPlans = useCallback(async () => {
    setLoadingSaved(true);
    try {
      const data = await fetchApi<SavedStartupPlan[]>("/api/projects/startup-plans/");
      if (Array.isArray(data)) {
        setSavedPlans(data);
      }
    } catch (e) {
      console.warn("Could not load saved plans", e);
    } finally {
      setLoadingSaved(false);
    }
  }, []);

  const handleDeletePlan = async (e: React.MouseEvent, planId: string, name: string) => {
    e.stopPropagation();
    if (!confirm(`Are you sure you want to delete the venture blueprint for "${name}"?`)) {
      return;
    }
    setDeletingId(planId);
    try {
      await fetchApi(`/api/projects/startup-plans/${planId}/`, {
        method: "DELETE",
      });
      setSavedPlans((prev) => prev.filter((p) => p.id !== planId));
      if (activePlan?.startup_name === name) {
        setActivePlan(null);
      }
    } catch (err) {
      console.error("Failed to delete startup plan", err);
      alert("Could not delete startup plan. Please try again.");
    } finally {
      setDeletingId(null);
    }
  };

  useEffect(() => {
    loadProjects();
    loadSavedPlans();
  }, [loadProjects, loadSavedPlans]);

  // When project selected, auto-fill fields
  const handleSelectProject = (projId: string) => {
    setSelectedProjectId(projId);
    if (!projId) return;
    const found = projects.find((p) => p.id === projId);
    if (found) {
      setIdeaTitle(found.title);
      setIdeaDescription(found.description);
    }
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ideaTitle.trim()) {
      setError("Please provide an invention title or research concept.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const data = await fetchApi<StartupPlanData>("/api/projects/startup-plans/generate/", {
        method: "POST",
        body: JSON.stringify({
          idea_title: ideaTitle.trim(),
          idea_description: ideaDescription.trim(),
          target_industry: targetIndustry.trim() || undefined,
          project_id: selectedProjectId || undefined,
          save_plan: true,
        }),
      });
      setActivePlan(data);
      loadSavedPlans();
    } catch (err: any) {
      console.error("Venture generation error", err);
      setError(err?.detail || err?.error || "Failed to generate venture blueprint.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8 animate-fade-in text-[#0F172A] pb-12">
      {/* Top Breadcrumb & Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-[#EDE9FE]">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs text-[#64748B] font-mono">
            <Link href="/dashboard" className="hover:text-[#1E1B4B] transition-colors font-medium">
              Dashboard
            </Link>
            <span>/</span>
            <span className="text-[#1E1B4B] font-semibold">Startup Studio</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#1E1B4B] tracking-tight flex items-center gap-2.5">
            <Rocket className="w-7 h-7 text-[#4C1D95]" />
            <span>DeepTech Startup &amp; Venture Studio</span>
          </h1>
          <p className="text-xs sm:text-sm text-[#475569]">
            Translate laboratory discoveries and research concepts into actionable commercial ventures, market sizing, and TRL roadmaps.
          </p>
        </div>

        <Link href="/dashboard">
          <Button variant="secondary" size="sm" leftIcon={<ArrowLeft className="w-4 h-4" />}>
            Dashboard
          </Button>
        </Link>
      </div>

      {/* Generator Card */}
      <Card accentBorder="purple" className="p-6 bg-white border border-[#DDD6FE] shadow-sm space-y-4">
        <div className="flex items-center justify-between border-b border-[#F1F5F9] pb-3">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-[#F5F3FF] border border-[#DDD6FE] text-[#4C1D95]">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#0F172A]">Synthesize Commercial Spinout Blueprint</h2>
              <p className="text-xs text-[#64748B]">
                Enter an invention from scratch or select one of your existing DiscoveryOS projects.
              </p>
            </div>
          </div>
        </div>

        <form onSubmit={handleGenerate} className="space-y-4">
          {projects.length > 0 && (
            <div>
              <label className="block text-xs font-bold text-[#1E293B] mb-1">
                Auto-fill from Your Existing DiscoveryOS Project (Optional)
              </label>
              <select
                value={selectedProjectId}
                onChange={(e) => handleSelectProject(e.target.value)}
                className="w-full text-xs sm:text-sm px-3.5 py-2.5 rounded-lg border border-[#CBD5E1] bg-white text-[#0F172A] focus:outline-hidden focus:ring-2 focus:ring-[#7C3AED] transition-all"
              >
                <option value="">-- Choose a Project to Import Context --</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title} {p.discipline_display ? `(${p.discipline_display})` : ""}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-[#1E293B] mb-1">
                Invention / Core Technology Title <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={ideaTitle}
                onChange={(e) => setIdeaTitle(e.target.value)}
                placeholder="e.g. Piezoelectric Vibration Harvester for Industrial Sensors"
                className="w-full text-xs sm:text-sm px-3.5 py-2.5 rounded-lg border border-[#CBD5E1] bg-white text-[#0F172A] placeholder-[#94A3B8] focus:outline-hidden focus:ring-2 focus:ring-[#7C3AED] transition-all"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#1E293B] mb-1">
                Target Industry / Sector (Optional)
              </label>
              <input
                type="text"
                value={targetIndustry}
                onChange={(e) => setTargetIndustry(e.target.value)}
                placeholder="e.g. Industrial IoT & Clean Energy"
                className="w-full text-xs sm:text-sm px-3.5 py-2.5 rounded-lg border border-[#CBD5E1] bg-white text-[#0F172A] placeholder-[#94A3B8] focus:outline-hidden focus:ring-2 focus:ring-[#7C3AED] transition-all"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#1E293B] mb-1">
              Technical Mechanism &amp; Proposed Solution (Optional)
            </label>
            <textarea
              rows={3}
              value={ideaDescription}
              onChange={(e) => setIdeaDescription(e.target.value)}
              placeholder="Describe key technical advantages, architectures, physical mechanism, or intended operational outcomes..."
              className="w-full text-xs sm:text-sm px-3.5 py-2.5 rounded-lg border border-[#CBD5E1] bg-white text-[#0F172A] placeholder-[#94A3B8] focus:outline-hidden focus:ring-2 focus:ring-[#7C3AED] transition-all font-sans"
            />
          </div>

          {error && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex items-center justify-between pt-2">
            <span className="text-xs text-[#64748B] flex items-center gap-1.5 font-medium">
              <Sparkles className="w-4 h-4 text-[#4C1D95]" />
              Generates TAM/SAM/SOM, ICP, unit economics, TRL &amp; 18-month seed milestones
            </span>
            <Button
              type="submit"
              variant="primary"
              size="md"
              disabled={loading || !ideaTitle.trim()}
              leftIcon={
                loading ? (
                  <RefreshCw className="w-4 h-4 animate-spin" />
                ) : (
                  <Rocket className="w-4 h-4 text-amber-300" />
                )
              }
            >
              {loading ? "Synthesizing Venture Roadmap..." : "Generate Startup Plan"}
            </Button>
          </div>
        </form>
      </Card>

      {/* Render Active Generated Canvas */}
      {activePlan && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-[#1E1B4B]">Generated Venture Canvas</h2>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setActivePlan(null)}
              className="text-xs text-[#64748B]"
            >
              Close Canvas
            </Button>
          </div>
          <StartupPlanCanvas plan={activePlan} onReset={() => setActivePlan(null)} />
        </div>
      )}

      {/* Saved Startup Plans Portfolio */}
      <div className="space-y-4 pt-4">
        <div className="flex items-center justify-between pb-1 border-b border-[#EDE9FE]">
          <div>
            <h3 className="text-base font-bold text-[#1E1B4B]">Your Venture Portfolio</h3>
            <p className="text-xs text-[#64748B]">Previously generated commercialization blueprints.</p>
          </div>
          <span className="text-xs font-mono text-[#4C1D95] font-semibold">
            {savedPlans.length} Ventures
          </span>
        </div>

        {loadingSaved ? (
          <div className="p-8 text-center text-xs text-[#64748B] font-mono">
            <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-[#4C1D95]" />
            Loading saved plans...
          </div>
        ) : savedPlans.length === 0 ? (
          <div className="p-8 rounded-xl bg-white border border-dashed border-[#CBD5E1] text-center text-xs text-[#64748B]">
            No startup blueprints saved yet. Formulate your first invention above to generate a commercialization plan.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {savedPlans.map((plan) => (
              <Card
                key={plan.id}
                accentBorder="purple"
                hoverEffect
                className="p-5 bg-white border border-[#DDD6FE] flex flex-col justify-between space-y-3 cursor-pointer"
                onClick={() => setActivePlan(plan.plan_data)}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-2xs font-mono font-bold px-2 py-0.5 rounded-full bg-[#F5F3FF] text-[#4C1D95]">
                      {plan.target_industry || "DeepTech"}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <span className="text-2xs font-mono text-[#64748B]">
                        {new Date(plan.created_at).toLocaleDateString()}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => handleDeletePlan(e, plan.id, plan.startup_name)}
                        disabled={deletingId === plan.id}
                        title="Delete blueprint"
                        className="p-1 rounded-md text-[#94A3B8] hover:text-red-600 hover:bg-red-50 transition-colors"
                      >
                        {deletingId === plan.id ? (
                          <RefreshCw className="w-3.5 h-3.5 animate-spin text-red-600" />
                        ) : (
                          <Trash2 className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  </div>

                  <h4 className="font-bold text-sm text-[#0F172A] hover:text-[#4C1D95] transition-colors">
                    {plan.startup_name}
                  </h4>

                  <p className="text-2xs text-[#475569] line-clamp-2 leading-relaxed">
                    {plan.tagline || plan.idea_title}
                  </p>
                </div>

                <div className="pt-2 border-t border-[#F1F5F9] flex items-center justify-between text-2xs text-[#4C1D95] font-semibold">
                  <span>View Canvas</span>
                  <Rocket className="w-3 h-3 text-amber-500" />
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
