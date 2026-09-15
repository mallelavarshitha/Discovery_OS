"use client";

import React, { useEffect, useState, useCallback } from "react";
import {
  FileText,
  Sparkles,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
  ShieldAlert,
  Target,
  ArrowRight,
  GitBranch,
  ExternalLink,
  Search,
  Scale,
  Award,
  BookOpen,
  Info,
  Calendar,
  User,
  ChevronDown,
  ChevronUp,
  Percent,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { fetchApi } from "@/lib/api";

export interface PatentCheckItem {
  id: string;
  project: string;
  hypothesis: string;
  hypothesis_text: string;
  hypothesis_testability: string;
  patent_item: string;
  patent_title: string;
  patent_abstract: string;
  patent_source_url: string;
  patent_doi_or_id: string;
  patent_authors: string[] | string;
  patent_published_date: string;
  similarity_score: number;
  overlap_flag: "POTENTIAL_OVERLAP" | "NOVEL_ANGLE";
  overlap_flag_display: string;
  explanation: string;
  created_at: string;
}

export interface Hypothesis {
  id: string;
  hypothesis_text: string;
  rationale: string;
  testability: string;
  is_selected: boolean;
}

interface PatentCheckSectionProps {
  projectId: string;
  projectStage: string;
  onProjectUpdated?: () => void;
}

export function PatentCheckSection({
  projectId,
  projectStage,
  onProjectUpdated,
}: PatentCheckSectionProps) {
  const [patentChecks, setPatentChecks] = useState<PatentCheckItem[]>([]);
  const [hypotheses, setHypotheses] = useState<Hypothesis[]>([]);
  const [loading, setLoading] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [scanningHypoId, setScanningHypoId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [filterFlag, setFilterFlag] = useState<"ALL" | "NOVEL_ANGLE" | "POTENTIAL_OVERLAP">("ALL");

  const fetchPatentChecks = useCallback(async () => {
    if (!projectId) return;
    try {
      const data = await fetchApi<PatentCheckItem[]>(`/api/projects/${projectId}/patent-checks/`);
      setPatentChecks(data);
    } catch (err: any) {
      console.error("Failed to load patent checks", err);
    }
  }, [projectId]);

  const fetchHypotheses = useCallback(async () => {
    if (!projectId) return;
    try {
      const data = await fetchApi<Hypothesis[]>(`/api/projects/${projectId}/hypotheses/`);
      setHypotheses(data);
    } catch (err: any) {
      console.error("Failed to load hypotheses", err);
    }
  }, [projectId]);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      await Promise.all([fetchPatentChecks(), fetchHypotheses()]);
      setLoading(false);
    };
    load();
  }, [fetchPatentChecks, fetchHypotheses]);

  const handleScanAll = async () => {
    setError(null);
    setIsScanning(true);
    setScanningHypoId(null);
    try {
      const data = await fetchApi<PatentCheckItem[]>(
        `/api/projects/${projectId}/check-all-patents/`,
        { method: "POST" }
      );
      setPatentChecks(data);
      if (onProjectUpdated) {
        onProjectUpdated();
      }
    } catch (err: any) {
      setError(err?.detail || "Failed to execute patent intelligence scan.");
    } finally {
      setIsScanning(false);
    }
  };

  const handleScanSingleHypothesis = async (hypothesisId: string) => {
    setError(null);
    setIsScanning(true);
    setScanningHypoId(hypothesisId);
    try {
      await fetchApi<PatentCheckItem[]>(
        `/api/hypotheses/${hypothesisId}/check-patents/`,
        { method: "POST" }
      );
      await fetchPatentChecks();
      if (onProjectUpdated) {
        onProjectUpdated();
      }
    } catch (err: any) {
      setError(err?.detail || "Failed to scan patents for this hypothesis.");
    } finally {
      setIsScanning(false);
      setScanningHypoId(null);
    }
  };

  // Stats calculation
  const novelAnglesCount = patentChecks.filter((c) => c.overlap_flag === "NOVEL_ANGLE").length;
  const potentialOverlapsCount = patentChecks.filter((c) => c.overlap_flag === "POTENTIAL_OVERLAP").length;
  const avgSimilarity = patentChecks.length
    ? Math.round((patentChecks.reduce((acc, c) => acc + c.similarity_score, 0) / patentChecks.length) * 100)
    : 0;

  // Group patent checks by hypothesis
  const groupedByHypothesis = hypotheses.map((hypo) => ({
    hypothesis: hypo,
    checks: patentChecks.filter((c) => c.hypothesis === hypo.id),
  }));

  return (
    <div className="space-y-6">
      {/* Top Banner / Agent Control */}
      <Card accentBorder="blue" className="p-6 bg-navy-900/90 shadow-xl backdrop-blur-md">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <Badge variant="primary" size="sm" dot={isScanning}>
                {isScanning ? "Prior-Art Semantic Intelligence Scanning..." : "Patent Intelligence & Novelty Agent"}
              </Badge>
              {patentChecks.length > 0 && (
                <span className="text-[11px] font-mono text-emerald-400 flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {patentChecks.length} Prior-Art Matches Analyzed
                </span>
              )}
            </div>
            <h2 className="text-xl font-bold text-white tracking-tight flex items-center gap-2">
              <FileText className="w-5 h-5 text-electric-400" />
              Prior-Art Patent Similarity & Novelty Intelligence
            </h2>
            <p className="text-xs text-slate-300 max-w-2xl leading-relaxed">
              Compares formulated hypotheses against the project's indexed patent database using vector embeddings, identifying potential prior-art claim overlaps vs novel scientific angles.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Quick Metrics */}
            <div className="flex items-center gap-3 text-xs font-mono bg-navy-950/80 px-3.5 py-2 rounded-xl border border-slate-800">
              <div className="text-center px-1">
                <span className="text-slate-500 block text-[10px] uppercase">Checks</span>
                <span className="text-white font-bold text-sm">{patentChecks.length}</span>
              </div>
              <div className="h-6 w-px bg-slate-800" />
              <div className="text-center px-1">
                <span className="text-slate-500 block text-[10px] uppercase">Novel Angles</span>
                <span className="text-emerald-400 font-bold text-sm">{novelAnglesCount}</span>
              </div>
              <div className="h-6 w-px bg-slate-800" />
              <div className="text-center px-1">
                <span className="text-slate-500 block text-[10px] uppercase">Overlaps</span>
                <span className="text-amber-400 font-bold text-sm">{potentialOverlapsCount}</span>
              </div>
              <div className="h-6 w-px bg-slate-800" />
              <div className="text-center px-1">
                <span className="text-slate-500 block text-[10px] uppercase">Avg Sim</span>
                <span className="text-cyan-400 font-bold text-sm">{avgSimilarity}%</span>
              </div>
            </div>

            <Button
              variant="glow"
              size="md"
              isLoading={isScanning && !scanningHypoId}
              onClick={handleScanAll}
              leftIcon={<Sparkles className={`w-4 h-4 ${isScanning ? "animate-spin" : ""}`} />}
            >
              {patentChecks.length === 0 ? "Scan Patent Landscape" : "Rescan All Hypotheses"}
            </Button>
          </div>
        </div>

        {/* Academic & Research Disclaimer Notice */}
        <div className="mt-5 p-3.5 rounded-xl bg-amber-950/30 border border-amber-800/50 flex items-start gap-3 text-xs text-amber-200/90 leading-relaxed">
          <Info className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
          <div>
            <strong className="text-amber-300 font-semibold block text-[11px] uppercase tracking-wider mb-0.5">
              Academic & Research Novelty Notice (Non-Legal Signal)
            </strong>
            This module computes automated semantic similarity against indexed patent literature to assist researchers in identifying novelty opportunities and differentiation angles. It is an automated research indicator and does <strong>not</strong> constitute formal legal Freedom-to-Operate (FTO) counsel or patent validity opinions.
          </div>
        </div>

        {error && (
          <div className="mt-4 p-3 rounded-lg bg-rose-950/80 border border-rose-800 text-rose-300 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-400 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}
      </Card>

      {/* Empty State */}
      {patentChecks.length === 0 && !isScanning && !loading && (
        <Card accentBorder="blue" className="p-12 text-center bg-navy-900/60 border-dashed border-slate-800">
          <div className="max-w-md mx-auto space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-electric-600/20 text-electric-400 border border-electric-500/30 flex items-center justify-center mx-auto shadow-glow-sm">
              <FileText className="w-7 h-7" />
            </div>
            <div className="space-y-1">
              <h3 className="text-lg font-bold text-white">No Patent Intelligence Checks Run Yet</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Click "Scan Patent Landscape" to cross-reference your formulated hypotheses against all collected prior-art patents using ChromaDB vector embeddings.
              </p>
            </div>
            <Button
              variant="glow"
              size="lg"
              onClick={handleScanAll}
              leftIcon={<Sparkles className="w-4 h-4" />}
            >
              Run Prior-Art Patent Intelligence Scan
            </Button>
          </div>
        </Card>
      )}

      {/* Grouped Results: By Hypothesis */}
      {groupedByHypothesis.length > 0 && patentChecks.length > 0 && (
        <div className="space-y-6">
          {/* Filter Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 pb-1">
            <div className="flex items-center gap-2 text-xs font-mono">
              <span className="text-slate-400">Filter Novelty:</span>
              <button
                onClick={() => setFilterFlag("ALL")}
                className={`px-2.5 py-1 rounded-lg border transition-all ${
                  filterFlag === "ALL"
                    ? "bg-electric-600 text-white border-electric-500"
                    : "bg-navy-950 text-slate-400 border-slate-800 hover:text-white"
                }`}
              >
                All Checks ({patentChecks.length})
              </button>
              <button
                onClick={() => setFilterFlag("NOVEL_ANGLE")}
                className={`px-2.5 py-1 rounded-lg border transition-all ${
                  filterFlag === "NOVEL_ANGLE"
                    ? "bg-emerald-950 text-emerald-300 border-emerald-700"
                    : "bg-navy-950 text-slate-400 border-slate-800 hover:text-white"
                }`}
              >
                Novel Angles ({novelAnglesCount})
              </button>
              <button
                onClick={() => setFilterFlag("POTENTIAL_OVERLAP")}
                className={`px-2.5 py-1 rounded-lg border transition-all ${
                  filterFlag === "POTENTIAL_OVERLAP"
                    ? "bg-amber-950 text-amber-300 border-amber-700"
                    : "bg-navy-950 text-slate-400 border-slate-800 hover:text-white"
                }`}
              >
                Potential Overlaps ({potentialOverlapsCount})
              </button>
            </div>

            <div className="text-xs font-mono text-emerald-400 flex items-center gap-1.5">
              <Award className="w-4 h-4 text-emerald-400" />
              <span>Phase 8 Complete • Discovery Portfolio Synthesized</span>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6">
            {groupedByHypothesis.map(({ hypothesis, checks }, hIdx) => {
              const filteredChecks = checks.filter(
                (c) => filterFlag === "ALL" || c.overlap_flag === filterFlag
              );
              const isThisHypoScanning = isScanning && scanningHypoId === hypothesis.id;

              return (
                <div
                  key={hypothesis.id}
                  className="rounded-2xl bg-navy-900/90 border border-slate-800 overflow-hidden shadow-xl"
                >
                  {/* Hypothesis Header Bar */}
                  <div className="p-5 bg-navy-950/90 border-b border-slate-800/80 flex flex-col md:flex-row items-start md:items-center justify-between gap-3">
                    <div className="space-y-1.5 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-mono font-bold text-slate-400 bg-navy-900 px-2 py-0.5 rounded-md border border-slate-800">
                          HYPOTHESIS #{hIdx + 1}
                        </span>
                        <span className="text-xs font-mono text-cyan-300 bg-cyan-950/80 border border-cyan-800/60 px-2.5 py-0.5 rounded-full">
                          {hypothesis.testability || "HIGH"} Testability
                        </span>
                        <span className="text-xs font-mono text-slate-400 bg-slate-900 px-2 py-0.5 rounded-full border border-slate-800">
                          {checks.length} Prior-Art Matches
                        </span>
                      </div>

                      <p className="text-sm sm:text-base font-semibold text-white leading-relaxed">
                        "{hypothesis.hypothesis_text}"
                      </p>
                    </div>

                    <div className="flex items-center gap-2 flex-shrink-0">
                      <Button
                        variant="secondary"
                        size="sm"
                        isLoading={isThisHypoScanning}
                        onClick={() => handleScanSingleHypothesis(hypothesis.id)}
                        leftIcon={<Search className="w-3.5 h-3.5 text-electric-400" />}
                      >
                        {checks.length === 0 ? "Scan Patents" : "Rescan"}
                      </Button>
                    </div>
                  </div>

                  {/* Matching Prior-Art Patent Cards */}
                  <div className="p-5 space-y-4 bg-navy-900/40">
                    {filteredChecks.length === 0 ? (
                      <div className="py-6 text-center text-xs text-slate-500 font-mono border border-dashed border-slate-800/80 rounded-xl bg-navy-950/30">
                        {checks.length === 0
                          ? "No patent intelligence check executed for this hypothesis yet."
                          : "No matching patents with current novelty filter."}
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 gap-4">
                        {filteredChecks.map((check, cIdx) => {
                          const isNovel = check.overlap_flag === "NOVEL_ANGLE";
                          const simPercent = Math.round(check.similarity_score * 100);

                          return (
                            <div
                              key={check.id}
                              className={`p-5 rounded-xl border transition-all relative overflow-hidden ${
                                isNovel
                                  ? "bg-navy-950/90 border-emerald-800/50"
                                  : "bg-navy-950/90 border-amber-800/50"
                              }`}
                            >
                              {/* Left Accent Stripe */}
                              <div
                                className={`absolute left-0 top-0 bottom-0 w-1.5 ${
                                  isNovel ? "bg-emerald-500" : "bg-amber-500"
                                }`}
                              />

                              <div className="space-y-3.5 pl-1.5">
                                {/* Top Badge Row */}
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <div className="flex flex-wrap items-center gap-2">
                                    {isNovel ? (
                                      <span className="text-[11px] font-mono text-emerald-300 bg-emerald-950/90 border border-emerald-700/80 px-2.5 py-0.5 rounded-full flex items-center gap-1 font-semibold">
                                        <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                                        Novel Angle
                                      </span>
                                    ) : (
                                      <span className="text-[11px] font-mono text-amber-300 bg-amber-950/90 border border-amber-700/80 px-2.5 py-0.5 rounded-full flex items-center gap-1 font-semibold">
                                        <ShieldAlert className="w-3.5 h-3.5 text-amber-400" />
                                        Potential Overlap
                                      </span>
                                    )}

                                    <span className="text-xs font-mono text-cyan-300 bg-cyan-950/80 border border-cyan-800/60 px-2.5 py-0.5 rounded-full flex items-center gap-1">
                                      <Percent className="w-3 h-3 text-cyan-400" />
                                      {simPercent}% Vector Similarity
                                    </span>
                                  </div>

                                  <div className="flex items-center gap-2 text-xs font-mono text-slate-400">
                                    <span className="bg-navy-900 px-2 py-0.5 rounded border border-slate-800">
                                      {check.patent_doi_or_id || "PATENT"}
                                    </span>
                                    {check.patent_published_date && (
                                      <span>{check.patent_published_date}</span>
                                    )}
                                  </div>
                                </div>

                                {/* Patent Title */}
                                <div>
                                  <h4 className="text-sm sm:text-base font-bold text-white leading-snug">
                                    {check.patent_title}
                                  </h4>
                                </div>

                                {/* AI Explanation Box */}
                                <div
                                  className={`p-3.5 rounded-xl border text-xs leading-relaxed space-y-1 ${
                                    isNovel
                                      ? "bg-emerald-950/30 border-emerald-800/40 text-emerald-100"
                                      : "bg-amber-950/30 border-amber-800/40 text-amber-100"
                                  }`}
                                >
                                  <span className="text-[10px] font-mono uppercase font-bold tracking-wider block opacity-80">
                                    AI Novelty Analysis & Differentiation Rationale:
                                  </span>
                                  <p className="text-slate-200 text-xs sm:text-sm">
                                    {check.explanation}
                                  </p>
                                </div>

                                {/* Patent Abstract Snippet */}
                                {check.patent_abstract && (
                                  <div className="p-3 rounded-lg bg-navy-900/80 border border-slate-800 text-xs text-slate-300">
                                    <span className="text-[10px] font-mono text-slate-500 uppercase block mb-1">
                                      Disclosed Prior Art Abstract / Claims:
                                    </span>
                                    <p className="line-clamp-2 text-slate-400 text-xs">
                                      {check.patent_abstract}
                                    </p>
                                  </div>
                                )}

                                {/* Bottom Link */}
                                {check.patent_source_url && (
                                  <div className="pt-1 flex justify-end">
                                    <a
                                      href={check.patent_source_url}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="text-xs font-mono text-cyan-400 hover:text-cyan-300 flex items-center gap-1 underline underline-offset-2 transition-colors"
                                    >
                                      <span>View Patent Record in Source Database</span>
                                      <ExternalLink className="w-3 h-3" />
                                    </a>
                                  </div>
                                )}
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
    </div>
  );
}
