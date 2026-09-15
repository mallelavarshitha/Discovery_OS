"use client";

import React, { useEffect, useState, useCallback } from "react";
import {
  Lightbulb,
  Sparkles,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  FlaskConical,
  Scale,
  ShieldAlert,
  Flame,
  CheckSquare,
  Square,
  ArrowRight,
  HelpCircle,
  TrendingUp,
  Target,
  ExternalLink,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { fetchApi } from "@/lib/api";

export interface Hypothesis {
  id: string;
  project: string;
  gap: string;
  gap_title: string;
  gap_type: string;
  gap_type_display: string;
  gap_impact_score: number;
  hypothesis_text: string;
  rationale: string;
  testability: "HIGH" | "MEDIUM" | "LOW";
  testability_display: string;
  confidence_score: number;
  falsification_criteria: string;
  is_selected: boolean;
  created_at: string;
}

export interface ResearchGap {
  id: string;
  gap_title: string;
  description: string;
  gap_type: string;
  gap_type_display: string;
  confidence: string;
  impact_score: number;
  suggested_direction?: string;
}

export interface HypothesisStatus {
  status: "PENDING" | "RUNNING" | "COMPLETED" | "FAILED";
  workflow_stage: string;
  workflow_stage_display: string;
  hypotheses_count: number;
  selected_count: number;
  started_at?: string;
  completed_at?: string;
}

interface HypothesisGenerationSectionProps {
  projectId: string;
  projectStage: string;
  onProjectUpdated?: () => void;
  onNavigateToExperiments?: () => void;
}

export function HypothesisGenerationSection({
  projectId,
  projectStage,
  onProjectUpdated,
  onNavigateToExperiments,
}: HypothesisGenerationSectionProps) {
  const [hypotheses, setHypotheses] = useState<Hypothesis[]>([]);
  const [gaps, setGaps] = useState<ResearchGap[]>([]);
  const [statusData, setStatusData] = useState<HypothesisStatus | null>(null);
  const [loading, setLoading] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatingGapId, setGeneratingGapId] = useState<string | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showExperimentModal, setShowExperimentModal] = useState<string | null>(null);

  // Fetch Hypotheses
  const fetchHypotheses = useCallback(async () => {
    if (!projectId) return;
    try {
      const data = await fetchApi<Hypothesis[]>(`/api/projects/${projectId}/hypotheses/`);
      setHypotheses(data);
    } catch (err: any) {
      console.error("Failed to load hypotheses", err);
    }
  }, [projectId]);

  // Fetch Gaps
  const fetchGaps = useCallback(async () => {
    if (!projectId) return;
    try {
      const data = await fetchApi<ResearchGap[]>(`/api/projects/${projectId}/gaps/`);
      setGaps(data);
    } catch (err: any) {
      console.error("Failed to load gaps", err);
    }
  }, [projectId]);

  // Fetch Status
  const fetchStatus = useCallback(async () => {
    if (!projectId) return null;
    try {
      const data = await fetchApi<HypothesisStatus>(`/api/projects/${projectId}/hypotheses-status/`);
      setStatusData(data);
      return data;
    } catch (err: any) {
      console.error("Failed to check hypothesis status", err);
      return null;
    }
  }, [projectId]);

  // Initial load
  useEffect(() => {
    let isMounted = true;
    const load = async () => {
      setLoading(true);
      await fetchGaps();
      const st = await fetchStatus();
      if (!isMounted) return;
      if (st && st.status === "RUNNING") {
        setIsGenerating(true);
      }
      await fetchHypotheses();
      setLoading(false);
    };
    load();
    return () => {
      isMounted = false;
    };
  }, [fetchStatus, fetchGaps, fetchHypotheses]);

  // Polling when generating
  useEffect(() => {
    if (!isGenerating) return;

    const interval = setInterval(async () => {
      const st = await fetchStatus();
      if (st) {
        if (st.status === "COMPLETED") {
          setIsGenerating(false);
          setGeneratingGapId(null);
          await fetchHypotheses();
          if (onProjectUpdated) {
            onProjectUpdated();
          }
        } else if (st.status === "FAILED") {
          setIsGenerating(false);
          setGeneratingGapId(null);
          setError("Hypothesis generation failed. Please check research gaps and retry.");
        }
      }
    }, 1500);

    return () => clearInterval(interval);
  }, [isGenerating, fetchStatus, fetchHypotheses, onProjectUpdated]);

  const handleGenerateAll = async () => {
    setError(null);
    setIsGenerating(true);
    setGeneratingGapId(null);
    try {
      await fetchApi(`/api/projects/${projectId}/generate-hypotheses/`, {
        method: "POST",
        body: JSON.stringify({}),
      });
      await fetchStatus();
    } catch (err: any) {
      setError(err?.detail || "Failed to trigger hypothesis generation.");
      setIsGenerating(false);
    }
  };

  const handleGenerateForGap = async (gapId: string) => {
    setError(null);
    setIsGenerating(true);
    setGeneratingGapId(gapId);
    try {
      await fetchApi(`/api/projects/${projectId}/generate-hypotheses/`, {
        method: "POST",
        body: JSON.stringify({ gap_ids: [gapId] }),
      });
      await fetchStatus();
    } catch (err: any) {
      setError(err?.detail || "Failed to generate hypotheses for this gap.");
      setIsGenerating(false);
      setGeneratingGapId(null);
    }
  };

  const handleToggleSelection = async (hypothesisId: string) => {
    setTogglingId(hypothesisId);
    try {
      const res = await fetchApi<{ id: string; is_selected: boolean }>(
        `/api/projects/${projectId}/toggle-hypothesis/`,
        {
          method: "POST",
          body: JSON.stringify({ hypothesis_id: hypothesisId }),
        }
      );
      setHypotheses((prev) =>
        prev.map((h) => (h.id === hypothesisId ? { ...h, is_selected: res.is_selected } : h))
      );
      await fetchStatus();
    } catch (err: any) {
      console.error("Failed to toggle hypothesis selection", err);
    } finally {
      setTogglingId(null);
    }
  };

  const getTestabilityBadge = (testability: string) => {
    switch (testability) {
      case "HIGH":
        return (
          <span className="text-[11px] font-mono text-emerald-300 bg-emerald-950/80 border border-emerald-800/60 px-2.5 py-0.5 rounded-full flex items-center gap-1">
            <Target className="w-3 h-3 text-emerald-400" />
            High Testability
          </span>
        );
      case "MEDIUM":
        return (
          <span className="text-[11px] font-mono text-amber-300 bg-amber-950/80 border border-amber-800/60 px-2.5 py-0.5 rounded-full flex items-center gap-1">
            <TrendingUp className="w-3 h-3 text-amber-400" />
            Medium Testability
          </span>
        );
      default:
        return (
          <span className="text-[11px] font-mono text-slate-300 bg-slate-900 border border-slate-700 px-2.5 py-0.5 rounded-full flex items-center gap-1">
            <HelpCircle className="w-3 h-3 text-slate-400" />
            Low Testability
          </span>
        );
    }
  };

  const selectedCount = hypotheses.filter((h) => h.is_selected).length;

  return (
    <div className="space-y-6">
      {/* Top Banner / Agent Control */}
      <Card accentBorder="blue" className="p-6 bg-navy-900/90 shadow-xl backdrop-blur-md">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <Badge variant="primary" size="sm" dot={isGenerating}>
                {isGenerating ? "AI Hypothesis Reasoning In Progress" : "Hypothesis Generation Agent"}
              </Badge>
              {statusData?.completed_at && !isGenerating && (
                <span className="text-[11px] font-mono text-emerald-400 flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Formulated {new Date(statusData.completed_at).toLocaleDateString()}
                </span>
              )}
            </div>
            <h2 className="text-xl font-bold text-white tracking-tight flex items-center gap-2">
              <Lightbulb className="w-5 h-5 text-electric-400" />
              Falsifiable Scientific Hypothesis Formulation
            </h2>
            <p className="text-xs text-slate-300 max-w-2xl leading-relaxed">
              Synthesizes quantitative, testable propositions chained directly to identified research gaps. Each hypothesis includes explicit falsification thresholds and selective curation for Experiment Design.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Quick Metrics */}
            <div className="flex items-center gap-3 text-xs font-mono bg-navy-950/80 px-3.5 py-2 rounded-xl border border-slate-800">
              <div className="text-center px-1">
                <span className="text-slate-500 block text-[10px] uppercase">Gaps</span>
                <span className="text-amber-400 font-bold text-sm">{gaps.length}</span>
              </div>
              <div className="h-6 w-px bg-slate-800" />
              <div className="text-center px-1">
                <span className="text-slate-500 block text-[10px] uppercase">Hypotheses</span>
                <span className="text-electric-400 font-bold text-sm">{hypotheses.length}</span>
              </div>
              <div className="h-6 w-px bg-slate-800" />
              <div className="text-center px-1">
                <span className="text-slate-500 block text-[10px] uppercase">Selected</span>
                <span className="text-emerald-400 font-bold text-sm">{selectedCount}</span>
              </div>
            </div>

            <Button
              variant="glow"
              size="md"
              isLoading={isGenerating && !generatingGapId}
              onClick={handleGenerateAll}
              leftIcon={<Sparkles className={`w-4 h-4 ${isGenerating ? "animate-spin" : ""}`} />}
            >
              {hypotheses.length === 0 ? "Generate All Hypotheses" : "Regenerate All"}
            </Button>
          </div>
        </div>

        {/* Live Running Banner */}
        {isGenerating && (
          <div className="mt-5 p-4 rounded-xl bg-electric-950/30 border border-electric-800/50 animate-pulse space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-electric-300 flex items-center gap-2">
                <RefreshCw className="w-3.5 h-3.5 animate-spin text-electric-400" />
                Formulating quantitative mechanisms and falsification criteria...
              </span>
              <span className="font-mono text-electric-400">Chaining off grounded gaps</span>
            </div>
          </div>
        )}

        {error && (
          <div className="mt-4 p-3 rounded-lg bg-rose-950/80 border border-rose-800 text-rose-300 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-400 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}
      </Card>

      {/* Empty State when no hypotheses generated yet */}
      {hypotheses.length === 0 && !isGenerating && !loading && (
        <Card accentBorder="blue" className="p-12 text-center bg-navy-900/60 border-dashed border-slate-800">
          <div className="max-w-md mx-auto space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-electric-600/20 text-electric-400 border border-electric-500/30 flex items-center justify-center mx-auto shadow-glow-sm">
              <Lightbulb className="w-7 h-7" />
            </div>
            <div className="space-y-1">
              <h3 className="text-lg font-bold text-white">No Hypotheses Formulated Yet</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                {gaps.length > 0
                  ? `You have ${gaps.length} identified research gaps ready to be transformed into testable hypotheses.`
                  : "Please complete Phase 5 (Gap Analysis) first to discover grounded research gaps."}
              </p>
            </div>
            {gaps.length > 0 && (
              <Button
                variant="glow"
                size="lg"
                onClick={handleGenerateAll}
                leftIcon={<Sparkles className="w-4 h-4" />}
              >
                Formulate Testable Hypotheses
              </Button>
            )}
          </div>
        </Card>
      )}

      {/* Grouped View: Gaps with Nested Hypotheses */}
      {gaps.length > 0 && (
        <div className="space-y-6">
          <div className="flex items-center justify-between pb-1">
            <div className="flex items-center gap-2 text-xs text-slate-400 font-mono">
              <span>{gaps.length} Research Gaps</span>
              <span>•</span>
              <span className="text-electric-400">{hypotheses.length} Formulated Hypotheses</span>
              <span>•</span>
              <span className="text-emerald-400">{selectedCount} Selected for Experimentation</span>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6">
            {gaps.map((gap, gapIdx) => {
              const gapHypotheses = hypotheses.filter((h) => h.gap === gap.id);
              const isThisGapGenerating = isGenerating && generatingGapId === gap.id;

              return (
                <div
                  key={gap.id}
                  className="rounded-2xl bg-navy-900/90 border border-slate-800 overflow-hidden shadow-xl"
                >
                  {/* Gap Header */}
                  <div className="p-5 bg-navy-950/90 border-b border-slate-800/80 flex flex-col md:flex-row items-start md:items-center justify-between gap-3">
                    <div className="space-y-1.5 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-mono font-bold text-slate-400 bg-navy-900 px-2 py-0.5 rounded-md border border-slate-800">
                          GAP #{gapIdx + 1}
                        </span>
                        <span className="text-[11px] font-mono text-cyan-300 bg-cyan-950/80 border border-cyan-800/60 px-2 py-0.5 rounded-full">
                          {gap.gap_type_display || gap.gap_type}
                        </span>
                        <span className="text-xs font-mono text-amber-300 bg-amber-950/60 border border-amber-800/50 px-2 py-0.5 rounded-full flex items-center gap-1">
                          <Flame className="w-3 h-3 text-amber-400" />
                          Impact: {gap.impact_score}/10
                        </span>
                      </div>

                      <h3 className="text-base font-bold text-white leading-snug">
                        {gap.gap_title}
                      </h3>
                      <p className="text-xs text-slate-300 line-clamp-2 leading-relaxed">
                        {gap.description}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 flex-shrink-0">
                      <Button
                        variant="secondary"
                        size="sm"
                        isLoading={isThisGapGenerating}
                        onClick={() => handleGenerateForGap(gap.id)}
                        leftIcon={<Sparkles className="w-3.5 h-3.5 text-electric-400" />}
                      >
                        {gapHypotheses.length === 0 ? "Generate Hypotheses" : "Regenerate"}
                      </Button>
                    </div>
                  </div>

                  {/* Nested Hypotheses List */}
                  <div className="p-5 space-y-4 bg-navy-900/40">
                    {gapHypotheses.length === 0 ? (
                      <div className="py-6 text-center text-xs text-slate-500 font-mono border border-dashed border-slate-800/80 rounded-xl bg-navy-950/30">
                        No hypotheses formulated for this gap yet. Click "Generate Hypotheses" above.
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 gap-4">
                        {gapHypotheses.map((hypo, hIdx) => {
                          const isToggling = togglingId === hypo.id;

                          return (
                            <div
                              key={hypo.id}
                              className={`p-5 rounded-xl border transition-all relative overflow-hidden ${
                                hypo.is_selected
                                  ? "bg-navy-950/90 border-electric-600/40 shadow-glow-sm"
                                  : "bg-navy-950/40 border-slate-800/60 opacity-70 hover:opacity-100"
                              }`}
                            >
                              {/* Selection Indicator Left Stripe */}
                              <div
                                className={`absolute left-0 top-0 bottom-0 w-1 ${
                                  hypo.is_selected ? "bg-electric-400" : "bg-slate-700"
                                }`}
                              />

                              <div className="space-y-3.5 pl-1.5">
                                {/* Top Controls & Badges */}
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className="text-[11px] font-mono text-electric-400 font-bold bg-electric-950/80 border border-electric-800/60 px-2 py-0.5 rounded-md">
                                      HYPOTHESIS #{gapIdx + 1}.{hIdx + 1}
                                    </span>
                                    {getTestabilityBadge(hypo.testability)}
                                    <span className="text-[11px] font-mono text-slate-400 bg-slate-900 px-2 py-0.5 rounded-full border border-slate-800">
                                      Confidence: {hypo.confidence_score}/10
                                    </span>
                                  </div>

                                  {/* Selection Checkbox Action */}
                                  <button
                                    onClick={() => handleToggleSelection(hypo.id)}
                                    disabled={isToggling}
                                    className={`text-xs font-mono flex items-center gap-1.5 px-2.5 py-1 rounded-lg border transition-all focus:outline-none ${
                                      hypo.is_selected
                                        ? "text-emerald-300 bg-emerald-950/60 border-emerald-700/60 hover:bg-emerald-950"
                                        : "text-slate-400 bg-slate-900/80 border-slate-700/60 hover:text-slate-200"
                                    }`}
                                  >
                                    {hypo.is_selected ? (
                                      <>
                                        <CheckSquare className="w-3.5 h-3.5 text-emerald-400" />
                                        <span>Selected for Experiment</span>
                                      </>
                                    ) : (
                                      <>
                                        <Square className="w-3.5 h-3.5 text-slate-500" />
                                        <span>Click to Include</span>
                                      </>
                                    )}
                                  </button>
                                </div>

                                {/* Hypothesis Proposition Text */}
                                <div className="space-y-1">
                                  <p className="text-sm font-semibold text-white leading-relaxed">
                                    "{hypo.hypothesis_text}"
                                  </p>
                                </div>

                                {/* Scientific Rationale & Falsification Grid */}
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                                  {/* Rationale Box */}
                                  <div className="p-3 rounded-lg bg-navy-900/90 border border-slate-800 text-xs space-y-1">
                                    <span className="text-[10px] font-mono text-electric-400 uppercase font-semibold flex items-center gap-1">
                                      <Lightbulb className="w-3 h-3" /> Grounded Rationale
                                    </span>
                                    <p className="text-slate-300 text-xs leading-relaxed">
                                      {hypo.rationale}
                                    </p>
                                  </div>

                                  {/* Falsification Criteria Box */}
                                  <div className="p-3 rounded-lg bg-navy-900/90 border border-rose-950/80 text-xs space-y-1">
                                    <span className="text-[10px] font-mono text-rose-400 uppercase font-semibold flex items-center gap-1">
                                      <ShieldAlert className="w-3 h-3" /> Falsification Threshold
                                    </span>
                                    <p className="text-slate-300 text-xs leading-relaxed italic">
                                      "{hypo.falsification_criteria}"
                                    </p>
                                  </div>
                                </div>

                                {/* Bottom Action: Design Experiment Hook (Phase 7) */}
                                <div className="pt-2 flex items-center justify-between border-t border-slate-800/60">
                                  <span className="text-[11px] font-mono text-slate-500">
                                    Status: {hypo.is_selected ? "Queued for Phase 7 Experimentation" : "Archived"}
                                  </span>

                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => setShowExperimentModal(hypo.id)}
                                    leftIcon={<FlaskConical className="w-3.5 h-3.5 text-cyan-400" />}
                                  >
                                    Design Experiment
                                  </Button>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Phase 7 Preview Notice Modal */}
      {showExperimentModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fade-in">
          <Card className="max-w-md w-full p-6 bg-navy-900 border border-cyan-800 shadow-2xl space-y-4">
            <div className="flex items-center gap-3">
              <div className="p-3 rounded-xl bg-cyan-950 border border-cyan-700 text-cyan-400">
                <FlaskConical className="w-6 h-6" />
              </div>
              <div>
                <h4 className="text-base font-bold text-white">Experiment Design (Phase 7)</h4>
                <p className="text-xs text-slate-400 font-mono">Ready to be synthesized</p>
              </div>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">
              This hypothesis is selected and ready for automated protocol synthesis in **Phase 7 (Experiment Design Agent)**, which will generate variables, control baselines, and step-by-step execution scripts.
            </p>

            <div className="flex items-center justify-end gap-2 pt-2">
              <Button variant="secondary" size="sm" onClick={() => setShowExperimentModal(null)}>
                Close
              </Button>
              <Button
                variant="glow"
                size="sm"
                onClick={() => {
                  setShowExperimentModal(null);
                  if (onNavigateToExperiments) {
                    onNavigateToExperiments();
                  }
                }}
                rightIcon={<ArrowRight className="w-4 h-4" />}
              >
                Proceed to Stage 5
              </Button>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
