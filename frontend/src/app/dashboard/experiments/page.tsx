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
  created_at: string;
}

export default function ExperimentsPage() {
  const [experiments, setExperiments] = useState<ExperimentDesign[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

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
    <div className="space-y-6 animate-fade-in">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-2 border-b border-slate-800/80">
        <div>
          <div className="flex items-center gap-2">
            <Badge variant="primary" size="sm">
              Phase 7 • Autonomous Protocol Execution
            </Badge>
          </div>
          <h1 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2 mt-1">
            <TestTube2 className="w-6 h-6 text-cyan-400" />
            Experiment Protocols & Pipeline Execution
          </h1>
          <p className="text-xs sm:text-sm text-slate-400">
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
        <Card accentBorder="blue" className="p-4 bg-navy-900/80">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono text-slate-400 uppercase">Active Protocols</span>
            <TestTube2 className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-white">{experiments.length}</span>
            <span className="text-xs text-slate-400 font-mono">Designed</span>
          </div>
        </Card>

        <Card accentBorder="blue" className="p-4 bg-navy-900/80">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono text-slate-400 uppercase">Total Est. Budget</span>
            <DollarSign className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-emerald-400">${totalCost.toLocaleString()}</span>
            <span className="text-xs text-slate-400 font-mono">USD Total</span>
          </div>
        </Card>

        <Card accentBorder="blue" className="p-4 bg-navy-900/80">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono text-slate-400 uppercase">Average Duration</span>
            <Clock className="w-4 h-4 text-amber-400" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-amber-400">{avgWeeks}</span>
            <span className="text-xs text-slate-400 font-mono">Weeks / protocol</span>
          </div>
        </Card>

        <Card accentBorder="blue" className="p-4 bg-navy-900/80">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono text-slate-400 uppercase">Lineage Proof</span>
            <ShieldCheck className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-cyan-400">100%</span>
            <span className="text-xs text-slate-400 font-mono">Grounded</span>
          </div>
        </Card>
      </div>

      {loading ? (
        <div className="min-h-[260px] flex flex-col items-center justify-center space-y-3">
          <RefreshCw className="w-6 h-6 animate-spin text-cyan-400" />
          <p className="text-xs text-slate-400 font-mono">Loading Experiment Designs...</p>
        </div>
      ) : error ? (
        <div className="p-6 rounded-xl bg-rose-950/60 border border-rose-800 text-rose-300 text-sm flex items-start gap-3">
          <AlertCircle className="w-5 h-5 flex-shrink-0 text-rose-400" />
          <div>
            <h4 className="font-bold">Error loading experiments</h4>
            <p className="text-xs text-rose-400 mt-1">{error}</p>
          </div>
        </div>
      ) : experiments.length === 0 ? (
        <Card accentBorder="blue" className="p-12 text-center bg-navy-900/60 border-dashed border-slate-800">
          <div className="max-w-md mx-auto space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-cyan-600/20 text-cyan-400 border border-cyan-500/30 flex items-center justify-center mx-auto shadow-glow-sm">
              <TestTube2 className="w-7 h-7" />
            </div>
            <div className="space-y-1">
              <h3 className="text-lg font-bold text-white">No Experiment Protocols Found</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                You haven't generated any experimental protocols yet. Navigate to your active Project Workspace and trigger the **Experiment Design Agent (Stage 5)**.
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
                className="rounded-2xl bg-navy-900/90 border border-slate-800 overflow-hidden shadow-xl"
              >
                {/* Protocol Card Header */}
                <div className="p-5 bg-navy-950/90 border-b border-slate-800/80 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                  <div className="space-y-2 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-mono font-bold text-cyan-400 bg-cyan-950/80 px-2.5 py-0.5 rounded-md border border-cyan-800/60">
                        PROTOCOL #{idx + 1}
                      </span>
                      {getRiskBadge(exp.estimated_risk)}
                      <span className="text-xs font-mono text-emerald-300 bg-emerald-950/60 border border-emerald-800/50 px-2.5 py-0.5 rounded-full flex items-center gap-1">
                        <DollarSign className="w-3 h-3 text-emerald-400" />
                        ${exp.estimated_cost_usd} USD
                      </span>
                      <span className="text-xs font-mono text-amber-300 bg-amber-950/60 border border-amber-800/50 px-2.5 py-0.5 rounded-full flex items-center gap-1">
                        <Clock className="w-3 h-3 text-amber-400" />
                        {exp.estimated_duration_weeks} Weeks
                      </span>
                    </div>

                    <h3 className="text-base sm:text-lg font-bold text-white leading-snug">
                      {exp.title}
                    </h3>

                    {/* Lineage Info */}
                    <div className="flex items-center gap-2 text-xs font-mono text-slate-400">
                      <GitBranch className="w-3.5 h-3.5 text-electric-400" />
                      <span className="text-slate-500">Hypothesis:</span>
                      <span className="text-slate-300 line-clamp-1 italic">"{exp.hypothesis_text}"</span>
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
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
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
                      leftIcon={<Download className="w-3.5 h-3.5 text-cyan-400" />}
                    >
                      .md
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
                  <div className="p-6 space-y-6 bg-navy-900/40 divide-y divide-slate-800/80">
                    {/* Methodology */}
                    <div className="space-y-2">
                      <h4 className="text-xs font-mono uppercase text-cyan-400 font-bold flex items-center gap-1.5">
                        <FlaskConical className="w-4 h-4" /> 1. Step-by-Step Methodology
                      </h4>
                      <div className="p-4 rounded-xl bg-navy-950/80 border border-slate-800 text-xs sm:text-sm text-slate-200 leading-relaxed">
                        {exp.methodology}
                      </div>
                    </div>

                    {/* Protocol Steps */}
                    {exp.protocol_steps && exp.protocol_steps.length > 0 && (
                      <div className="pt-6 space-y-3">
                        <h4 className="text-xs font-mono uppercase text-electric-400 font-bold flex items-center gap-1.5">
                          <Layers className="w-4 h-4" /> 2. Work Packages & Execution Timeline
                        </h4>
                        <div className="grid grid-cols-1 gap-3">
                          {exp.protocol_steps.map((step, sIdx) => (
                            <div
                              key={sIdx}
                              className="p-4 rounded-xl bg-navy-950/80 border border-slate-800/90 flex flex-col md:flex-row items-start md:items-center justify-between gap-3"
                            >
                              <div className="space-y-1 flex-1">
                                <div className="flex items-center gap-2 font-bold text-white text-sm">
                                  <span className="w-5 h-5 rounded-full bg-electric-950 border border-electric-700 text-electric-400 font-mono text-xs flex items-center justify-center">
                                    {sIdx + 1}
                                  </span>
                                  <span>{step.phase}</span>
                                </div>
                                <p className="text-xs text-slate-300 pl-7">{step.description}</p>
                                {step.deliverables && (
                                  <p className="text-[11px] font-mono text-emerald-400 pl-7">
                                    Deliverable: {step.deliverables}
                                  </p>
                                )}
                              </div>
                              <div className="pl-7 md:pl-0">
                                <span className="text-xs font-mono text-amber-300 bg-amber-950/60 border border-amber-800/60 px-2.5 py-1 rounded-lg flex items-center gap-1">
                                  <Clock className="w-3 h-3 text-amber-400" />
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
                        <h4 className="text-xs font-mono uppercase text-emerald-400 font-bold flex items-center gap-1.5">
                          <BarChart3 className="w-4 h-4" /> 3. Quantitative Evaluation Benchmarks
                        </h4>
                        <div className="rounded-xl border border-slate-800 overflow-hidden bg-navy-950/80">
                          <div className="overflow-x-auto">
                            <table className="w-full text-left text-xs">
                              <thead>
                                <tr className="bg-navy-900 border-b border-slate-800 text-slate-400 font-mono text-[11px] uppercase">
                                  <th className="p-3">Metric</th>
                                  <th className="p-3">Baseline Control</th>
                                  <th className="p-3 text-emerald-400">Target Threshold</th>
                                  <th className="p-3">Unit</th>
                                  <th className="p-3">Validation Methodology</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-800/60 text-slate-200 font-mono">
                                {exp.evaluation_metrics.map((m, mIdx) => (
                                  <tr key={mIdx} className="hover:bg-navy-900/50">
                                    <td className="p-3 font-semibold text-white">{m.name}</td>
                                    <td className="p-3 text-slate-400">{m.baseline || "—"}</td>
                                    <td className="p-3 font-bold text-emerald-400">{m.target}</td>
                                    <td className="p-3 text-cyan-300">{m.unit || "—"}</td>
                                    <td className="p-3 text-slate-300 font-sans text-xs">{m.description || "—"}</td>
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
                        <h4 className="text-xs font-mono uppercase text-slate-400 font-bold flex items-center gap-1.5">
                          <Cpu className="w-4 h-4 text-cyan-400" /> 4. Required Apparatus & Resources
                        </h4>
                        <div className="flex flex-wrap gap-2">
                          {exp.required_resources.map((r, rIdx) => (
                            <span
                              key={rIdx}
                              className="text-xs font-mono text-slate-200 bg-navy-950 px-3 py-1.5 rounded-lg border border-slate-800 flex items-center gap-1.5"
                            >
                              <span className="w-1.5 h-1.5 rounded-full bg-cyan-400" />
                              {r}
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
      )}
    </div>
  );
}
