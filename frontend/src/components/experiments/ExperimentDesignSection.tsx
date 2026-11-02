"use client";

import React, { useEffect, useState, useCallback } from "react";
import {
  TestTube2,
  Sparkles,
  RefreshCw,
  AlertCircle,
  Clock,
  DollarSign,
  ShieldAlert,
  Target,
  ArrowRight,
  GitBranch,
  Layers,
  Cpu,
  Download,
  Copy,
  Check,
  ChevronDown,
  ChevronUp,
  FlaskConical,
  ShieldCheck,
  BarChart3,
  ExternalLink,
  Plus,
  TrendingUp,
  HelpCircle,
  Activity,
  CheckCircle2,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { fetchApi } from "@/lib/api";
import { VirtualExperimentSimulator } from "./VirtualExperimentSimulator";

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
  const [activeSimulatorExpId, setActiveSimulatorExpId] = useState<string | null>(null);

  // Provenance modal
  const [activeProvenanceTrace, setActiveProvenanceTrace] = useState<ExperimentDesign | null>(null);

  const fetchExperiments = useCallback(async () => {
    if (!projectId) return;
    setLoading(true);
    try {
      const data = await fetchApi<ExperimentDesign[]>(
        `/api/projects/${projectId}/experiments/`
      );
      setExperiments(data);
      if (data.length > 0 && !expandedId) {
        setExpandedId(data[0].id);
      }
    } catch (err: any) {
      console.error("Failed to load experiments", err);
    } finally {
      setLoading(false);
    }
  }, [projectId, expandedId]);

  useEffect(() => {
    fetchExperiments();
  }, [fetchExperiments]);

  const handleDesignAll = async () => {
    setError(null);
    setIsDesigningAll(true);
    try {
      await fetchApi(`/api/projects/${projectId}/design-all-experiments/`, {
        method: "POST",
      });
      await fetchExperiments();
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

  const totalCost = experiments.reduce((acc, e) => acc + (e.estimated_cost_usd || 0), 0);
  const totalWeeks = experiments.reduce((acc, e) => acc + (e.estimated_duration_weeks || 0), 0);
  const avgWeeks = experiments.length ? Math.round(totalWeeks / experiments.length) : 0;

  return (
    <div className="space-y-6">
      {/* Top Banner / Agent Control */}
      <Card accentBorder="purple" className="p-6 bg-[#FFFFFF] border border-[#EDE9FE] shadow-sm">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <Badge variant="primary" size="sm" dot={isDesigningAll}>
                {isDesigningAll ? "Synthesizing Experimental Protocols..." : "Experiment Design Agent"}
              </Badge>
              {experiments.length > 0 && (
                <span className="text-[11px] font-mono text-[#059669] flex items-center gap-1 font-semibold">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {experiments.length} Protocols Active
                </span>
              )}
            </div>
            <h2 className="text-xl font-bold text-[#0F172A] tracking-tight flex items-center gap-2">
              <TestTube2 className="w-5 h-5 text-[#4C1D95]" />
              Actionable Scientific Experimentation & Assay Design
            </h2>
            <p className="text-xs text-[#334155] max-w-2xl leading-relaxed">
              Synthesizes reproducible in-silico simulation workflows, baseline control benchmarks, quantitative evaluation metrics, and hardware/compute requirements for all selected hypotheses.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Quick Metrics */}
            <div className="flex items-center gap-3 text-xs font-mono bg-[#F8FAFC] px-3.5 py-2 rounded-xl border border-[#E2E8F0]">
              <div className="text-center px-1">
                <span className="text-[#64748B] block text-[10px] uppercase font-semibold">Protocols</span>
                <span className="text-[#4C1D95] font-bold text-sm">{experiments.length}</span>
              </div>
              <div className="h-6 w-px bg-[#CBD5E1]" />
              <div className="text-center px-1">
                <span className="text-[#64748B] block text-[10px] uppercase font-semibold">Est. Budget</span>
                <span className="text-[#047857] font-bold text-sm">${totalCost.toLocaleString()}</span>
              </div>
              <div className="h-6 w-px bg-[#CBD5E1]" />
              <div className="text-center px-1">
                <span className="text-[#64748B] block text-[10px] uppercase font-semibold">Avg Timeline</span>
                <span className="text-[#B45309] font-bold text-sm">{avgWeeks} wks</span>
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
        <div className="mt-5 p-3.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] flex flex-wrap items-center justify-between gap-3 text-xs font-mono">
          <div className="flex items-center gap-2 text-[#334155]">
            <GitBranch className="w-4 h-4 text-[#4C1D95]" />
            <span className="font-bold text-[#0F172A]">Full Lineage Chain:</span>
            <span className="text-[#475569]">Papers & Patents</span>
            <span className="text-[#4C1D95] font-bold">➔</span>
            <span className="text-[#B45309] font-bold">Gaps</span>
            <span className="text-[#4C1D95] font-bold">➔</span>
            <span className="text-[#3B0764] font-bold">Hypotheses</span>
            <span className="text-[#4C1D95] font-bold">➔</span>
            <span className="text-[#4C1D95] font-bold">Actionable Experiments</span>
          </div>

          {onNavigateToPatentCheck && (
            <Button
              variant="secondary"
              size="sm"
              onClick={onNavigateToPatentCheck}
              rightIcon={<ArrowRight className="w-3.5 h-3.5 text-[#4C1D95]" />}
            >
              Proceed to Stage 6 (Patent Check)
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

      {/* Empty State */}
      {experiments.length === 0 && !isDesigningAll && !loading && (
        <Card accentBorder="purple" className="p-12 text-center bg-[#FFFFFF] border-dashed border-[#CBD5E1] shadow-xs">
          <div className="max-w-md mx-auto space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-[#F5F3FF] text-[#4C1D95] border border-[#DDD6FE] flex items-center justify-center mx-auto shadow-xs">
              <TestTube2 className="w-7 h-7" />
            </div>
            <div className="space-y-1">
              <h3 className="text-lg font-bold text-[#0F172A]">No Experiment Protocols Synthesized Yet</h3>
              <p className="text-xs text-[#475569] leading-relaxed">
                Trigger the Experiment Design Agent to automatically convert your selected hypotheses into comprehensive lab protocols, Gantt work packages, and simulation parameters.
              </p>
            </div>
            <Button
              variant="glow"
              size="lg"
              onClick={handleDesignAll}
              leftIcon={<Sparkles className="w-4 h-4" />}
            >
              Synthesize Protocols for Selected Hypotheses
            </Button>
          </div>
        </Card>
      )}

      {/* Experiments List */}
      {experiments.length > 0 && (
        <div className="space-y-6">
          <div className="flex items-center justify-between pb-1">
            <div className="flex items-center gap-2 text-xs text-[#64748B] font-mono">
              <span className="text-[#4C1D95] font-bold">{experiments.length} Protocols Synthesized</span>
              <span>•</span>
              <span className="text-[#047857] font-semibold">${totalCost.toLocaleString()} Estimated Total Budget</span>
              <span>•</span>
              <span>{totalWeeks} Cumulative Weeks</span>
            </div>

            {onNavigateToPatentCheck && (
              <Button
                variant="secondary"
                size="sm"
                onClick={onNavigateToPatentCheck}
                rightIcon={<ArrowRight className="w-3.5 h-3.5 text-[#4C1D95]" />}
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
                  className="rounded-2xl bg-[#FFFFFF] border border-[#EDE9FE] overflow-hidden shadow-xs transition-all"
                >
                  {/* Card Header Bar */}
                  <div className="p-5 bg-[#F8FAFC] border-b border-[#E2E8F0] flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                    <div className="space-y-2 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-mono font-bold text-[#3B0764] bg-[#F5F3FF] px-2.5 py-0.5 rounded-md border border-[#DDD6FE]">
                          PROTOCOL #{expIdx + 1}
                        </span>
                        {getRiskBadge(exp.estimated_risk)}
                        <span className="text-xs font-mono text-[#047857] bg-[#ECFDF5] border border-[#A7F3D0] px-2.5 py-0.5 rounded-full flex items-center gap-1 font-bold">
                          <DollarSign className="w-3 h-3 text-[#059669]" />
                          Est. ${exp.estimated_cost_usd} USD
                        </span>
                        <span className="text-xs font-mono text-[#B45309] bg-[#FFFBEB] border border-[#FDE68A] px-2.5 py-0.5 rounded-full flex items-center gap-1 font-bold">
                          <Clock className="w-3 h-3 text-[#D97706]" />
                          {exp.estimated_duration_weeks} Weeks Duration
                        </span>
                      </div>

                      <h3 className="text-lg font-bold text-[#0F172A] leading-snug">
                        {exp.title}
                      </h3>

                      {/* Parent Hypothesis & Gap Lineage */}
                      <div className="p-2.5 rounded-xl bg-[#FFFFFF] border border-[#EDE9FE] flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div className="flex items-center gap-2 text-[#334155] font-mono">
                          <GitBranch className="w-3.5 h-3.5 text-[#4C1D95] flex-shrink-0" />
                          <span className="text-[#64748B]">Hypothesis:</span>
                          <span className="text-[#0F172A] font-medium line-clamp-1 italic">
                            "{exp.hypothesis_text}"
                          </span>
                        </div>

                        <button
                          onClick={() => setActiveProvenanceTrace(exp)}
                          className="text-[11px] font-mono text-[#4C1D95] hover:text-[#3B0764] font-bold flex items-center gap-1 underline underline-offset-2 transition-colors focus:outline-none flex-shrink-0"
                        >
                          <Sparkles className="w-3 h-3" />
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
                            <Check className="w-3.5 h-3.5 text-[#047857]" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )
                        }
                      >
                        {copiedId === exp.id ? "Copied!" : "JSON"}
                      </Button>

                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => handleDownloadMarkdown(exp)}
                        leftIcon={<Download className="w-3.5 h-3.5 text-[#4C1D95]" />}
                      >
                        .md
                      </Button>

                      <Button
                        variant={activeSimulatorExpId === exp.id ? "primary" : "secondary"}
                        size="sm"
                        onClick={() => setActiveSimulatorExpId(activeSimulatorExpId === exp.id ? null : exp.id)}
                        leftIcon={
                          <Activity
                            className={`w-3.5 h-3.5 ${
                              activeSimulatorExpId === exp.id ? "text-white" : "text-[#4C1D95]"
                            }`}
                          />
                        }
                        className={
                          activeSimulatorExpId === exp.id
                            ? "bg-[#4C1D95] text-white"
                            : "text-[#4C1D95] hover:bg-[#F5F3FF]"
                        }
                      >
                        {activeSimulatorExpId === exp.id ? "Hide Sim" : "⚡ Simulate"}
                      </Button>

                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setExpandedId(isExpanded ? null : exp.id)}
                        rightIcon={
                          isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />
                        }
                      >
                        {isExpanded ? "Collapse" : "Protocol Steps"}
                      </Button>
                    </div>
                  </div>

                  {/* Expanded Protocol Details */}
                  {isExpanded && (
                    <div className="p-6 space-y-6 bg-[#FFFFFF] divide-y divide-[#F1F5F9]">
                      {/* Methodology Section */}
                      <div className="space-y-2">
                        <h4 className="text-xs font-mono uppercase tracking-wider text-[#4C1D95] font-bold flex items-center gap-1.5">
                          <FlaskConical className="w-4 h-4" /> 1. Comprehensive Methodology & Experimental Controls
                        </h4>
                        <div className="p-4 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-xs sm:text-sm text-[#334155] leading-relaxed">
                          {exp.methodology}
                        </div>
                      </div>

                      {/* Work Packages Timeline */}
                      {exp.protocol_steps && exp.protocol_steps.length > 0 && (
                        <div className="pt-6 space-y-3">
                          <h4 className="text-xs font-mono uppercase tracking-wider text-[#4C1D95] font-bold flex items-center gap-1.5">
                            <Layers className="w-4 h-4" /> 2. Chronological Protocol Steps & Deliverables
                          </h4>
                          <div className="grid grid-cols-1 gap-3">
                            {exp.protocol_steps.map((step, sIdx) => (
                              <div
                                key={sIdx}
                                className="p-4 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] flex flex-col md:flex-row items-start md:items-center justify-between gap-3"
                              >
                                <div className="space-y-1 flex-1">
                                  <div className="flex items-center gap-2">
                                    <span className="w-5 h-5 rounded-full bg-[#EDE9FE] border border-[#4C1D95] text-[#4C1D95] font-mono text-xs flex items-center justify-center font-bold">
                                      {sIdx + 1}
                                    </span>
                                    <span className="text-sm font-bold text-[#0F172A]">
                                      Phase {sIdx + 1}: {step.phase}
                                    </span>
                                  </div>
                                  <p className="text-xs text-[#334155] pl-7 leading-relaxed">
                                    {step.description}
                                  </p>
                                  {step.deliverables && (
                                    <div className="pl-7 pt-1 flex items-center gap-1 text-[11px] font-mono text-[#047857]">
                                      <Check className="w-3 h-3" />
                                      <span>Milestone: {step.deliverables}</span>
                                    </div>
                                  )}
                                </div>

                                <div className="pl-7 md:pl-0 flex-shrink-0">
                                  <span className="text-xs font-mono text-[#B45309] bg-[#FFFBEB] border border-[#FDE68A] px-2.5 py-1 rounded-lg flex items-center gap-1 font-bold">
                                    <Clock className="w-3.5 h-3.5 text-[#D97706]" />
                                    {step.duration_weeks} Weeks
                                  </span>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Evaluation Metrics Table */}
                      {exp.evaluation_metrics && exp.evaluation_metrics.length > 0 && (
                        <div className="pt-6 space-y-3">
                          <h4 className="text-xs font-mono uppercase tracking-wider text-[#047857] font-bold flex items-center gap-1.5">
                            <BarChart3 className="w-4 h-4" /> 3. Quantitative Validation Metrics & Acceptance Criteria
                          </h4>
                          <div className="rounded-xl border border-[#E2E8F0] overflow-hidden bg-[#FFFFFF] shadow-xs">
                            <div className="overflow-x-auto">
                              <table className="w-full text-left text-xs">
                                <thead>
                                  <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#64748B] font-mono text-[11px] uppercase font-bold">
                                    <th className="p-3">Metric Name</th>
                                    <th className="p-3">Baseline Control</th>
                                    <th className="p-3 text-[#047857]">Target Success Threshold</th>
                                    <th className="p-3">Unit</th>
                                    <th className="p-3">Methodology Verification</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-[#F1F5F9] text-[#334155] font-mono">
                                  {exp.evaluation_metrics.map((m, mIdx) => (
                                    <tr key={mIdx} className="hover:bg-[#F8FAFC] transition-colors">
                                      <td className="p-3 font-bold text-[#0F172A]">{m.name}</td>
                                      <td className="p-3 text-[#64748B]">{m.baseline || "—"}</td>
                                      <td className="p-3 font-bold text-[#047857]">{m.target}</td>
                                      <td className="p-3 text-[#3B0764] font-semibold">{m.unit || "—"}</td>
                                      <td className="p-3 text-[#475569] font-sans text-xs max-w-xs">{m.description || "—"}</td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Expected Outcomes & Falsification */}
                      <div className="pt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="p-4 rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] space-y-1.5">
                          <span className="text-[10px] font-mono text-[#047857] uppercase font-bold flex items-center gap-1">
                            <Check className="w-3.5 h-3.5" /> Expected Scientific Outcomes:
                          </span>
                          <p className="text-xs text-[#065F46] leading-relaxed">
                            {exp.expected_outcomes}
                          </p>
                        </div>

                        <div className="p-4 rounded-xl bg-[#FEF2F2] border border-[#FECACA] space-y-1.5">
                          <span className="text-[10px] font-mono text-[#B91C1C] uppercase font-bold flex items-center gap-1">
                            <ShieldAlert className="w-3.5 h-3.5 text-[#DC2626]" /> Empirical Refutation Criteria:
                          </span>
                          <p className="text-xs text-[#7F1D1D] leading-relaxed italic">
                            "{exp.falsification_criteria}"
                          </p>
                        </div>
                      </div>

                      {/* Required Resources */}
                      {exp.required_resources && exp.required_resources.length > 0 && (
                        <div className="pt-6 space-y-2">
                          <h4 className="text-xs font-mono uppercase tracking-wider text-[#64748B] font-bold flex items-center gap-1.5">
                            <Cpu className="w-4 h-4 text-[#4C1D95]" /> 4. Required Hardware, Wet-Lab & Compute Resources
                          </h4>
                          <div className="flex flex-wrap gap-2">
                            {exp.required_resources.map((r, rIdx) => (
                              <span
                                key={rIdx}
                                className="text-xs font-mono text-[#334155] bg-[#F1F5F9] px-3 py-1.5 rounded-lg border border-[#CBD5E1] flex items-center gap-1.5 font-medium"
                              >
                                <span className="w-1.5 h-1.5 rounded-full bg-[#4C1D95]" />
                                {r}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* In-Silico Virtual Experiment Simulator */}
                  {activeSimulatorExpId === exp.id && (
                    <div className="p-4 sm:p-6 bg-[#F8FAFC] border-t border-[#E2E8F0]">
                      <VirtualExperimentSimulator
                        experimentId={exp.id}
                        experimentTitle={exp.title}
                        evaluationMetrics={exp.evaluation_metrics}
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Quick Trigger Simulator for first experiment */}
          {experiments.length > 0 && !activeSimulatorExpId && (
            <Card className="p-6 bg-[#FFFFFF] border border-[#EDE9FE] shadow-xs text-center space-y-3">
              <div className="max-w-xl mx-auto space-y-1">
                <h4 className="text-base font-bold text-[#0F172A] flex items-center justify-center gap-2">
                  <Activity className="w-4 h-4 text-[#4C1D95]" />
                  In-Silico Virtual Experiment Simulator Ready
                </h4>
                <p className="text-xs text-[#475569] leading-relaxed">
                  Run Monte Carlo sampling, Welch's t-test hypothesis validation, power calculations, and interactive dual-curve probability density plots directly inside your workspace.
                </p>
              </div>
              <div>
                <Button
                  variant="glow"
                  size="sm"
                  onClick={() => setActiveSimulatorExpId(experiments[0].id)}
                  leftIcon={<Activity className="w-4 h-4" />}
                >
                  Simulate Protocol #1 ({experiments[0].evaluation_metrics?.[0]?.name || "Primary Metric"})
                </Button>
              </div>
            </Card>
          )}
        </div>
      )}

      {/* Provenance & Lineage Modal */}
      {activeProvenanceTrace && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fade-in">
          <Card className="max-w-2xl w-full p-6 bg-[#FFFFFF] border border-[#EDE9FE] shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-[#EDE9FE]">
              <div className="flex items-center gap-2.5">
                <div className="p-2.5 rounded-xl bg-[#F5F3FF] border border-[#DDD6FE] text-[#4C1D95]">
                  <GitBranch className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-base font-bold text-[#0F172A]">Full Scientific Lineage & Verification Chain</h4>
                  <p className="text-xs text-[#64748B] font-mono">Literature ➔ Gap ➔ Hypothesis ➔ Experiment</p>
                </div>
              </div>

              <button
                onClick={() => setActiveProvenanceTrace(null)}
                className="text-[#64748B] hover:text-[#0F172A] text-xs font-mono px-2 py-1 rounded-md bg-[#F1F5F9] border border-[#CBD5E1]"
              >
                ✕ Close
              </button>
            </div>

            <div className="space-y-4">
              {/* Step 1: Gap */}
              <div className="p-4 rounded-xl bg-[#FFFBEB] border border-[#FDE68A] space-y-1.5">
                <span className="text-xs font-mono text-[#92400E] font-bold flex items-center gap-1.5">
                  <span className="w-5 h-5 rounded-full bg-[#FEF3C7] border border-[#F59E0B] flex items-center justify-center text-[10px]">1</span>
                  PARENT RESEARCH GAP
                </span>
                <h5 className="text-sm font-bold text-[#0F172A]">{activeProvenanceTrace.gap_title}</h5>
                <span className="text-[10px] font-mono text-[#92400E] bg-[#FEF3C7] px-2 py-0.5 rounded-full border border-[#FDE68A] font-semibold">
                  {activeProvenanceTrace.gap_type_display || activeProvenanceTrace.gap_type}
                </span>
              </div>

              {/* Step 2: Hypothesis */}
              <div className="p-4 rounded-xl bg-[#F5F3FF] border border-[#DDD6FE] space-y-1.5">
                <span className="text-xs font-mono text-[#3B0764] font-bold flex items-center gap-1.5">
                  <span className="w-5 h-5 rounded-full bg-[#EDE9FE] border border-[#4C1D95] flex items-center justify-center text-[10px]">2</span>
                  FALSIFIABLE HYPOTHESIS
                </span>
                <p className="text-sm font-bold text-[#0F172A] leading-relaxed">
                  "{activeProvenanceTrace.hypothesis_text}"
                </p>
              </div>

              {/* Step 3: Experiment Design Protocol */}
              <div className="p-4 rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] space-y-1.5">
                <span className="text-xs font-mono text-[#047857] font-bold flex items-center gap-1.5">
                  <span className="w-5 h-5 rounded-full bg-[#D1FAE5] border border-[#059669] flex items-center justify-center text-[10px]">3</span>
                  ACTIONABLE EXPERIMENT PROTOCOL
                </span>
                <h5 className="text-sm font-bold text-[#0F172A]">{activeProvenanceTrace.title}</h5>
                <div className="flex items-center gap-2 text-xs font-mono pt-1">
                  <span className="text-[#047857] font-bold">${activeProvenanceTrace.estimated_cost_usd} USD</span>
                  <span>•</span>
                  <span className="text-[#B45309] font-bold">{activeProvenanceTrace.estimated_duration_weeks} Weeks</span>
                  <span>•</span>
                  <span className="text-[#3B0764] font-semibold">{activeProvenanceTrace.risk_display || activeProvenanceTrace.estimated_risk}</span>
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
