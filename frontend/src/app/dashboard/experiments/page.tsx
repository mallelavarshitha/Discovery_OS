"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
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
  Activity,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { fetchApi } from "@/lib/api";
import { VirtualExperimentSimulator } from "@/components/experiments/VirtualExperimentSimulator";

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

export default function ExperimentsPage() {
  const [experiments, setExperiments] = useState<ExperimentDesign[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [activeSimulatorExpId, setActiveSimulatorExpId] = useState<string | null>(null);

  const fetchExperiments = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchApi<ExperimentDesign[]>("/api/experiments/");
      setExperiments(data);
      if (data.length > 0) {
        setExpandedId(data[0].id);
      }
    } catch (err: any) {
      console.error("Failed to fetch experiments", err);
      setError(err?.detail || "Failed to load experiment designs.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchExperiments();
  }, []);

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
    <div className="space-y-6 animate-fade-in">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-2 border-b border-[#EDE9FE]">
        <div>
          <div className="flex items-center gap-2">
            <Badge variant="primary" size="sm">
              Phase 7 • Autonomous Protocol Execution
            </Badge>
          </div>
          <h1 className="text-2xl font-bold text-[#0F172A] tracking-tight flex items-center gap-2 mt-1">
            <TestTube2 className="w-6 h-6 text-[#4C1D95]" />
            Experiment Protocols & Pipeline Execution
          </h1>
          <p className="text-xs sm:text-sm text-[#475569]">
            Synthesized experimental methodologies, quantitative baseline benchmarks, and execution budgets.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Button
            variant="secondary"
            size="sm"
            onClick={fetchExperiments}
            leftIcon={<RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />}
          >
            Refresh
          </Button>
          <Link href="/dashboard/projects">
            <Button variant="glow" size="sm" leftIcon={<Plus className="w-4 h-4" />}>
              Open Project Workspace
            </Button>
          </Link>
        </div>
      </div>

      {/* Aggregated Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card accentBorder="purple" className="p-4 bg-[#FFFFFF] border border-[#EDE9FE] shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono text-[#64748B] uppercase font-bold">Active Protocols</span>
            <TestTube2 className="w-4 h-4 text-[#4C1D95]" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-[#0F172A]">{experiments.length}</span>
            <span className="text-xs text-[#64748B] font-mono">Designed</span>
          </div>
        </Card>

        <Card accentBorder="purple" className="p-4 bg-[#FFFFFF] border border-[#EDE9FE] shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono text-[#64748B] uppercase font-bold">Total Est. Budget</span>
            <DollarSign className="w-4 h-4 text-[#047857]" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-[#047857]">${totalCost.toLocaleString()}</span>
            <span className="text-xs text-[#64748B] font-mono">USD Total</span>
          </div>
        </Card>

        <Card accentBorder="purple" className="p-4 bg-[#FFFFFF] border border-[#EDE9FE] shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono text-[#64748B] uppercase font-bold">Average Duration</span>
            <Clock className="w-4 h-4 text-[#B45309]" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-[#B45309]">{avgWeeks}</span>
            <span className="text-xs text-[#64748B] font-mono">Weeks / protocol</span>
          </div>
        </Card>

        <Card accentBorder="purple" className="p-4 bg-[#FFFFFF] border border-[#EDE9FE] shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono text-[#64748B] uppercase font-bold">Lineage Proof</span>
            <ShieldCheck className="w-4 h-4 text-[#4C1D95]" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-[#4C1D95]">100%</span>
            <span className="text-xs text-[#64748B] font-mono">Grounded</span>
          </div>
        </Card>
      </div>

      {loading ? (
        <div className="min-h-[260px] flex flex-col items-center justify-center space-y-3">
          <RefreshCw className="w-6 h-6 animate-spin text-[#4C1D95]" />
          <p className="text-xs text-[#64748B] font-mono">Loading Experiment Designs...</p>
        </div>
      ) : error ? (
        <div className="p-6 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm flex items-start gap-3">
          <AlertCircle className="w-5 h-5 flex-shrink-0 text-rose-600" />
          <div>
            <h4 className="font-bold">Error loading experiments</h4>
            <p className="text-xs text-rose-700 mt-1">{error}</p>
          </div>
        </div>
      ) : experiments.length === 0 ? (
        <Card accentBorder="purple" className="p-12 text-center bg-[#FFFFFF] border-dashed border-[#CBD5E1] shadow-xs">
          <div className="max-w-md mx-auto space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-[#F5F3FF] text-[#4C1D95] border border-[#DDD6FE] flex items-center justify-center mx-auto shadow-xs">
              <TestTube2 className="w-7 h-7" />
            </div>
            <div className="space-y-1">
              <h3 className="text-lg font-bold text-[#0F172A]">No Experiment Protocols Found</h3>
              <p className="text-xs text-[#475569] leading-relaxed">
                You haven't generated any experimental protocols yet. Navigate to your active Project Workspace and trigger the <strong>Experiment Design Agent (Stage 5)</strong>.
              </p>
            </div>
            <Link href="/dashboard/projects">
              <Button variant="glow" size="md" rightIcon={<ArrowRight className="w-4 h-4" />}>
                Go to Projects
              </Button>
            </Link>
          </div>
        </Card>
      ) : (
        <div className="space-y-4">
          {experiments.map((exp, idx) => {
            const isExpanded = expandedId === exp.id;

            return (
              <div
                key={exp.id}
                className="rounded-2xl bg-[#FFFFFF] border border-[#EDE9FE] overflow-hidden shadow-xs transition-all"
              >
                {/* Protocol Card Header */}
                <div className="p-5 bg-[#F8FAFC] border-b border-[#E2E8F0] flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                  <div className="space-y-2 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-mono font-bold text-[#3B0764] bg-[#F5F3FF] px-2.5 py-0.5 rounded-md border border-[#DDD6FE]">
                        PROTOCOL #{idx + 1}
                      </span>
                      {getRiskBadge(exp.estimated_risk)}
                      <span className="text-xs font-mono text-[#047857] bg-[#ECFDF5] border border-[#A7F3D0] px-2.5 py-0.5 rounded-full flex items-center gap-1 font-bold">
                        <DollarSign className="w-3 h-3 text-[#059669]" />
                        ${exp.estimated_cost_usd} USD
                      </span>
                      <span className="text-xs font-mono text-[#B45309] bg-[#FFFBEB] border border-[#FDE68A] px-2.5 py-0.5 rounded-full flex items-center gap-1 font-bold">
                        <Clock className="w-3 h-3 text-[#D97706]" />
                        {exp.estimated_duration_weeks} Weeks
                      </span>
                    </div>

                    <h3 className="text-base sm:text-lg font-bold text-[#0F172A] leading-snug">
                      {exp.title}
                    </h3>

                    {/* Lineage Info */}
                    <div className="flex items-center gap-2 text-xs font-mono text-[#64748B]">
                      <GitBranch className="w-3.5 h-3.5 text-[#4C1D95]" />
                      <span className="text-[#64748B] font-semibold">Hypothesis:</span>
                      <span className="text-[#334155] line-clamp-1 italic">"{exp.hypothesis_text}"</span>
                    </div>
                  </div>

                  {/* Header Actions */}
                  <div className="flex items-center gap-2 flex-shrink-0">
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

                    <Link href={`/dashboard/projects/${exp.project}`}>
                      <Button variant="outline" size="sm" rightIcon={<ExternalLink className="w-3.5 h-3.5" />}>
                        Project
                      </Button>
                    </Link>

                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setExpandedId(isExpanded ? null : exp.id)}
                      rightIcon={
                        isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />
                      }
                    >
                      {isExpanded ? "Collapse" : "Details"}
                    </Button>
                  </div>
                </div>

                {/* Expanded Details */}
                {isExpanded && (
                  <div className="p-6 space-y-6 bg-[#FFFFFF] divide-y divide-[#F1F5F9]">
                    {/* Methodology */}
                    <div className="space-y-2">
                      <h4 className="text-xs font-mono uppercase text-[#4C1D95] font-bold flex items-center gap-1.5">
                        <FlaskConical className="w-4 h-4" /> 1. Step-by-Step Methodology
                      </h4>
                      <div className="p-4 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-xs sm:text-sm text-[#334155] leading-relaxed">
                        {exp.methodology}
                      </div>
                    </div>

                    {/* Protocol Steps */}
                    {exp.protocol_steps && exp.protocol_steps.length > 0 && (
                      <div className="pt-6 space-y-3">
                        <h4 className="text-xs font-mono uppercase text-[#4C1D95] font-bold flex items-center gap-1.5">
                          <Layers className="w-4 h-4" /> 2. Work Packages & Execution Timeline
                        </h4>
                        <div className="grid grid-cols-1 gap-3">
                          {exp.protocol_steps.map((step, sIdx) => (
                            <div
                              key={sIdx}
                              className="p-4 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] flex flex-col md:flex-row items-start md:items-center justify-between gap-3"
                            >
                              <div className="space-y-1 flex-1">
                                <div className="flex items-center gap-2 font-bold text-[#0F172A] text-sm">
                                  <span className="w-5 h-5 rounded-full bg-[#EDE9FE] border border-[#4C1D95] text-[#4C1D95] font-mono text-xs flex items-center justify-center font-bold">
                                    {sIdx + 1}
                                  </span>
                                  <span>{step.phase}</span>
                                </div>
                                <p className="text-xs text-[#334155] pl-7">{step.description}</p>
                                {step.deliverables && (
                                  <p className="text-[11px] font-mono text-[#047857] pl-7 font-semibold">
                                    Deliverable: {step.deliverables}
                                  </p>
                                )}
                              </div>
                              <div className="pl-7 md:pl-0">
                                <span className="text-xs font-mono text-[#B45309] bg-[#FFFBEB] border border-[#FDE68A] px-2.5 py-1 rounded-lg flex items-center gap-1 font-bold">
                                  <Clock className="w-3 h-3 text-[#D97706]" />
                                  {step.duration_weeks} wks
                                </span>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Quantitative Evaluation Metrics Table */}
                    {exp.evaluation_metrics && exp.evaluation_metrics.length > 0 && (
                      <div className="pt-6 space-y-3">
                        <h4 className="text-xs font-mono uppercase text-[#047857] font-bold flex items-center gap-1.5">
                          <BarChart3 className="w-4 h-4" /> 3. Quantitative Evaluation Benchmarks
                        </h4>
                        <div className="rounded-xl border border-[#E2E8F0] overflow-hidden bg-[#FFFFFF]">
                          <div className="overflow-x-auto">
                            <table className="w-full text-left text-xs">
                              <thead>
                                <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#64748B] font-mono text-[11px] uppercase font-bold">
                                  <th className="p-3">Metric</th>
                                  <th className="p-3">Baseline Control</th>
                                  <th className="p-3 text-[#047857]">Target Threshold</th>
                                  <th className="p-3">Unit</th>
                                  <th className="p-3">Validation Methodology</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-[#F1F5F9] text-[#334155] font-mono">
                                {exp.evaluation_metrics.map((m, mIdx) => (
                                  <tr key={mIdx} className="hover:bg-[#F8FAFC]">
                                    <td className="p-3 font-bold text-[#0F172A]">{m.name}</td>
                                    <td className="p-3 text-[#64748B]">{m.baseline || "—"}</td>
                                    <td className="p-3 font-bold text-[#047857]">{m.target}</td>
                                    <td className="p-3 text-[#3B0764] font-semibold">{m.unit || "—"}</td>
                                    <td className="p-3 text-[#475569] font-sans text-xs">{m.description || "—"}</td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Resources */}
                    {exp.required_resources && exp.required_resources.length > 0 && (
                      <div className="pt-6 space-y-3">
                        <h4 className="text-xs font-mono uppercase text-[#64748B] font-bold flex items-center gap-1.5">
                          <Cpu className="w-4 h-4 text-[#4C1D95]" /> 4. Required Apparatus & Resources
                        </h4>
                        <div className="flex flex-wrap gap-2">
                          {exp.required_resources.map((r, rIdx) => (
                            <span
                              key={rIdx}
                              className="text-xs font-mono text-[#334155] bg-[#F1F5F9] px-3 py-1.5 rounded-lg border border-[#CBD5E1] flex items-center gap-1.5"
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
      )}
    </div>
  );
}
