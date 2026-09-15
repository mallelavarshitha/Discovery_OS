"use client";

import React, { useEffect, useState, useCallback } from "react";
import {
  GitPullRequestDraft,
  Sparkles,
  RefreshCw,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  AlertCircle,
  CheckCircle2,
  Lightbulb,
  ArrowRight,
  FlaskConical,
  Scale,
  Flame,
  ShieldAlert,
  Search,
  BookOpen,
  FileText,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card, CardContent } from "@/components/ui/Card";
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
  citation_count?: number;
  cite_reason?: string;
}

export interface ResearchGap {
  id: string;
  project: string;
  gap_title: string;
  description: string;
  gap_type: string;
  gap_type_display: string;
  confidence: "HIGH" | "MEDIUM" | "LOW";
  confidence_display: string;
  impact_score: number;
  evidence: any[];
  evidence_items: CitedEvidenceItem[];
  suggested_direction?: string;
  created_at: string;
  updated_at: string;
}

export interface GapStatus {
  status: "PENDING" | "RUNNING" | "COMPLETED" | "FAILED";
  workflow_stage: string;
  workflow_stage_display: string;
  gaps_count: number;
  started_at?: string;
  completed_at?: string;
}

interface GapAnalysisSectionProps {
  projectId: string;
  projectStage: string;
  onProjectUpdated?: () => void;
  onNavigateToHypotheses?: () => void;
}

export function GapAnalysisSection({
  projectId,
  projectStage,
  onProjectUpdated,
  onNavigateToHypotheses,
}: GapAnalysisSectionProps) {
  const [gaps, setGaps] = useState<ResearchGap[]>([]);
  const [statusData, setStatusData] = useState<GapStatus | null>(null);
  const [loadingGaps, setLoadingGaps] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [expandedEvidence, setExpandedEvidence] = useState<Record<string, boolean>>({});
  const [error, setError] = useState<string | null>(null);

  // Fetch Gaps
  const fetchGaps = useCallback(async () => {
    if (!projectId) return;
    setLoadingGaps(true);
    try {
      const data = await fetchApi<ResearchGap[]>(`/api/projects/${projectId}/gaps/`);
      setGaps(data);
    } catch (err: any) {
      console.error("Failed to load research gaps", err);
    } finally {
      setLoadingGaps(false);
    }
  }, [projectId]);

  // Fetch Status
  const fetchStatus = useCallback(async () => {
    if (!projectId) return null;
    try {
      const data = await fetchApi<GapStatus>(`/api/projects/${projectId}/gaps-status/`);
      setStatusData(data);
      return data;
    } catch (err: any) {
      console.error("Failed to check gaps status", err);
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
        setIsAnalyzing(true);
      }
      await fetchGaps();
    };
    load();
    return () => {
      isMounted = false;
    };
  }, [fetchStatus, fetchGaps]);

  // Polling effect when analyzing
  useEffect(() => {
    if (!isAnalyzing) return;

    const interval = setInterval(async () => {
      const st = await fetchStatus();
      if (st) {
        if (st.status === "COMPLETED") {
          setIsAnalyzing(false);
          await fetchGaps();
          if (onProjectUpdated) {
            onProjectUpdated();
          }
        } else if (st.status === "FAILED") {
          setIsAnalyzing(false);
          setError("Gap analysis reasoning failed. Please check knowledge base items and retry.");
        }
      }
    }, 1500);

    return () => clearInterval(interval);
  }, [isAnalyzing, fetchStatus, fetchGaps, onProjectUpdated]);

  const handleTriggerAnalysis = async () => {
    setError(null);
    setIsAnalyzing(true);
    try {
      await fetchApi(`/api/projects/${projectId}/analyze-gaps/`, {
        method: "POST",
      });
      await fetchStatus();
    } catch (err: any) {
      setError(err?.detail || "Failed to trigger research gap analysis.");
      setIsAnalyzing(false);
    }
  };

  const toggleEvidence = (id: string) => {
    setExpandedEvidence((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  const getConfidenceBadge = (confidence: string) => {
    switch (confidence) {
      case "HIGH":
        return <Badge variant="success" size="sm">High Confidence</Badge>;
      case "MEDIUM":
        return <Badge variant="warning" size="sm">Medium Confidence</Badge>;
      default:
        return <Badge variant="default" size="sm">Low Confidence</Badge>;
    }
  };

  const getGapTypeBadge = (gapType: string, label: string) => {
    switch (gapType) {
      case "SCALE_DISCREPANCY":
        return (
          <span className="text-[11px] font-mono text-cyan-300 bg-cyan-950/80 border border-cyan-800/60 px-2.5 py-0.5 rounded-full flex items-center gap-1">
            <Scale className="w-3 h-3 text-cyan-400" />
            {label}
          </span>
        );
      case "METHODOLOGICAL_LIMITATION":
        return (
          <span className="text-[11px] font-mono text-amber-300 bg-amber-950/80 border border-amber-800/60 px-2.5 py-0.5 rounded-full flex items-center gap-1">
            <ShieldAlert className="w-3 h-3 text-amber-400" />
            {label}
          </span>
        );
      case "KNOWLEDGE_VOID":
        return (
          <span className="text-[11px] font-mono text-electric-300 bg-electric-950/80 border border-electric-800/60 px-2.5 py-0.5 rounded-full flex items-center gap-1">
            <Sparkles className="w-3 h-3 text-electric-400" />
            {label}
          </span>
        );
      default:
        return (
          <span className="text-[11px] font-mono text-purple-300 bg-purple-950/80 border border-purple-800/60 px-2.5 py-0.5 rounded-full flex items-center gap-1">
            <FileText className="w-3 h-3 text-purple-400" />
            {label}
          </span>
        );
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner / Reasoning Agent Control */}
      <Card accentBorder="blue" className="p-6 bg-navy-900/90 shadow-xl backdrop-blur-md">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <Badge variant="primary" size="sm" dot={isAnalyzing}>
                {isAnalyzing ? "AI Gap Reasoning In Progress" : "Research Gap Analysis Agent"}
              </Badge>
              {statusData?.completed_at && !isAnalyzing && (
                <span className="text-[11px] font-mono text-emerald-400 flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Synthesized {new Date(statusData.completed_at).toLocaleDateString()}
                </span>
              )}
            </div>
            <h2 className="text-xl font-bold text-white tracking-tight flex items-center gap-2">
              <GitPullRequestDraft className="w-5 h-5 text-amber-400" />
              Scientific Whitespace & Contradiction Reasoning
            </h2>
            <p className="text-xs text-slate-300 max-w-2xl leading-relaxed">
              Synthesizes peer-reviewed literature and patent portfolios to uncover unproven assumptions, scale mismatches, and empirical voids. Every gap is strictly grounded in cited evidence.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Quick Metrics */}
            <div className="flex items-center gap-2 text-xs font-mono bg-navy-950/80 px-3.5 py-2 rounded-xl border border-slate-800">
              <div className="text-center px-2">
                <span className="text-slate-500 block text-[10px] uppercase">Gaps Identified</span>
                <span className="text-amber-400 font-bold text-sm">{gaps.length}</span>
              </div>
            </div>

            <Button
              variant="glow"
              size="md"
              isLoading={isAnalyzing}
              onClick={handleTriggerAnalysis}
              leftIcon={<Sparkles className={`w-4 h-4 ${isAnalyzing ? "animate-spin" : ""}`} />}
            >
              {gaps.length === 0 ? "Analyze Research Gaps" : "Re-run Gap Analysis"}
            </Button>
          </div>
        </div>

        {/* Live Running Banner */}
        {isAnalyzing && (
          <div className="mt-5 p-4 rounded-xl bg-amber-950/30 border border-amber-800/50 animate-pulse space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-amber-300 flex items-center gap-2">
                <RefreshCw className="w-3.5 h-3.5 animate-spin text-amber-400" />
                Cross-referencing papers, patents, and boundary conditions...
              </span>
              <span className="font-mono text-amber-400">Extracting grounded contradictions</span>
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

      {/* Empty State when no gaps analyzed yet */}
      {gaps.length === 0 && !isAnalyzing && !loadingGaps && (
        <Card accentBorder="blue" className="p-12 text-center bg-navy-900/60 border-dashed border-slate-800">
          <div className="max-w-md mx-auto space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-amber-600/20 text-amber-400 border border-amber-500/30 flex items-center justify-center mx-auto shadow-glow-sm">
              <GitPullRequestDraft className="w-7 h-7" />
            </div>
            <div className="space-y-1">
              <h3 className="text-lg font-bold text-white">No Research Gaps Identified Yet</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Run the AI Gap Reasoning Agent to evaluate your collected literature and patent claims. It will identify specific scientific tensions and cite exact papers as evidence.
              </p>
            </div>
            <Button
              variant="glow"
              size="lg"
              onClick={handleTriggerAnalysis}
              leftIcon={<Sparkles className="w-4 h-4" />}
            >
              Start AI Research Gap Analysis
            </Button>
          </div>
        </Card>
      )}

      {/* Gaps Cards List */}
      {gaps.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between pb-1">
            <div className="flex items-center gap-2 text-xs text-slate-400 font-mono">
              <span>{gaps.length} Discovered Research Gaps</span>
              <span>•</span>
              <span className="text-emerald-400">100% Grounded in Ingested Corpus</span>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-5">
            {gaps.map((gap, idx) => {
              const isEvidenceExpanded = !!expandedEvidence[gap.id];

              return (
                <div
                  key={gap.id}
                  className="p-6 rounded-2xl bg-navy-900/95 border border-slate-800 hover:border-slate-700 transition-all shadow-xl relative overflow-hidden group"
                >
                  {/* Left edge indicator */}
                  <div className="absolute left-0 top-0 bottom-0 w-1.5 bg-gradient-to-b from-amber-500 via-electric-500 to-purple-500" />

                  <div className="space-y-4 pl-1">
                    {/* Top Badges & Impact Row */}
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-mono font-bold text-slate-400 bg-navy-950 px-2 py-0.5 rounded-md border border-slate-800">
                          GAP #{idx + 1}
                        </span>
                        {getGapTypeBadge(gap.gap_type, gap.gap_type_display)}
                        {getConfidenceBadge(gap.confidence)}
                      </div>

                      <span className="text-xs font-mono text-amber-300 bg-amber-950/60 border border-amber-800/50 px-2.5 py-0.5 rounded-full flex items-center gap-1">
                        <Flame className="w-3.5 h-3.5 text-amber-400" />
                        Impact Score: {gap.impact_score}/10
                      </span>
                    </div>

                    {/* Gap Title */}
                    <h3 className="text-lg font-bold text-white group-hover:text-amber-300 transition-colors leading-snug">
                      {gap.gap_title}
                    </h3>

                    {/* Detailed Technical Description */}
                    <p className="text-xs sm:text-sm text-slate-200 leading-relaxed bg-navy-950/60 p-4 rounded-xl border border-slate-800/80">
                      {gap.description}
                    </p>

                    {/* Suggested Hypothesis Direction */}
                    {gap.suggested_direction && (
                      <div className="p-3.5 rounded-xl bg-electric-950/40 border border-electric-800/60 space-y-1">
                        <div className="flex items-center gap-1.5 text-xs font-semibold text-electric-300">
                          <Lightbulb className="w-3.5 h-3.5 text-electric-400" />
                          <span>Suggested Research & Hypothesis Vector:</span>
                        </div>
                        <p className="text-xs text-slate-300 leading-relaxed">
                          {gap.suggested_direction}
                        </p>
                      </div>
                    )}

                    {/* Expandable Cited Evidence Literature Section */}
                    {gap.evidence_items && gap.evidence_items.length > 0 && (
                      <div className="pt-2 border-t border-slate-800/80 space-y-2">
                        <button
                          onClick={() => toggleEvidence(gap.id)}
                          className="w-full flex items-center justify-between text-xs font-semibold text-slate-300 hover:text-white py-1 focus:outline-none transition-colors"
                        >
                          <span className="flex items-center gap-2">
                            <BookOpen className="w-4 h-4 text-electric-400" />
                            <span>Cited Evidence & Grounding Sources ({gap.evidence_items.length})</span>
                          </span>
                          <span className="text-[11px] font-mono text-electric-400 flex items-center gap-1">
                            {isEvidenceExpanded ? (
                              <>
                                <ChevronUp className="w-3.5 h-3.5" /> Hide Sources
                              </>
                            ) : (
                              <>
                                <ChevronDown className="w-3.5 h-3.5" /> Inspect Proof & Citations
                              </>
                            )}
                          </span>
                        </button>

                        {isEvidenceExpanded && (
                          <div className="grid grid-cols-1 gap-2.5 pt-2 animate-fade-in">
                            {gap.evidence_items.map((ev, evIdx) => (
                              <div
                                key={evIdx}
                                className="p-3 rounded-xl bg-navy-950/90 border border-slate-800/90 space-y-1.5 text-xs"
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <div className="flex items-center gap-2">
                                    <Badge
                                      variant={ev.item_type === "PAPER" ? "primary" : "success"}
                                      size="sm"
                                      className="font-mono text-[10px]"
                                    >
                                      {ev.item_type}
                                    </Badge>
                                    <span className="font-bold text-slate-200 truncate max-w-[300px] sm:max-w-[450px]">
                                      {ev.title}
                                    </span>
                                  </div>

                                  {ev.source_url && (
                                    <a
                                      href={ev.source_url}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="text-[11px] text-electric-400 hover:text-electric-300 hover:underline flex items-center gap-1 flex-shrink-0"
                                    >
                                      <span>Source</span>
                                      <ExternalLink className="w-3 h-3" />
                                    </a>
                                  )}
                                </div>

                                {ev.cite_reason && (
                                  <p className="text-[11px] text-slate-400 leading-relaxed pl-1 italic">
                                    "{ev.cite_reason}"
                                  </p>
                                )}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Bottom Lineage Action to Phase 6 */}
                    <div className="pt-3 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] font-mono text-slate-400 flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                        <span>Ready for Phase 6 Hypothesis Formulation</span>
                      </span>

                      {onNavigateToHypotheses && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={onNavigateToHypotheses}
                          rightIcon={<ArrowRight className="w-3.5 h-3.5 text-electric-400" />}
                        >
                          View / Formulate Hypotheses ➔
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
