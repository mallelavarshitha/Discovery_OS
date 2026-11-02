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
  const [error, setError] = useState<string | null>(null);
  const [expandedGapIds, setExpandedGapIds] = useState<Record<string, boolean>>({});
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [designingHypoId, setDesigningHypoId] = useState<string | null>(null);

  // Provenance trace inspection modal
  const [activeProvenanceTrace, setActiveProvenanceTrace] = useState<{
    gap: ResearchGap;
    hypo: Hypothesis;
  } | null>(null);

  // Interactive Generated Experiment Modal
  const [activeExperiment, setActiveExperiment] = useState<ExperimentDesign | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Fetch Hypotheses
  const fetchHypotheses = useCallback(async () => {
    if (!projectId) return;
    setLoading(true);
    try {
      const data = await fetchApi<Hypothesis[]>(`/api/projects/${projectId}/hypotheses/`);
      setHypotheses(data);
    } catch (err: any) {
      console.error("Failed to load hypotheses", err);
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  // Fetch Gaps (to group hypotheses by gap and display upstream lineage)
  const fetchGaps = useCallback(async () => {
    if (!projectId) return;
    try {
      const data = await fetchApi<ResearchGap[]>(`/api/projects/${projectId}/gaps/`);
      setGaps(data);
      // Default all gaps expanded
      const initialMap: Record<string, boolean> = {};
      data.forEach((g) => {
        initialMap[g.id] = true;
      });
      setExpandedGapIds(initialMap);
    } catch (err: any) {
      console.error("Failed to load gaps for grouping", err);
    }
  }, [projectId]);

  // Fetch Status
  const fetchStatus = useCallback(async () => {
    if (!projectId) return null;
    try {
      const data = await fetchApi<HypothesisStatus>(
        `/api/projects/${projectId}/hypotheses-status/`
      );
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
      const st = await fetchStatus();
      if (!isMounted) return;
      if (st && st.status === "RUNNING") {
        setIsGenerating(true);
      }
      await fetchGaps();
      await fetchHypotheses();
    };
    load();
    return () => {
      isMounted = false;
    };
  }, [fetchStatus, fetchGaps, fetchHypotheses]);

  // Polling effect when generating
  useEffect(() => {
    if (!isGenerating) return;

    const interval = setInterval(async () => {
      const st = await fetchStatus();
      if (st) {
        if (st.status === "COMPLETED") {
          setIsGenerating(false);
          await fetchHypotheses();
          if (onProjectUpdated) {
            onProjectUpdated();
          }
        } else if (st.status === "FAILED") {
          setIsGenerating(false);
          setError("Hypothesis formulation failed. Please verify research gaps and retry.");
        }
      }
    }, 1500);

    return () => clearInterval(interval);
  }, [isGenerating, fetchStatus, fetchHypotheses, onProjectUpdated]);

  const handleTriggerGeneration = async () => {
    setError(null);
    setIsGenerating(true);
    try {
      await fetchApi(`/api/projects/${projectId}/generate-hypotheses/`, {
        method: "POST",
      });
      await fetchStatus();
    } catch (err: any) {
      setError(err?.detail || "Failed to trigger hypothesis formulation agent.");
      setIsGenerating(false);
    }
  };

  const toggleGapAccordion = (gapId: string) => {
    setExpandedGapIds((prev) => ({
      ...prev,
      [gapId]: !prev[gapId],
    }));
  };

  const handleToggleSelection = async (hypothesisId: string) => {
    setTogglingId(hypothesisId);
    try {
      const res = await fetchApi<{ is_selected: boolean }>(
        `/api/hypotheses/${hypothesisId}/toggle-selection/`,
        { method: "POST" }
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
          <span className="text-[11px] font-mono text-[#047857] bg-[#ECFDF5] border border-[#A7F3D0] px-2.5 py-0.5 rounded-full flex items-center gap-1 font-semibold">
            <Target className="w-3 h-3 text-[#059669]" />
            High Testability
          </span>
        );
      case "MEDIUM":
        return (
          <span className="text-[11px] font-mono text-[#B45309] bg-[#FFFBEB] border border-[#FDE68A] px-2.5 py-0.5 rounded-full flex items-center gap-1 font-semibold">
            <TrendingUp className="w-3 h-3 text-[#D97706]" />
            Medium Testability
          </span>
        );
      default:
        return (
          <span className="text-[11px] font-mono text-[#64748B] bg-[#F1F5F9] border border-[#CBD5E1] px-2.5 py-0.5 rounded-full flex items-center gap-1 font-medium">
            <HelpCircle className="w-3 h-3 text-[#94A3B8]" />
            Low Testability
          </span>
        );
    }
  };

  const getRiskBadge = (risk: string) => {
    switch (risk) {
      case "LOW":
        return (
          <span className="text-[11px] font-mono text-[#047857] bg-[#ECFDF5] border border-[#A7F3D0] px-2.5 py-0.5 rounded-full flex items-center gap-1 font-semibold">
            <ShieldCheck className="w-3 h-3 text-[#059669]" />
            Low Risk
          </span>
        );
      case "MEDIUM":
        return (
          <span className="text-[11px] font-mono text-[#B45309] bg-[#FFFBEB] border border-[#FDE68A] px-2.5 py-0.5 rounded-full flex items-center gap-1 font-semibold">
            <Target className="w-3 h-3 text-[#D97706]" />
            Medium Risk
          </span>
        );
      case "HIGH":
      default:
        return (
          <span className="text-[11px] font-mono text-[#B91C1C] bg-[#FEF2F2] border border-[#FECACA] px-2.5 py-0.5 rounded-full flex items-center gap-1 font-semibold">
            <ShieldAlert className="w-3 h-3 text-[#DC2626]" />
            High Risk
          </span>
        );
    }
  };

  const selectedCount = hypotheses.filter((h) => h.is_selected).length;

  return (
    <div className="space-y-6">
      {/* Top Banner / Agent Controller */}
      <Card accentBorder="purple" className="p-6 bg-[#FFFFFF] border border-[#EDE9FE] shadow-sm">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <Badge variant="primary" size="sm" dot={isGenerating}>
                {isGenerating ? "Formulating Scientific Hypotheses" : "Hypothesis Engine"}
              </Badge>
              {statusData?.completed_at && !isGenerating && (
                <span className="text-[11px] font-mono text-[#059669] flex items-center gap-1 font-semibold">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Grounded in Research Gaps
                </span>
              )}
            </div>
            <h2 className="text-xl font-bold text-[#0F172A] tracking-tight flex items-center gap-2">
              <Lightbulb className="w-5 h-5 text-[#4C1D95]" />
              Falsifiable Hypothesis Generation Engine
            </h2>
            <p className="text-xs text-[#334155] max-w-2xl leading-relaxed">
              Synthesizes rigorously structured, falsifiable propositions directly derived from literature gaps.
              Each hypothesis contains an explicit mechanism rationale, testability rating, and quantitative refutation boundaries.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Quick Metrics */}
            <div className="flex items-center gap-3 text-xs font-mono bg-[#F8FAFC] px-3.5 py-2 rounded-xl border border-[#E2E8F0]">
              <div className="text-center px-1">
                <span className="text-[#64748B] block text-[10px] uppercase font-semibold">Generated</span>
                <span className="text-[#4C1D95] font-bold text-sm">{hypotheses.length}</span>
              </div>
              <div className="w-[1px] h-6 bg-[#CBD5E1]" />
              <div className="text-center px-1">
                <span className="text-[#64748B] block text-[10px] uppercase font-semibold">Selected</span>
                <span className="text-[#059669] font-bold text-sm">{selectedCount}</span>
              </div>
            </div>

            <Button
              variant="glow"
              size="md"
              isLoading={isGenerating}
              onClick={handleTriggerGeneration}
              leftIcon={<Sparkles className={`w-4 h-4 ${isGenerating ? "animate-spin" : ""}`} />}
            >
              {hypotheses.length === 0 ? "Generate Hypotheses" : "Re-formulate Hypotheses"}
            </Button>
          </div>
        </div>

        {/* Live Running Banner */}
        {isGenerating && (
          <div className="mt-5 p-4 rounded-xl bg-[#F5F3FF] border border-[#DDD6FE] animate-pulse space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-[#3B0764] flex items-center gap-2">
                <RefreshCw className="w-3.5 h-3.5 animate-spin text-[#4C1D95]" />
                Formulating testable scientific propositions from gaps...
              </span>
              <span className="font-mono text-[#4C1D95] font-medium">Synthesizing falsification bounds</span>
            </div>
          </div>
        )}

        {/* Lineage Summary Bar */}
        <div className="mt-5 p-3.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 text-[#334155]">
            <GitBranch className="w-4 h-4 text-[#4C1D95]" />
            <span className="font-bold text-[#0F172A]">Full Lineage Chain:</span>
            <span className="text-[#475569]">Papers & Patents</span>
            <span className="text-[#4C1D95] font-bold">➔</span>
            <span className="text-[#475569]">Research Gaps</span>
            <span className="text-[#4C1D95] font-bold">➔</span>
            <span className="text-[#3B0764] font-bold">Falsifiable Hypotheses</span>
          </div>

          {selectedCount > 0 && onNavigateToExperiments && (
            <Button
              variant="secondary"
              size="sm"
              onClick={onNavigateToExperiments}
              rightIcon={<ArrowRight className="w-3.5 h-3.5 text-[#4C1D95]" />}
            >
              Proceed to Stage 5 (Experiment Design)
            </Button>
          )}
        </div>

        {error && (
          <div className="mt-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}
      </Card>

      {/* Empty State when no hypotheses generated yet */}
      {hypotheses.length === 0 && !isGenerating && !loading && (
        <Card accentBorder="purple" className="p-12 text-center bg-[#FFFFFF] border-dashed border-[#CBD5E1] shadow-xs">
          <div className="max-w-md mx-auto space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-[#F5F3FF] text-[#4C1D95] border border-[#DDD6FE] flex items-center justify-center mx-auto shadow-xs">
              <Lightbulb className="w-7 h-7" />
            </div>
            <div className="space-y-1">
              <h3 className="text-lg font-bold text-[#0F172A]">No Hypotheses Formulated Yet</h3>
              <p className="text-xs text-[#475569] leading-relaxed">
                Click "Generate Hypotheses" to synthesize falsifiable scientific propositions from your identified literature gaps. Each proposition is strictly chained to its parent gap.
              </p>
            </div>
            <Button
              variant="glow"
              size="lg"
              onClick={handleTriggerGeneration}
              leftIcon={<Sparkles className="w-4 h-4" />}
            >
              Start AI Hypothesis Formulation
            </Button>
          </div>
        </Card>
      )}

      {/* Grouped Hypotheses Accordion: By Parent Research Gap */}
      {gaps.length > 0 && (
        <div className="space-y-5">
          <div className="flex items-center justify-between pb-1">
            <div className="flex items-center gap-2 text-xs text-[#64748B] font-mono">
              <span className="font-semibold text-[#0F172A]">{hypotheses.length} Total Formulated Hypotheses</span>
              <span>•</span>
              <span className="text-[#059669] font-semibold">{selectedCount} Selected for Downstream Protocol Design</span>
            </div>
          </div>

          <div className="space-y-4">
            {gaps.map((gap, gapIdx) => {
              const isExpanded = expandedGapIds[gap.id] ?? true;
              const gapHypotheses = hypotheses.filter((h) => h.gap === gap.id);

              return (
                <div
                  key={gap.id}
                  className="rounded-2xl bg-[#FFFFFF] border border-[#EDE9FE] overflow-hidden shadow-xs transition-all"
                >
                  {/* Gap Accordion Header */}
                  <div className="p-5 bg-[#F8FAFC] border-b border-[#E2E8F0] flex flex-col md:flex-row items-start md:items-center justify-between gap-3">
                    <div className="space-y-1.5 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-mono font-bold text-[#64748B] bg-[#F1F5F9] px-2 py-0.5 rounded-md border border-[#E2E8F0]">
                          PARENT GAP #{gapIdx + 1}
                        </span>
                        <span className="text-[11px] font-mono text-[#B45309] bg-[#FFFBEB] border border-[#FDE68A] px-2.5 py-0.5 rounded-full font-semibold">
                          {gap.gap_type_display || gap.gap_type}
                        </span>
                        <span className="text-xs font-mono text-[#059669] bg-[#ECFDF5] border border-[#A7F3D0] px-2 py-0.5 rounded-full font-medium">
                          {gapHypotheses.length} Formulated Hypotheses
                        </span>
                      </div>

                      <h3 className="text-base font-bold text-[#0F172A] leading-snug">
                        {gap.gap_title}
                      </h3>

                      <p className="text-xs text-[#475569] line-clamp-2 leading-relaxed">
                        {gap.description}
                      </p>
                    </div>

                    <button
                      onClick={() => toggleGapAccordion(gap.id)}
                      className="text-xs font-mono text-[#4C1D95] hover:text-[#3B0764] font-bold flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#DDD6FE] bg-[#FFFFFF] hover:bg-[#F5F3FF] transition-all self-start md:self-center flex-shrink-0"
                    >
                      {isExpanded ? (
                        <>
                          <ChevronUp className="w-3.5 h-3.5" /> Collapse
                        </>
                      ) : (
                        <>
                          <ChevronDown className="w-3.5 h-3.5" /> Expand Hypotheses ({gapHypotheses.length})
                        </>
                      )}
                    </button>
                  </div>

                  {/* Accordion Content: Child Hypotheses */}
                  {isExpanded && (
                    <div className="p-5 space-y-4 bg-[#FFFFFF]">
                      {gapHypotheses.length === 0 ? (
                        <div className="py-6 text-center text-xs text-[#64748B] font-mono border border-dashed border-[#CBD5E1] rounded-xl bg-[#F8FAFC]">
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
                                    ? "bg-[#F5F3FF]/70 border-[#DDD6FE] shadow-sm"
                                    : "bg-[#FFFFFF] border-[#E2E8F0] hover:border-[#DDD6FE]"
                                }`}
                              >
                                {/* Selection Indicator Left Stripe */}
                                <div
                                  className={`absolute left-0 top-0 bottom-0 w-1.5 ${
                                    hypo.is_selected
                                      ? "bg-[#4C1D95]"
                                      : "bg-[#CBD5E1]"
                                  }`}
                                />

                                <div className="space-y-3.5 pl-1.5">
                                  {/* Lineage Proof Breadcrumb */}
                                  <div className="flex flex-wrap items-center justify-between gap-2 pb-1 border-b border-[#E2E8F0]">
                                    <div className="flex items-center gap-1.5 text-[11px] font-mono text-[#64748B]">
                                      <GitBranch className="w-3.5 h-3.5 text-[#4C1D95]" />
                                      <span className="text-[#B45309] font-bold">Gap #{gapIdx + 1}</span>
                                      <span>➔</span>
                                      <span className="text-[#3B0764] font-bold">Hypothesis #{gapIdx + 1}.{hIdx + 1}</span>
                                    </div>

                                    <button
                                      onClick={() => setActiveProvenanceTrace({ gap, hypo })}
                                      className="text-[11px] font-mono text-[#4C1D95] hover:text-[#3B0764] font-bold flex items-center gap-1 underline underline-offset-2 transition-colors focus:outline-none"
                                    >
                                      <Zap className="w-3 h-3" />
                                      <span>Inspect Lineage Proof</span>
                                    </button>
                                  </div>

                                  {/* Top Badges Row */}
                                  <div className="flex flex-wrap items-center justify-between gap-2">
                                    <div className="flex flex-wrap items-center gap-2">
                                      {getTestabilityBadge(hypo.testability)}
                                      <span className="text-[11px] font-mono text-[#64748B] bg-[#F1F5F9] px-2 py-0.5 rounded-full border border-[#CBD5E1] font-medium">
                                        Confidence Prior: {hypo.confidence_score}/10
                                      </span>
                                    </div>

                                    {/* Selection Checkbox Action */}
                                    <button
                                      onClick={() => handleToggleSelection(hypo.id)}
                                      disabled={isToggling}
                                      className={`text-xs font-mono flex items-center gap-1.5 px-2.5 py-1 rounded-lg border transition-all focus:outline-none font-semibold ${
                                        hypo.is_selected
                                          ? "text-[#047857] bg-[#ECFDF5] border-[#A7F3D0] hover:bg-[#D1FAE5]"
                                          : "text-[#64748B] bg-[#F1F5F9] border-[#CBD5E1] hover:text-[#0F172A]"
                                      }`}
                                    >
                                      {hypo.is_selected ? (
                                        <>
                                          <CheckSquare className="w-3.5 h-3.5 text-[#059669]" />
                                          <span>Selected for Experiment</span>
                                        </>
                                      ) : (
                                        <>
                                          <Square className="w-3.5 h-3.5 text-[#94A3B8]" />
                                          <span>Click to Include</span>
                                        </>
                                      )}
                                    </button>
                                  </div>

                                  {/* Hypothesis Proposition Text */}
                                  <div className="space-y-1">
                                    <p className="text-sm sm:text-base font-bold text-[#0F172A] leading-relaxed">
                                      "{hypo.hypothesis_text}"
                                    </p>
                                  </div>

                                  {/* Scientific Rationale & Falsification Grid */}
                                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                                    {/* Rationale Box */}
                                    <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-xs space-y-1.5">
                                      <span className="text-[10px] font-mono text-[#3B0764] uppercase font-bold flex items-center gap-1">
                                        <Lightbulb className="w-3.5 h-3.5 text-[#4C1D95]" /> Grounded Rationale (Chained to Gap)
                                      </span>
                                      <p className="text-[#334155] text-xs leading-relaxed">
                                        {hypo.rationale}
                                      </p>
                                    </div>

                                    {/* Falsification Criteria Box */}
                                    <div className="p-3.5 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs space-y-1.5">
                                      <span className="text-[10px] font-mono text-[#B91C1C] uppercase font-bold flex items-center gap-1">
                                        <ShieldAlert className="w-3.5 h-3.5 text-[#DC2626]" /> Falsification & Refutation Condition
                                      </span>
                                      <p className="text-[#7F1D1D] text-xs leading-relaxed italic">
                                        "{hypo.falsification_criteria}"
                                      </p>
                                    </div>
                                  </div>

                                  {/* Bottom Action: Design Experiment */}
                                  <div className="pt-2 flex items-center justify-between border-t border-[#F1F5F9]">
                                    <span className="text-[11px] font-mono text-[#64748B]">
                                      Pipeline Status: {hypo.is_selected ? "Queued for Protocol Synthesis" : "Excluded"}
                                    </span>

                                    <Button
                                      variant="outline"
                                      size="sm"
                                      isLoading={isDesigning}
                                      onClick={() => handleDesignExperiment(hypo.id)}
                                      leftIcon={<FlaskConical className="w-3.5 h-3.5 text-[#4C1D95]" />}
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
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Interactive Scientific Provenance & Lineage Modal */}
      {activeProvenanceTrace && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fade-in">
          <Card className="max-w-2xl w-full p-6 bg-[#FFFFFF] border border-[#EDE9FE] shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-[#EDE9FE]">
              <div className="flex items-center gap-2.5">
                <div className="p-2.5 rounded-xl bg-[#F5F3FF] border border-[#DDD6FE] text-[#4C1D95]">
                  <GitBranch className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-base font-bold text-[#0F172A]">Scientific Lineage & Traceability Trace</h4>
                  <p className="text-xs text-[#64748B] font-mono">Direct verification chain from literature to hypothesis</p>
                </div>
              </div>

              <button
                onClick={() => setActiveProvenanceTrace(null)}
                className="text-[#64748B] hover:text-[#0F172A] text-xs font-mono px-2 py-1 rounded-md bg-[#F1F5F9] border border-[#CBD5E1]"
              >
                ✕ Close
              </button>
            </div>

            {/* Stepper Chain */}
            <div className="space-y-4">
              {/* Step 1: Upstream Gap */}
              <div className="p-4 rounded-xl bg-[#FFFBEB] border border-[#FDE68A] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono text-[#92400E] font-bold flex items-center gap-1.5">
                    <span className="w-5 h-5 rounded-full bg-[#FEF3C7] border border-[#F59E0B] flex items-center justify-center text-[10px]">1</span>
                    UPSTREAM RESEARCH GAP
                  </span>
                  <span className="text-[10px] font-mono text-[#92400E] bg-[#FEF3C7] px-2 py-0.5 rounded-full border border-[#FDE68A] font-semibold">
                    {activeProvenanceTrace.gap.gap_type_display || activeProvenanceTrace.gap.gap_type}
                  </span>
                </div>
                <h5 className="text-sm font-bold text-[#0F172A]">{activeProvenanceTrace.gap.gap_title}</h5>
                <p className="text-xs text-[#334155] leading-relaxed">{activeProvenanceTrace.gap.description}</p>
              </div>

              {/* Step 2: Grounded Rationale Transition */}
              <div className="flex items-center justify-center -my-2 text-[#4C1D95] font-mono text-xs font-bold">
                <span>▼ Chained Scientific Transformation ▼</span>
              </div>

              {/* Step 3: Formulated Hypothesis */}
              <div className="p-4 rounded-xl bg-[#F5F3FF] border border-[#DDD6FE] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono text-[#3B0764] font-bold flex items-center gap-1.5">
                    <span className="w-5 h-5 rounded-full bg-[#EDE9FE] border border-[#4C1D95] flex items-center justify-center text-[10px]">2</span>
                    FALSIFIABLE RESEARCH HYPOTHESIS
                  </span>
                  <span className="text-[10px] font-mono text-[#047857] bg-[#ECFDF5] px-2 py-0.5 rounded-full border border-[#A7F3D0] font-semibold">
                    {activeProvenanceTrace.hypo.testability} Testability
                  </span>
                </div>
                <p className="text-sm font-bold text-[#0F172A] leading-relaxed">
                  "{activeProvenanceTrace.hypo.hypothesis_text}"
                </p>
                <div className="p-2.5 rounded-lg bg-[#FFFFFF] border border-[#DDD6FE] text-xs text-[#334155]">
                  <strong className="text-[#3B0764] font-mono block text-[10px] uppercase font-bold">Resolution Mechanism:</strong>
                  {activeProvenanceTrace.hypo.rationale}
                </div>
              </div>

              {/* Step 4: Empirical Refutation Boundary */}
              <div className="p-3.5 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs space-y-1">
                <span className="text-[10px] font-mono text-[#B91C1C] uppercase font-bold flex items-center gap-1">
                  <ShieldAlert className="w-3.5 h-3.5" /> Quantitative Falsification Bound:
                </span>
                <p className="text-[#7F1D1D] text-xs italic leading-relaxed">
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
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fade-in">
          <Card className="max-w-3xl w-full p-6 bg-[#FFFFFF] border border-[#EDE9FE] shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="flex items-start justify-between pb-3 border-b border-[#EDE9FE] gap-3">
              <div className="flex items-start gap-3">
                <div className="p-3 rounded-2xl bg-[#F5F3FF] border border-[#DDD6FE] text-[#4C1D95] flex-shrink-0">
                  <FlaskConical className="w-6 h-6" />
                </div>
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-mono font-bold text-[#3B0764] bg-[#F5F3FF] px-2 py-0.5 rounded border border-[#DDD6FE]">
                      EXPERIMENT PROTOCOL SYNTHESIZED
                    </span>
                    {getRiskBadge(activeExperiment.estimated_risk)}
                    <span className="text-xs font-mono text-[#047857] bg-[#ECFDF5] border border-[#A7F3D0] px-2 py-0.5 rounded font-bold">
                      ${activeExperiment.estimated_cost_usd} USD
                    </span>
                    <span className="text-xs font-mono text-[#B45309] bg-[#FFFBEB] border border-[#FDE68A] px-2 py-0.5 rounded font-bold">
                      {activeExperiment.estimated_duration_weeks} wks
                    </span>
                  </div>
                  <h3 className="text-base sm:text-lg font-bold text-[#0F172A]">
                    {activeExperiment.title}
                  </h3>
                </div>
              </div>

              <button
                onClick={() => setActiveExperiment(null)}
                className="text-[#64748B] hover:text-[#0F172A] text-xs font-mono px-2 py-1 rounded-md bg-[#F1F5F9] border border-[#CBD5E1] flex-shrink-0"
              >
                ✕ Close
              </button>
            </div>

            {/* Parent Hypothesis banner */}
            <div className="p-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-xs flex items-center gap-2 font-mono text-[#334155]">
              <GitBranch className="w-4 h-4 text-[#4C1D95] flex-shrink-0" />
              <span className="text-[#64748B]">Testing Hypothesis:</span>
              <span className="text-[#0F172A] italic truncate font-semibold">"{activeExperiment.hypothesis_text}"</span>
            </div>

            {/* Methodology */}
            <div className="space-y-1.5">
              <h4 className="text-xs font-mono uppercase text-[#4C1D95] font-bold flex items-center gap-1">
                <FlaskConical className="w-3.5 h-3.5" /> 1. Step-by-Step Methodology
              </h4>
              <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-xs text-[#334155] leading-relaxed">
                {activeExperiment.methodology}
              </div>
            </div>

            {/* Protocol Steps */}
            {activeExperiment.protocol_steps && activeExperiment.protocol_steps.length > 0 && (
              <div className="space-y-2">
                <h4 className="text-xs font-mono uppercase text-[#4C1D95] font-bold flex items-center gap-1">
                  <Layers className="w-3.5 h-3.5" /> 2. Work Packages & Phases
                </h4>
                <div className="space-y-2">
                  {activeExperiment.protocol_steps.map((step, idx) => (
                    <div
                      key={idx}
                      className="p-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-xs space-y-1"
                    >
                      <div className="flex items-center justify-between font-bold text-[#0F172A]">
                        <span>Phase {idx + 1}: {step.phase}</span>
                        <span className="text-[#B45309] font-mono text-[11px] font-bold">{step.duration_weeks} wks</span>
                      </div>
                      <p className="text-[#334155] text-xs">{step.description}</p>
                      {step.deliverables && (
                        <p className="text-[11px] font-mono text-[#047857] font-semibold">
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
                <h4 className="text-xs font-mono uppercase text-[#047857] font-bold flex items-center gap-1">
                  <BarChart3 className="w-3.5 h-3.5" /> 3. Quantitative Evaluation Benchmarks
                </h4>
                <div className="rounded-xl border border-[#E2E8F0] overflow-hidden bg-[#FFFFFF]">
                  <table className="w-full text-left text-xs font-mono">
                    <thead>
                      <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#64748B] text-[10px] uppercase font-bold">
                        <th className="p-2.5">Metric</th>
                        <th className="p-2.5">Baseline</th>
                        <th className="p-2.5 text-[#047857]">Target</th>
                        <th className="p-2.5">Unit</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F1F5F9] text-[#334155]">
                      {activeExperiment.evaluation_metrics.map((m, idx) => (
                        <tr key={idx}>
                          <td className="p-2.5 font-bold text-[#0F172A]">{m.name}</td>
                          <td className="p-2.5 text-[#64748B]">{m.baseline || "—"}</td>
                          <td className="p-2.5 text-[#047857] font-bold">{m.target}</td>
                          <td className="p-2.5 text-[#3B0764] font-semibold">{m.unit || "—"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Expected Outcomes & Refutation */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="p-3 rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] text-xs space-y-1">
                <span className="text-[10px] font-mono text-[#047857] font-bold uppercase block">
                  Expected Outcome:
                </span>
                <p className="text-[#065F46]">{activeExperiment.expected_outcomes}</p>
              </div>

              <div className="p-3 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs space-y-1">
                <span className="text-[10px] font-mono text-[#B91C1C] font-bold uppercase block">
                  Falsification Bound:
                </span>
                <p className="text-[#7F1D1D] italic">"{activeExperiment.falsification_criteria}"</p>
              </div>
            </div>

            {/* Resources */}
            {activeExperiment.required_resources && activeExperiment.required_resources.length > 0 && (
              <div className="space-y-1.5">
                <h4 className="text-xs font-mono uppercase text-[#64748B] font-bold flex items-center gap-1">
                  <Cpu className="w-3.5 h-3.5 text-[#4C1D95]" /> 4. Required Resources
                </h4>
                <div className="flex flex-wrap gap-1.5">
                  {activeExperiment.required_resources.map((r, idx) => (
                    <span
                      key={idx}
                      className="text-[11px] font-mono text-[#334155] bg-[#F1F5F9] px-2.5 py-1 rounded border border-[#CBD5E1]"
                    >
                      {r}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Modal Actions */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#EDE9FE]">
              <div className="flex items-center gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => handleCopyJSON(activeExperiment)}
                  leftIcon={
                    copiedId === activeExperiment.id ? (
                      <Check className="w-3.5 h-3.5 text-[#047857]" />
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
                  leftIcon={<Download className="w-3.5 h-3.5 text-[#4C1D95]" />}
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
