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
  GitBranch,
  BookOpen,
  FileText,
  ShieldCheck,
  Zap,
  Clock,
  DollarSign,
  Layers,
  BarChart3,
  Cpu,
  Copy,
  Check,
  Download,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { fetchApi } from "@/lib/api";

export interface CitedEvidenceItem {
  id: string;
  item_type: "PAPER" | "PATENT";
  title: string;
  published_date: string;
  authors: string[] | string;
  source_url: string;
  doi_or_id: string;
  cite_reason?: string;
}

export interface ResearchGap {
  id: string;
  gap_title: string;
  description: string;
  gap_type: string;
  gap_type_display: string;
  confidence: string;
  impact_score: number;
  evidence_items?: CitedEvidenceItem[];
  suggested_direction?: string;
}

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

export interface HypothesisStatus {
  status: "PENDING" | "RUNNING" | "COMPLETED" | "FAILED";
  workflow_stage: string;
  workflow_stage_display: string;
  hypotheses_count: number;
  selected_count: number;
  started_at?: string;
  completed_at?: string;
}

export interface EvaluationMetric {
  name: string;
  target: string;
  baseline?: string;
  unit?: string;
  description?: string;
}

export interface ProtocolStep {
  phase: string;
  duration_weeks: number;
  description: string;
  deliverables?: string;
}

export interface ExperimentDesign {
  id: string;
  project: string;
  hypothesis: string;
  hypothesis_text: string;
  hypothesis_testability: string;
  falsification_criteria: string;
  gap_title: string;
  gap_type: string;
  gap_type_display: string;
  title: string;
  methodology: string;
  protocol_steps: ProtocolStep[];
  evaluation_metrics: EvaluationMetric[];
  expected_outcomes: string;
  estimated_duration_weeks: number;
  estimated_risk: "LOW" | "MEDIUM" | "HIGH";
  risk_display: string;
  estimated_cost_usd: number;
  required_resources: string[];
  created_at: string;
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
  const [designingHypoId, setDesigningHypoId] = useState<string | null>(null);
  const [activeExperiment, setActiveExperiment] = useState<ExperimentDesign | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [activeProvenanceTrace, setActiveProvenanceTrace] = useState<{ gap: ResearchGap; hypo: Hypothesis } | null>(null);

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

  const handleDesignExperiment = async (hypothesisId: string) => {
    setError(null);
    setDesigningHypoId(hypothesisId);
    try {
      const expData = await fetchApi<ExperimentDesign>(
        `/api/hypotheses/${hypothesisId}/design-experiment/`,
        { method: "POST" }
      );
      setActiveExperiment(expData);
      if (onProjectUpdated) {
        onProjectUpdated();
      }
    } catch (err: any) {
      console.error("Failed to design experiment", err);
      setError(err?.detail || "Failed to synthesize experiment protocol for this hypothesis.");
    } finally {
      setDesigningHypoId(null);
    }
  };

  const handleCopyJSON = (exp: ExperimentDesign) => {
    navigator.clipboard.writeText(JSON.stringify(exp, null, 2));
    setCopiedId(exp.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleDownloadMarkdown = (exp: ExperimentDesign) => {
    const mdContent = `# ${exp.title}
**Estimated Duration:** ${exp.estimated_duration_weeks} weeks
**Estimated Budget:** $${exp.estimated_cost_usd} USD
**Risk Level:** ${exp.estimated_risk}
**Parent Hypothesis:** "${exp.hypothesis_text}"
**Parent Gap:** ${exp.gap_title}

---

## 1. Methodology & Experimental Framework
${exp.methodology}

---

## 2. Step-by-Step Protocol Execution Phases
${exp.protocol_steps
  ?.map(
    (step, idx) => `### Step ${idx + 1}: ${step.phase} (${step.duration_weeks} weeks)
${step.description}
${step.deliverables ? `*Deliverables:* ${step.deliverables}` : ""}`
  )
  .join("\n\n") || "No phases specified."}

---

## 3. Quantitative Evaluation Metrics
| Metric Name | Baseline Control | Target Threshold | Unit | Validation Description |
|---|---|---|---|---|
${exp.evaluation_metrics
  ?.map(
    (m) =>
      `| ${m.name} | ${m.baseline || "N/A"} | **${m.target}** | ${m.unit || ""} | ${m.description || ""} |`
  )
  .join("\n") || "| N/A | N/A | N/A | N/A | N/A |"}

---

## 4. Expected Outcomes & Falsification Boundary
${exp.expected_outcomes}

**Refutation Criteria:** "${exp.falsification_criteria}"

---

## 5. Required Resources & Apparatus
${exp.required_resources?.map((r) => `- ${r}`).join("\n") || "None specified."}
`;

    const blob = new Blob([mdContent], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `experiment-protocol-${exp.id.slice(0, 8)}.md`;
    a.click();
    URL.revokeObjectURL(url);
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

  const getRiskBadge = (risk: string) => {
    switch (risk) {
      case "LOW":
        return (
          <span className="text-[11px] font-mono text-emerald-300 bg-emerald-950/80 border border-emerald-800/60 px-2.5 py-0.5 rounded-full flex items-center gap-1">
            <ShieldCheck className="w-3 h-3 text-emerald-400" />
            Low Risk
          </span>
        );
      case "MEDIUM":
        return (
          <span className="text-[11px] font-mono text-amber-300 bg-amber-950/80 border border-amber-800/60 px-2.5 py-0.5 rounded-full flex items-center gap-1">
            <Target className="w-3 h-3 text-amber-400" />
            Medium Risk
          </span>
        );
      case "HIGH":
      default:
        return (
          <span className="text-[11px] font-mono text-rose-300 bg-rose-950/80 border border-rose-800/60 px-2.5 py-0.5 rounded-full flex items-center gap-1">
            <ShieldAlert className="w-3 h-3 text-rose-400" />
            High Risk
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
              Synthesizes quantitative, testable propositions chained directly to identified research gaps. Every proposition includes mathematical mechanisms, empirical falsification bounds, and 100% lineage traceability.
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

        {/* Traceability Flow Indicator Banner */}
        <div className="mt-5 p-3.5 rounded-xl bg-navy-950/90 border border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs font-mono">
          <div className="flex items-center gap-2 text-slate-300">
            <GitBranch className="w-4 h-4 text-electric-400" />
            <span className="font-semibold text-white">Full Lineage Chain:</span>
            <span className="text-slate-400">Papers & Patents (P3)</span>
            <span className="text-slate-600">➔</span>
            <span className="text-amber-400 font-semibold">Research Gaps (P5)</span>
            <span className="text-slate-600">➔</span>
            <span className="text-electric-400 font-semibold">Testable Hypotheses (P6)</span>
            <span className="text-slate-600">➔</span>
            <span className="text-cyan-400 font-semibold">Actionable Experiments (P7)</span>
          </div>

          <span className="text-emerald-400 flex items-center gap-1.5 text-[11px]">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            100% Deterministically Traceable
          </span>
        </div>

        {/* Live Running Banner */}
        {isGenerating && (
          <div className="mt-4 p-4 rounded-xl bg-electric-950/30 border border-electric-800/50 animate-pulse space-y-2">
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
                          PARENT GAP #{gapIdx + 1}
                        </span>
                        <span className="text-[11px] font-mono text-cyan-300 bg-cyan-950/80 border border-cyan-800/60 px-2 py-0.5 rounded-full">
                          {gap.gap_type_display || gap.gap_type}
                        </span>
                        <span className="text-xs font-mono text-amber-300 bg-amber-950/60 border border-amber-800/50 px-2.5 py-0.5 rounded-full flex items-center gap-1">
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
                          const isDesigning = designingHypoId === hypo.id;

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
                                className={`absolute left-0 top-0 bottom-0 w-1.5 ${
                                  hypo.is_selected
                                    ? "bg-gradient-to-b from-electric-400 via-cyan-400 to-emerald-400"
                                    : "bg-slate-700"
                                }`}
                              />

                              <div className="space-y-3.5 pl-1.5">
                                {/* Lineage Proof Breadcrumb */}
                                <div className="flex flex-wrap items-center justify-between gap-2 pb-1 border-b border-slate-800/60">
                                  <div className="flex items-center gap-1.5 text-[11px] font-mono text-slate-400">
                                    <GitBranch className="w-3.5 h-3.5 text-electric-400" />
                                    <span className="text-amber-300 font-semibold">Gap #{gapIdx + 1}</span>
                                    <span>➔</span>
                                    <span className="text-electric-300 font-bold">Hypothesis #{gapIdx + 1}.{hIdx + 1}</span>
                                  </div>

                                  <button
                                    onClick={() => setActiveProvenanceTrace({ gap, hypo })}
                                    className="text-[11px] font-mono text-cyan-400 hover:text-cyan-300 flex items-center gap-1 underline underline-offset-2 transition-colors focus:outline-none"
                                  >
                                    <Zap className="w-3 h-3" />
                                    <span>Inspect Lineage Proof</span>
                                  </button>
                                </div>

                                {/* Top Badges Row */}
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <div className="flex flex-wrap items-center gap-2">
                                    {getTestabilityBadge(hypo.testability)}
                                    <span className="text-[11px] font-mono text-slate-400 bg-slate-900 px-2 py-0.5 rounded-full border border-slate-800">
                                      Confidence Prior: {hypo.confidence_score}/10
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
                                  <p className="text-sm sm:text-base font-semibold text-white leading-relaxed">
                                    "{hypo.hypothesis_text}"
                                  </p>
                                </div>

                                {/* Scientific Rationale & Falsification Grid */}
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                                  {/* Rationale Box */}
                                  <div className="p-3.5 rounded-xl bg-navy-900/90 border border-slate-800 text-xs space-y-1.5">
                                    <span className="text-[10px] font-mono text-electric-400 uppercase font-semibold flex items-center gap-1">
                                      <Lightbulb className="w-3.5 h-3.5" /> Grounded Rationale (Chained to Gap)
                                    </span>
                                    <p className="text-slate-300 text-xs leading-relaxed">
                                      {hypo.rationale}
                                    </p>
                                  </div>

                                  {/* Falsification Criteria Box */}
                                  <div className="p-3.5 rounded-xl bg-navy-900/90 border border-rose-950/80 text-xs space-y-1.5">
                                    <span className="text-[10px] font-mono text-rose-400 uppercase font-semibold flex items-center gap-1">
                                      <ShieldAlert className="w-3.5 h-3.5" /> Falsification & Refutation Condition
                                    </span>
                                    <p className="text-slate-300 text-xs leading-relaxed italic">
                                      "{hypo.falsification_criteria}"
                                    </p>
                                  </div>
                                </div>

                                {/* Bottom Action: Design Experiment (Phase 7 Integration) */}
                                <div className="pt-2 flex items-center justify-between border-t border-slate-800/60">
                                  <span className="text-[11px] font-mono text-slate-500">
                                    Pipeline Status: {hypo.is_selected ? "Queued for Protocol Synthesis" : "Excluded"}
                                  </span>

                                  <Button
                                    variant="outline"
                                    size="sm"
                                    isLoading={isDesigning}
                                    onClick={() => handleDesignExperiment(hypo.id)}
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

      {/* Interactive Scientific Provenance & Lineage Modal */}
      {activeProvenanceTrace && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md animate-fade-in">
          <Card className="max-w-2xl w-full p-6 bg-navy-900 border border-electric-600/50 shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="p-2.5 rounded-xl bg-electric-950 border border-electric-700 text-electric-400">
                  <GitBranch className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-base font-bold text-white">Scientific Lineage & Traceability Trace</h4>
                  <p className="text-xs text-slate-400 font-mono">Direct verification chain from literature to hypothesis</p>
                </div>
              </div>

              <button
                onClick={() => setActiveProvenanceTrace(null)}
                className="text-slate-400 hover:text-white text-xs font-mono px-2 py-1 rounded-md bg-navy-950 border border-slate-800"
              >
                ✕ Close
              </button>
            </div>

            {/* Stepper Chain */}
            <div className="space-y-4">
              {/* Step 1: Upstream Gap */}
              <div className="p-4 rounded-xl bg-navy-950 border border-amber-800/60 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono text-amber-400 font-bold flex items-center gap-1.5">
                    <span className="w-5 h-5 rounded-full bg-amber-950 border border-amber-600 flex items-center justify-center text-[10px]">1</span>
                    UPSTREAM RESEARCH GAP (Phase 5)
                  </span>
                  <span className="text-[10px] font-mono text-amber-300 bg-amber-950 px-2 py-0.5 rounded-full border border-amber-800">
                    {activeProvenanceTrace.gap.gap_type_display || activeProvenanceTrace.gap.gap_type}
                  </span>
                </div>
                <h5 className="text-sm font-bold text-white">{activeProvenanceTrace.gap.gap_title}</h5>
                <p className="text-xs text-slate-300 leading-relaxed">{activeProvenanceTrace.gap.description}</p>
              </div>

              {/* Step 2: Grounded Rationale Transition */}
              <div className="flex items-center justify-center -my-2 text-electric-400 font-mono text-xs">
                <span>▼ Chained Scientific Transformation ▼</span>
              </div>

              {/* Step 3: Formulated Hypothesis */}
              <div className="p-4 rounded-xl bg-navy-950 border border-electric-700/60 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono text-electric-400 font-bold flex items-center gap-1.5">
                    <span className="w-5 h-5 rounded-full bg-electric-950 border border-electric-600 flex items-center justify-center text-[10px]">2</span>
                    FALSIFIABLE RESEARCH HYPOTHESIS (Phase 6)
                  </span>
                  <span className="text-[10px] font-mono text-emerald-300 bg-emerald-950 px-2 py-0.5 rounded-full border border-emerald-800">
                    {activeProvenanceTrace.hypo.testability} Testability
                  </span>
                </div>
                <p className="text-sm font-semibold text-white leading-relaxed">
                  "{activeProvenanceTrace.hypo.hypothesis_text}"
                </p>
                <div className="p-2.5 rounded-lg bg-navy-900 border border-slate-800 text-xs text-slate-300">
                  <strong className="text-electric-300 font-mono block text-[10px] uppercase">Resolution Mechanism:</strong>
                  {activeProvenanceTrace.hypo.rationale}
                </div>
              </div>

              {/* Step 4: Empirical Refutation Boundary */}
              <div className="p-3.5 rounded-xl bg-rose-950/40 border border-rose-800/60 text-xs space-y-1">
                <span className="text-[10px] font-mono text-rose-400 uppercase font-bold flex items-center gap-1">
                  <ShieldAlert className="w-3.5 h-3.5" /> Quantitative Falsification Bound:
                </span>
                <p className="text-slate-300 text-xs italic leading-relaxed">
                  "{activeProvenanceTrace.hypo.falsification_criteria}"
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end pt-2">
              <Button variant="glow" size="sm" onClick={() => setActiveProvenanceTrace(null)}>
                Got It
              </Button>
            </div>
          </Card>
        </div>
      )}

      {/* Phase 7 Generated Experiment Modal */}
      {activeExperiment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
          <Card className="max-w-3xl w-full p-6 bg-navy-900 border border-cyan-600/60 shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="flex items-start justify-between pb-3 border-b border-slate-800 gap-3">
              <div className="flex items-start gap-3">
                <div className="p-3 rounded-2xl bg-cyan-950 border border-cyan-700 text-cyan-400 flex-shrink-0">
                  <FlaskConical className="w-6 h-6" />
                </div>
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-mono font-bold text-cyan-400 bg-cyan-950/80 px-2 py-0.5 rounded border border-cyan-800/60">
                      EXPERIMENT PROTOCOL SYNTHESIZED
                    </span>
                    {getRiskBadge(activeExperiment.estimated_risk)}
                    <span className="text-xs font-mono text-emerald-400 bg-emerald-950/60 border border-emerald-800/50 px-2 py-0.5 rounded">
                      ${activeExperiment.estimated_cost_usd} USD
                    </span>
                    <span className="text-xs font-mono text-amber-400 bg-amber-950/60 border border-amber-800/50 px-2 py-0.5 rounded">
                      {activeExperiment.estimated_duration_weeks} wks
                    </span>
                  </div>
                  <h3 className="text-base sm:text-lg font-bold text-white">
                    {activeExperiment.title}
                  </h3>
                </div>
              </div>

              <button
                onClick={() => setActiveExperiment(null)}
                className="text-slate-400 hover:text-white text-xs font-mono px-2 py-1 rounded-md bg-navy-950 border border-slate-800 flex-shrink-0"
              >
                ✕ Close
              </button>
            </div>

            {/* Parent Hypothesis banner */}
            <div className="p-3 rounded-xl bg-navy-950/80 border border-slate-800 text-xs flex items-center gap-2 font-mono text-slate-300">
              <GitBranch className="w-4 h-4 text-electric-400 flex-shrink-0" />
              <span className="text-slate-400">Testing Hypothesis:</span>
              <span className="text-white italic truncate">"{activeExperiment.hypothesis_text}"</span>
            </div>

            {/* Methodology */}
            <div className="space-y-1.5">
              <h4 className="text-xs font-mono uppercase text-cyan-400 font-bold flex items-center gap-1">
                <FlaskConical className="w-3.5 h-3.5" /> 1. Step-by-Step Methodology
              </h4>
              <div className="p-3.5 rounded-xl bg-navy-950 border border-slate-800 text-xs text-slate-200 leading-relaxed">
                {activeExperiment.methodology}
              </div>
            </div>

            {/* Protocol Steps */}
            {activeExperiment.protocol_steps && activeExperiment.protocol_steps.length > 0 && (
              <div className="space-y-2">
                <h4 className="text-xs font-mono uppercase text-electric-400 font-bold flex items-center gap-1">
                  <Layers className="w-3.5 h-3.5" /> 2. Work Packages & Phases
                </h4>
                <div className="space-y-2">
                  {activeExperiment.protocol_steps.map((step, idx) => (
                    <div
                      key={idx}
                      className="p-3 rounded-xl bg-navy-950 border border-slate-800 text-xs space-y-1"
                    >
                      <div className="flex items-center justify-between font-bold text-white">
                        <span>Phase {idx + 1}: {step.phase}</span>
                        <span className="text-amber-400 font-mono text-[11px]">{step.duration_weeks} wks</span>
                      </div>
                      <p className="text-slate-300 text-xs">{step.description}</p>
                      {step.deliverables && (
                        <p className="text-[11px] font-mono text-emerald-400">
                          Deliverable: {step.deliverables}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Evaluation Metrics */}
            {activeExperiment.evaluation_metrics && activeExperiment.evaluation_metrics.length > 0 && (
              <div className="space-y-2">
                <h4 className="text-xs font-mono uppercase text-emerald-400 font-bold flex items-center gap-1">
                  <BarChart3 className="w-3.5 h-3.5" /> 3. Quantitative Evaluation Benchmarks
                </h4>
                <div className="rounded-xl border border-slate-800 overflow-hidden bg-navy-950">
                  <table className="w-full text-left text-xs font-mono">
                    <thead>
                      <tr className="bg-navy-900 border-b border-slate-800 text-slate-400 text-[10px] uppercase">
                        <th className="p-2.5">Metric</th>
                        <th className="p-2.5">Baseline</th>
                        <th className="p-2.5 text-emerald-400">Target</th>
                        <th className="p-2.5">Unit</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60 text-slate-200">
                      {activeExperiment.evaluation_metrics.map((m, idx) => (
                        <tr key={idx}>
                          <td className="p-2.5 font-semibold text-white">{m.name}</td>
                          <td className="p-2.5 text-slate-400">{m.baseline || "—"}</td>
                          <td className="p-2.5 text-emerald-400 font-bold">{m.target}</td>
                          <td className="p-2.5 text-cyan-300">{m.unit || "—"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Expected Outcomes & Refutation */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="p-3 rounded-xl bg-navy-950 border border-emerald-900/60 text-xs space-y-1">
                <span className="text-[10px] font-mono text-emerald-400 font-bold uppercase block">
                  Expected Outcome:
                </span>
                <p className="text-slate-300">{activeExperiment.expected_outcomes}</p>
              </div>

              <div className="p-3 rounded-xl bg-navy-950 border border-rose-950/80 text-xs space-y-1">
                <span className="text-[10px] font-mono text-rose-400 font-bold uppercase block">
                  Falsification Bound:
                </span>
                <p className="text-slate-300 italic">"{activeExperiment.falsification_criteria}"</p>
              </div>
            </div>

            {/* Resources */}
            {activeExperiment.required_resources && activeExperiment.required_resources.length > 0 && (
              <div className="space-y-1.5">
                <h4 className="text-xs font-mono uppercase text-slate-400 font-bold flex items-center gap-1">
                  <Cpu className="w-3.5 h-3.5 text-cyan-400" /> 4. Required Resources
                </h4>
                <div className="flex flex-wrap gap-1.5">
                  {activeExperiment.required_resources.map((r, idx) => (
                    <span
                      key={idx}
                      className="text-[11px] font-mono text-slate-200 bg-navy-950 px-2.5 py-1 rounded border border-slate-800"
                    >
                      {r}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Modal Actions */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-800">
              <div className="flex items-center gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => handleCopyJSON(activeExperiment)}
                  leftIcon={
                    copiedId === activeExperiment.id ? (
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )
                  }
                >
                  {copiedId === activeExperiment.id ? "Copied!" : "Copy JSON"}
                </Button>

                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => handleDownloadMarkdown(activeExperiment)}
                  leftIcon={<Download className="w-3.5 h-3.5 text-cyan-400" />}
                >
                  Export .md
                </Button>
              </div>

              <div className="flex items-center gap-2">
                <Button
                  variant="glow"
                  size="sm"
                  onClick={() => {
                    setActiveExperiment(null);
                    if (onNavigateToExperiments) {
                      onNavigateToExperiments();
                    }
                  }}
                  rightIcon={<ArrowRight className="w-4 h-4" />}
                >
                  View in Stage 5 Workspace
                </Button>
              </div>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
