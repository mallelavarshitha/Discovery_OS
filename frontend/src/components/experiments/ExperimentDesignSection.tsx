"use client";

import React, { useEffect, useState, useCallback } from "react";
import {
  TestTube2,
  FlaskConical,
  Sparkles,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Clock,
  DollarSign,
  ShieldAlert,
  Target,
  ArrowRight,
  GitBranch,
  Layers,
  Cpu,
  Database,
  Download,
  Copy,
  Check,
  ChevronDown,
  ChevronUp,
  FileCode,
  Zap,
  ShieldCheck,
  BarChart3,
  ExternalLink,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { fetchApi } from "@/lib/api";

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
  metadata?: Record<string, any>;
  created_at: string;
  updated_at: string;
}

interface ExperimentDesignSectionProps {
  projectId: string;
  projectStage: string;
  onProjectUpdated?: () => void;
  onNavigateToPatentCheck?: () => void;
}

export function ExperimentDesignSection({
  projectId,
  projectStage,
  onProjectUpdated,
  onNavigateToPatentCheck,
}: ExperimentDesignSectionProps) {
  const [experiments, setExperiments] = useState<ExperimentDesign[]>([]);
  const [loading, setLoading] = useState(false);
  const [isDesigningAll, setIsDesigningAll] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [activeProvenanceTrace, setActiveProvenanceTrace] = useState<ExperimentDesign | null>(null);

  const fetchExperiments = useCallback(async () => {
    if (!projectId) return;
    setLoading(true);
    setError(null);
    try {
      const data = await fetchApi<ExperimentDesign[]>(`/api/projects/${projectId}/experiments/`);
      setExperiments(data);
      if (data.length > 0 && !expandedId) {
        setExpandedId(data[0].id);
      }
    } catch (err: any) {
      console.error("Failed to load experiments", err);
      setError(err?.detail || "Failed to load experiment designs.");
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    fetchExperiments();
  }, [fetchExperiments]);

  const handleDesignAll = async () => {
    setError(null);
    setIsDesigningAll(true);
    try {
      const data = await fetchApi<ExperimentDesign[]>(
        `/api/projects/${projectId}/design-all-experiments/`,
        { method: "POST" }
      );
      setExperiments(data);
      if (data.length > 0) {
        setExpandedId(data[0].id);
      }
      if (onProjectUpdated) {
        onProjectUpdated();
      }
    } catch (err: any) {
      setError(err?.detail || "Failed to synthesize experiment protocols.");
    } finally {
      setIsDesigningAll(false);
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
  .map(
    (step, idx) => `### Step ${idx + 1}: ${step.phase} (${step.duration_weeks} weeks)
${step.description}
${step.deliverables ? `*Deliverables:* ${step.deliverables}` : ""}`
  )
  .join("\n\n")}

---

## 3. Quantitative Evaluation Metrics
| Metric Name | Baseline Control | Target Threshold | Unit | Validation Description |
|---|---|---|---|---|
${exp.evaluation_metrics
  .map(
    (m) =>
      `| ${m.name} | ${m.baseline || "N/A"} | **${m.target}** | ${m.unit || ""} | ${m.description || ""} |`
  )
  .join("\n")}

---

## 4. Expected Outcomes & Falsification Boundary
${exp.expected_outcomes}

**Refutation Criteria:** "${exp.falsification_criteria}"

---

## 5. Required Resources & Apparatus
${exp.required_resources.map((r) => `- ${r}`).join("\n")}
`;

    const blob = new Blob([mdContent], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `experiment-protocol-${exp.id.slice(0, 8)}.md`;
    a.click();
    URL.revokeObjectURL(url);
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

  const totalCost = experiments.reduce((acc, e) => acc + (e.estimated_cost_usd || 0), 0);
  const totalWeeks = experiments.reduce((acc, e) => acc + (e.estimated_duration_weeks || 0), 0);
  const avgWeeks = experiments.length ? Math.round(totalWeeks / experiments.length) : 0;

  return (
    <div className="space-y-6">
      {/* Top Banner / Agent Control */}
      <Card accentBorder="blue" className="p-6 bg-navy-900/90 shadow-xl backdrop-blur-md">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <Badge variant="primary" size="sm" dot={isDesigningAll}>
                {isDesigningAll ? "Synthesizing Experimental Protocols..." : "Experiment Design Agent"}
              </Badge>
              {experiments.length > 0 && (
                <span className="text-[11px] font-mono text-emerald-400 flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {experiments.length} Protocols Active
                </span>
              )}
            </div>
            <h2 className="text-xl font-bold text-white tracking-tight flex items-center gap-2">
              <TestTube2 className="w-5 h-5 text-cyan-400" />
              Actionable Scientific Experimentation & Assay Design
            </h2>
            <p className="text-xs text-slate-300 max-w-2xl leading-relaxed">
              Synthesizes reproducible in-silico simulation workflows, baseline control benchmarks, quantitative evaluation metrics, and hardware/compute requirements for all selected hypotheses.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Quick Metrics */}
            <div className="flex items-center gap-3 text-xs font-mono bg-navy-950/80 px-3.5 py-2 rounded-xl border border-slate-800">
              <div className="text-center px-1">
                <span className="text-slate-500 block text-[10px] uppercase">Protocols</span>
                <span className="text-cyan-400 font-bold text-sm">{experiments.length}</span>
              </div>
              <div className="h-6 w-px bg-slate-800" />
              <div className="text-center px-1">
                <span className="text-slate-500 block text-[10px] uppercase">Est. Budget</span>
                <span className="text-emerald-400 font-bold text-sm">${totalCost.toLocaleString()}</span>
              </div>
              <div className="h-6 w-px bg-slate-800" />
              <div className="text-center px-1">
                <span className="text-slate-500 block text-[10px] uppercase">Avg Timeline</span>
                <span className="text-amber-400 font-bold text-sm">{avgWeeks} wks</span>
              </div>
            </div>

            <Button
              variant="glow"
              size="md"
              isLoading={isDesigningAll}
              onClick={handleDesignAll}
              leftIcon={<Sparkles className={`w-4 h-4 ${isDesigningAll ? "animate-spin" : ""}`} />}
            >
              {experiments.length === 0 ? "Design All Experiments" : "Regenerate All Protocols"}
            </Button>
          </div>
        </div>

        {/* Traceability Flow Indicator Banner */}
        <div className="mt-5 p-3.5 rounded-xl bg-navy-950/90 border border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs font-mono">
          <div className="flex items-center gap-2 text-slate-300">
            <GitBranch className="w-4 h-4 text-cyan-400" />
            <span className="font-semibold text-white">Full Lineage Chain:</span>
            <span className="text-slate-400">Papers & Patents (P3)</span>
            <span className="text-slate-600">➔</span>
            <span className="text-amber-400">Gaps (P5)</span>
            <span className="text-slate-600">➔</span>
            <span className="text-electric-400">Hypotheses (P6)</span>
            <span className="text-slate-600">➔</span>
            <span className="text-cyan-400 font-bold">Actionable Experiments (P7)</span>
            <span className="text-slate-600">➔</span>
            <span className="text-slate-500">Patent Check (P8)</span>
          </div>

          <span className="text-emerald-400 flex items-center gap-1.5 text-[11px]">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            Empirical Validation Ready
          </span>
        </div>

        {error && (
          <div className="mt-4 p-3 rounded-lg bg-rose-950/80 border border-rose-800 text-rose-300 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-400 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}
      </Card>

      {/* Empty State */}
      {experiments.length === 0 && !isDesigningAll && !loading && (
        <Card accentBorder="blue" className="p-12 text-center bg-navy-900/60 border-dashed border-slate-800">
          <div className="max-w-md mx-auto space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-cyan-600/20 text-cyan-400 border border-cyan-500/30 flex items-center justify-center mx-auto shadow-glow-sm">
              <TestTube2 className="w-7 h-7" />
            </div>
            <div className="space-y-1">
              <h3 className="text-lg font-bold text-white">No Experiment Protocols Synthesized Yet</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Click "Design All Experiments" to automatically generate reproducible experimental methodologies, evaluation metrics, and hardware requirements for all selected hypotheses.
              </p>
            </div>
            <Button
              variant="glow"
              size="lg"
              onClick={handleDesignAll}
              leftIcon={<Sparkles className="w-4 h-4" />}
            >
              Synthesize Experiment Protocols
            </Button>
          </div>
        </Card>
      )}

      {/* Experiments List */}
      {experiments.length > 0 && (
        <div className="space-y-6">
          <div className="flex items-center justify-between pb-1">
            <div className="flex items-center gap-2 text-xs text-slate-400 font-mono">
              <span className="text-cyan-400 font-bold">{experiments.length} Protocols Synthesized</span>
              <span>•</span>
              <span className="text-emerald-400">${totalCost.toLocaleString()} Estimated Total Budget</span>
              <span>•</span>
              <span>{totalWeeks} Cumulative Weeks</span>
            </div>

            {onNavigateToPatentCheck && (
              <Button
                variant="secondary"
                size="sm"
                onClick={onNavigateToPatentCheck}
                rightIcon={<ArrowRight className="w-3.5 h-3.5 text-cyan-400" />}
              >
                Proceed to Stage 6 (Patent Check)
              </Button>
            )}
          </div>

          <div className="grid grid-cols-1 gap-6">
            {experiments.map((exp, expIdx) => {
              const isExpanded = expandedId === exp.id;

              return (
                <div
                  key={exp.id}
                  className="rounded-2xl bg-navy-900/90 border border-slate-800 overflow-hidden shadow-xl transition-all"
                >
                  {/* Card Header Bar */}
                  <div className="p-5 bg-navy-950/90 border-b border-slate-800/80 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                    <div className="space-y-2 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-mono font-bold text-cyan-400 bg-cyan-950/80 px-2.5 py-0.5 rounded-md border border-cyan-800/60">
                          PROTOCOL #{expIdx + 1}
                        </span>
                        {getRiskBadge(exp.estimated_risk)}
                        <span className="text-xs font-mono text-emerald-300 bg-emerald-950/60 border border-emerald-800/50 px-2.5 py-0.5 rounded-full flex items-center gap-1">
                          <DollarSign className="w-3 h-3 text-emerald-400" />
                          Est. ${exp.estimated_cost_usd} USD
                        </span>
                        <span className="text-xs font-mono text-amber-300 bg-amber-950/60 border border-amber-800/50 px-2.5 py-0.5 rounded-full flex items-center gap-1">
                          <Clock className="w-3 h-3 text-amber-400" />
                          {exp.estimated_duration_weeks} Weeks Duration
                        </span>
                      </div>

                      <h3 className="text-lg font-bold text-white leading-snug">
                        {exp.title}
                      </h3>

                      {/* Parent Hypothesis & Gap Lineage */}
                      <div className="p-2.5 rounded-xl bg-navy-900/80 border border-slate-800/80 flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div className="flex items-center gap-2 text-slate-300 font-mono">
                          <GitBranch className="w-3.5 h-3.5 text-electric-400 flex-shrink-0" />
                          <span className="text-slate-400">Hypothesis:</span>
                          <span className="text-white font-medium line-clamp-1 italic">
                            "{exp.hypothesis_text}"
                          </span>
                        </div>

                        <button
                          onClick={() => setActiveProvenanceTrace(exp)}
                          className="text-[11px] font-mono text-cyan-400 hover:text-cyan-300 flex items-center gap-1 underline underline-offset-2 transition-colors focus:outline-none flex-shrink-0"
                        >
                          <Zap className="w-3 h-3" />
                          Inspect Full Lineage
                        </button>
                      </div>
                    </div>

                    {/* Header Action Buttons */}
                    <div className="flex items-center gap-2 flex-shrink-0 self-start md:self-center">
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => handleCopyJSON(exp)}
                        leftIcon={
                          copiedId === exp.id ? (
                            <Check className="w-3.5 h-3.5 text-emerald-400" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )
                        }
                      >
                        {copiedId === exp.id ? "Copied!" : "Copy JSON"}
                      </Button>

                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => handleDownloadMarkdown(exp)}
                        leftIcon={<Download className="w-3.5 h-3.5 text-cyan-400" />}
                      >
                        Export .md
                      </Button>

                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setExpandedId(isExpanded ? null : exp.id)}
                        rightIcon={
                          isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />
                        }
                      >
                        {isExpanded ? "Collapse" : "Expand"}
                      </Button>
                    </div>
                  </div>

                  {/* Expandable Protocol Details */}
                  {isExpanded && (
                    <div className="p-6 space-y-6 bg-navy-900/40 divide-y divide-slate-800/80">
                      {/* Section 1: Methodology */}
                      <div className="space-y-2">
                        <h4 className="text-xs font-mono uppercase tracking-wider text-cyan-400 font-bold flex items-center gap-1.5">
                          <FlaskConical className="w-4 h-4" />
                          1. Step-by-Step Methodology & Experimental Framework
                        </h4>
                        <div className="p-4 rounded-xl bg-navy-950/80 border border-slate-800 text-xs sm:text-sm text-slate-200 leading-relaxed">
                          {exp.methodology}
                        </div>
                      </div>

                      {/* Section 2: Structured Execution Phases Timeline */}
                      {exp.protocol_steps && exp.protocol_steps.length > 0 && (
                        <div className="pt-6 space-y-3">
                          <h4 className="text-xs font-mono uppercase tracking-wider text-electric-400 font-bold flex items-center gap-1.5">
                            <Layers className="w-4 h-4" />
                            2. Protocol Execution Timeline & Work Packages
                          </h4>

                          <div className="grid grid-cols-1 gap-3">
                            {exp.protocol_steps.map((step, sIdx) => (
                              <div
                                key={sIdx}
                                className="p-4 rounded-xl bg-navy-950/80 border border-slate-800/90 flex flex-col md:flex-row items-start md:items-center justify-between gap-4"
                              >
                                <div className="space-y-1.5 flex-1">
                                  <div className="flex items-center gap-2">
                                    <span className="w-5 h-5 rounded-full bg-electric-950 border border-electric-700 text-electric-400 font-mono text-xs flex items-center justify-center font-bold">
                                      {sIdx + 1}
                                    </span>
                                    <span className="text-sm font-bold text-white">
                                      {step.phase}
                                    </span>
                                  </div>
                                  <p className="text-xs text-slate-300 pl-7 leading-relaxed">
                                    {step.description}
                                  </p>
                                  {step.deliverables && (
                                    <p className="text-[11px] font-mono text-emerald-400 pl-7 pt-1">
                                      <strong>Deliverable:</strong> {step.deliverables}
                                    </p>
                                  )}
                                </div>

                                <div className="flex-shrink-0 pl-7 md:pl-0">
                                  <span className="text-xs font-mono text-amber-300 bg-amber-950/60 border border-amber-800/60 px-2.5 py-1 rounded-lg flex items-center gap-1">
                                    <Clock className="w-3 h-3 text-amber-400" />
                                    {step.duration_weeks} Weeks
                                  </span>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Section 3: Quantitative Evaluation Metrics Table */}
                      {exp.evaluation_metrics && exp.evaluation_metrics.length > 0 && (
                        <div className="pt-6 space-y-3">
                          <h4 className="text-xs font-mono uppercase tracking-wider text-emerald-400 font-bold flex items-center gap-1.5">
                            <BarChart3 className="w-4 h-4" />
                            3. Quantitative Evaluation Benchmarks & Baseline Controls
                          </h4>

                          <div className="rounded-xl border border-slate-800 overflow-hidden bg-navy-950/80 shadow-lg">
                            <div className="overflow-x-auto">
                              <table className="w-full text-left text-xs">
                                <thead>
                                  <tr className="bg-navy-900 border-b border-slate-800 text-slate-400 font-mono text-[11px] uppercase">
                                    <th className="p-3">Evaluation Metric</th>
                                    <th className="p-3">Baseline Control</th>
                                    <th className="p-3 text-emerald-400">Target Threshold</th>
                                    <th className="p-3">Unit</th>
                                    <th className="p-3">Validation Methodology</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-800/60 text-slate-200 font-mono">
                                  {exp.evaluation_metrics.map((m, mIdx) => (
                                    <tr key={mIdx} className="hover:bg-navy-900/50 transition-colors">
                                      <td className="p-3 font-semibold text-white">{m.name}</td>
                                      <td className="p-3 text-slate-400">{m.baseline || "—"}</td>
                                      <td className="p-3 font-bold text-emerald-400 bg-emerald-950/20">{m.target}</td>
                                      <td className="p-3 text-cyan-300">{m.unit || "—"}</td>
                                      <td className="p-3 text-slate-300 font-sans text-xs max-w-xs">{m.description || "—"}</td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Section 4: Expected Outcomes & Falsification Boundary */}
                      <div className="pt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
                        {/* Expected Outcomes */}
                        <div className="p-4 rounded-xl bg-navy-950/80 border border-emerald-900/60 space-y-1.5">
                          <span className="text-[11px] font-mono text-emerald-400 uppercase font-bold flex items-center gap-1.5">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                            Expected Outcomes & Success Benchmark
                          </span>
                          <p className="text-xs text-slate-300 leading-relaxed">
                            {exp.expected_outcomes}
                          </p>
                        </div>

                        {/* Refutation / Falsification Criteria */}
                        <div className="p-4 rounded-xl bg-navy-950/80 border border-rose-950/80 space-y-1.5">
                          <span className="text-[11px] font-mono text-rose-400 uppercase font-bold flex items-center gap-1.5">
                            <ShieldAlert className="w-3.5 h-3.5 text-rose-400" />
                            Refutation / Falsification Boundary
                          </span>
                          <p className="text-xs text-slate-300 leading-relaxed italic">
                            "{exp.falsification_criteria}"
                          </p>
                        </div>
                      </div>

                      {/* Section 5: Required Resources & Apparatus */}
                      {exp.required_resources && exp.required_resources.length > 0 && (
                        <div className="pt-6 space-y-3">
                          <h4 className="text-xs font-mono uppercase tracking-wider text-slate-400 font-bold flex items-center gap-1.5">
                            <Cpu className="w-4 h-4 text-cyan-400" />
                            4. Required Apparatus, Sensors, Compute & Datasets
                          </h4>

                          <div className="flex flex-wrap gap-2">
                            {exp.required_resources.map((res, rIdx) => (
                              <span
                                key={rIdx}
                                className="text-xs font-mono text-slate-200 bg-navy-950 px-3 py-1.5 rounded-lg border border-slate-800 flex items-center gap-1.5 shadow-sm"
                              >
                                <span className="w-1.5 h-1.5 rounded-full bg-cyan-400" />
                                {res}
                              </span>
                            ))}
                          </div>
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

      {/* Provenance & Lineage Modal */}
      {activeProvenanceTrace && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md animate-fade-in">
          <Card className="max-w-2xl w-full p-6 bg-navy-900 border border-cyan-600/50 shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="p-2.5 rounded-xl bg-cyan-950 border border-cyan-700 text-cyan-400">
                  <GitBranch className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-base font-bold text-white">Full Scientific Lineage & Verification Chain</h4>
                  <p className="text-xs text-slate-400 font-mono">Literature ➔ Gap ➔ Hypothesis ➔ Experiment</p>
                </div>
              </div>

              <button
                onClick={() => setActiveProvenanceTrace(null)}
                className="text-slate-400 hover:text-white text-xs font-mono px-2 py-1 rounded-md bg-navy-950 border border-slate-800"
              >
                ✕ Close
              </button>
            </div>

            <div className="space-y-4">
              {/* Step 1: Gap */}
              <div className="p-4 rounded-xl bg-navy-950 border border-amber-800/60 space-y-1.5">
                <span className="text-xs font-mono text-amber-400 font-bold flex items-center gap-1.5">
                  <span className="w-5 h-5 rounded-full bg-amber-950 border border-amber-600 flex items-center justify-center text-[10px]">1</span>
                  PARENT RESEARCH GAP (Phase 5)
                </span>
                <h5 className="text-sm font-bold text-white">{activeProvenanceTrace.gap_title}</h5>
                <span className="text-[10px] font-mono text-amber-300 bg-amber-950 px-2 py-0.5 rounded-full border border-amber-800">
                  {activeProvenanceTrace.gap_type_display || activeProvenanceTrace.gap_type}
                </span>
              </div>

              {/* Step 2: Hypothesis */}
              <div className="p-4 rounded-xl bg-navy-950 border border-electric-700/60 space-y-1.5">
                <span className="text-xs font-mono text-electric-400 font-bold flex items-center gap-1.5">
                  <span className="w-5 h-5 rounded-full bg-electric-950 border border-electric-600 flex items-center justify-center text-[10px]">2</span>
                  FALSIFIABLE HYPOTHESIS (Phase 6)
                </span>
                <p className="text-sm font-semibold text-white leading-relaxed">
                  "{activeProvenanceTrace.hypothesis_text}"
                </p>
              </div>

              {/* Step 3: Experiment Design Protocol */}
              <div className="p-4 rounded-xl bg-navy-950 border border-cyan-600/60 space-y-1.5">
                <span className="text-xs font-mono text-cyan-400 font-bold flex items-center gap-1.5">
                  <span className="w-5 h-5 rounded-full bg-cyan-950 border border-cyan-600 flex items-center justify-center text-[10px]">3</span>
                  ACTIONABLE EXPERIMENT PROTOCOL (Phase 7)
                </span>
                <h5 className="text-sm font-bold text-white">{activeProvenanceTrace.title}</h5>
                <div className="flex items-center gap-2 text-xs font-mono pt-1">
                  <span className="text-emerald-400">${activeProvenanceTrace.estimated_cost_usd} USD</span>
                  <span>•</span>
                  <span className="text-amber-400">{activeProvenanceTrace.estimated_duration_weeks} Weeks</span>
                  <span>•</span>
                  <span className="text-cyan-300">{activeProvenanceTrace.risk_display || activeProvenanceTrace.estimated_risk}</span>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end pt-2">
              <Button variant="glow" size="sm" onClick={() => setActiveProvenanceTrace(null)}>
                Close Trace
              </Button>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
