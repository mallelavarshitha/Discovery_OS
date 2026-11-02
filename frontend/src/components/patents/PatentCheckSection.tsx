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
      <Card accentBorder="purple" className="p-6 bg-[#FFFFFF] border border-[#EDE9FE] shadow-sm">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <Badge variant="primary" size="sm" dot={isScanning}>
                {isScanning ? "Prior-Art Vector Scanning..." : "Patent Intelligence Engine"}
              </Badge>
              {patentChecks.length > 0 && (
                <span className="text-[11px] font-mono text-[#059669] flex items-center gap-1 font-semibold">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {patentChecks.length} Prior-Art Evaluations
                </span>
              )}
            </div>
            <h2 className="text-xl font-bold text-[#0F172A] tracking-tight flex items-center gap-2">
              <FileText className="w-5 h-5 text-[#4C1D95]" />
              Patent Intelligence & Novelty Verification Radar
            </h2>
            <p className="text-xs text-[#334155] max-w-2xl leading-relaxed">
              Cross-references formulated research hypotheses against all collected USPTO and international patent corpora using high-dimensional embeddings to flag potential IP overlaps and highlight novel differentiation angles.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Quick Metrics */}
            <div className="flex items-center gap-3 text-xs font-mono bg-[#F8FAFC] px-3.5 py-2 rounded-xl border border-[#E2E8F0]">
              <div className="text-center px-1">
                <span className="text-[#64748B] block text-[10px] uppercase font-semibold">Checks</span>
                <span className="text-[#0F172A] font-bold text-sm">{patentChecks.length}</span>
              </div>
              <div className="h-6 w-px bg-[#CBD5E1]" />
              <div className="text-center px-1">
                <span className="text-[#64748B] block text-[10px] uppercase font-semibold">Novel Angles</span>
                <span className="text-[#047857] font-bold text-sm">{novelAnglesCount}</span>
              </div>
              <div className="h-6 w-px bg-[#CBD5E1]" />
              <div className="text-center px-1">
                <span className="text-[#64748B] block text-[10px] uppercase font-semibold">Overlaps</span>
                <span className="text-[#B45309] font-bold text-sm">{potentialOverlapsCount}</span>
              </div>
            </div>

            <Button
              variant="glow"
              size="md"
              isLoading={isScanning}
              onClick={handleScanAll}
              leftIcon={<Sparkles className={`w-4 h-4 ${isScanning ? "animate-spin" : ""}`} />}
            >
              {patentChecks.length === 0 ? "Scan Patent Landscape" : "Rescan Patent Landscape"}
            </Button>
          </div>
        </div>

        {/* Disclaimer Callout Box */}
        <div className="mt-5 p-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] flex items-start gap-2.5 text-xs text-[#475569]">
          <Info className="w-4 h-4 text-[#4C1D95] flex-shrink-0 mt-0.5" />
          <div className="leading-relaxed">
            <strong className="text-[#0F172A] font-semibold">
              Research & Scientific Freedom-to-Operate Indicator:{" "}
            </strong>
            This module computes automated semantic similarity against indexed patent literature to assist researchers in identifying novelty opportunities and differentiation angles. It is an automated research indicator and does <strong>not</strong> constitute formal legal Freedom-to-Operate (FTO) counsel or patent validity opinions.
          </div>
        </div>

        {error && (
          <div className="mt-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}
      </Card>

      {/* Empty State */}
      {patentChecks.length === 0 && !isScanning && !loading && (
        <Card accentBorder="purple" className="p-12 text-center bg-[#FFFFFF] border-dashed border-[#CBD5E1] shadow-xs">
          <div className="max-w-md mx-auto space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-[#F5F3FF] text-[#4C1D95] border border-[#DDD6FE] flex items-center justify-center mx-auto shadow-xs">
              <FileText className="w-7 h-7" />
            </div>
            <div className="space-y-1">
              <h3 className="text-lg font-bold text-[#0F172A]">No Patent Intelligence Checks Run Yet</h3>
              <p className="text-xs text-[#475569] leading-relaxed">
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
              <span className="text-[#64748B] font-semibold">Filter Novelty:</span>
              <button
                onClick={() => setFilterFlag("ALL")}
                className={`px-3 py-1.5 rounded-lg border transition-all font-semibold ${
                  filterFlag === "ALL"
                    ? "bg-[#4C1D95] text-white border-[#4C1D95] shadow-xs"
                    : "bg-[#FFFFFF] text-[#475569] border-[#E2E8F0] hover:text-[#0F172A]"
                }`}
              >
                All Checks ({patentChecks.length})
              </button>
              <button
                onClick={() => setFilterFlag("NOVEL_ANGLE")}
                className={`px-3 py-1.5 rounded-lg border transition-all font-semibold ${
                  filterFlag === "NOVEL_ANGLE"
                    ? "bg-[#059669] text-white border-[#059669] shadow-xs"
                    : "bg-[#FFFFFF] text-[#475569] border-[#E2E8F0] hover:text-[#0F172A]"
                }`}
              >
                Novel Angles ({novelAnglesCount})
              </button>
              <button
                onClick={() => setFilterFlag("POTENTIAL_OVERLAP")}
                className={`px-3 py-1.5 rounded-lg border transition-all font-semibold ${
                  filterFlag === "POTENTIAL_OVERLAP"
                    ? "bg-[#D97706] text-white border-[#D97706] shadow-xs"
                    : "bg-[#FFFFFF] text-[#475569] border-[#E2E8F0] hover:text-[#0F172A]"
                }`}
              >
                Potential Overlaps ({potentialOverlapsCount})
              </button>
            </div>

            <div className="text-xs font-mono text-[#047857] flex items-center gap-1.5 font-bold">
              <Award className="w-4 h-4 text-[#059669]" />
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
                  className="rounded-2xl bg-[#FFFFFF] border border-[#EDE9FE] overflow-hidden shadow-xs transition-all"
                >
                  {/* Hypothesis Header Bar */}
                  <div className="p-5 bg-[#F8FAFC] border-b border-[#E2E8F0] flex flex-col md:flex-row items-start md:items-center justify-between gap-3">
                    <div className="space-y-1.5 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-mono font-bold text-[#64748B] bg-[#F1F5F9] px-2 py-0.5 rounded-md border border-[#E2E8F0]">
                          HYPOTHESIS #{hIdx + 1}
                        </span>
                        <span className="text-xs font-mono text-[#3B0764] bg-[#F5F3FF] border border-[#DDD6FE] px-2.5 py-0.5 rounded-full font-semibold">
                          {hypothesis.testability || "HIGH"} Testability
                        </span>
                        <span className="text-xs font-mono text-[#64748B] bg-[#F1F5F9] px-2 py-0.5 rounded-full border border-[#CBD5E1]">
                          {checks.length} Prior-Art Matches
                        </span>
                      </div>

                      <p className="text-sm sm:text-base font-bold text-[#0F172A] leading-relaxed">
                        "{hypothesis.hypothesis_text}"
                      </p>
                    </div>

                    <div className="flex items-center gap-2 flex-shrink-0">
                      <Button
                        variant="secondary"
                        size="sm"
                        isLoading={isThisHypoScanning}
                        onClick={() => handleScanSingleHypothesis(hypothesis.id)}
                        leftIcon={<Search className="w-3.5 h-3.5 text-[#4C1D95]" />}
                      >
                        {checks.length === 0 ? "Scan Patents" : "Rescan"}
                      </Button>
                    </div>
                  </div>

                  {/* Matching Prior-Art Patent Cards */}
                  <div className="p-5 space-y-4 bg-[#FFFFFF]">
                    {filteredChecks.length === 0 ? (
                      <div className="py-6 text-center text-xs text-[#64748B] font-mono border border-dashed border-[#CBD5E1] rounded-xl bg-[#F8FAFC]">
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
                                  ? "bg-[#FFFFFF] border-[#A7F3D0] shadow-xs"
                                  : "bg-[#FFFFFF] border-[#FDE68A] shadow-xs"
                              }`}
                            >
                              {/* Left Accent Stripe */}
                              <div
                                className={`absolute left-0 top-0 bottom-0 w-1.5 ${
                                  isNovel ? "bg-[#059669]" : "bg-[#D97706]"
                                }`}
                              />

                              <div className="space-y-3.5 pl-1.5">
                                {/* Top Badge Row */}
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <div className="flex flex-wrap items-center gap-2">
                                    {isNovel ? (
                                      <span className="text-[11px] font-mono text-[#047857] bg-[#ECFDF5] border border-[#A7F3D0] px-2.5 py-0.5 rounded-full flex items-center gap-1 font-semibold">
                                        <ShieldCheck className="w-3.5 h-3.5 text-[#059669]" />
                                        Novel Angle
                                      </span>
                                    ) : (
                                      <span className="text-[11px] font-mono text-[#92400E] bg-[#FFFBEB] border border-[#FDE68A] px-2.5 py-0.5 rounded-full flex items-center gap-1 font-semibold">
                                        <ShieldAlert className="w-3.5 h-3.5 text-[#D97706]" />
                                        Potential Overlap
                                      </span>
                                    )}

                                    <span className="text-xs font-mono text-[#3B0764] bg-[#F5F3FF] border border-[#DDD6FE] px-2.5 py-0.5 rounded-full flex items-center gap-1 font-semibold">
                                      <Percent className="w-3 h-3 text-[#4C1D95]" />
                                      {simPercent}% Vector Similarity
                                    </span>
                                  </div>

                                  <div className="flex items-center gap-2 text-xs font-mono text-[#64748B]">
                                    <span className="bg-[#F1F5F9] px-2 py-0.5 rounded border border-[#CBD5E1]">
                                      {check.patent_doi_or_id || "PATENT"}
                                    </span>
                                    {check.patent_published_date && (
                                      <span>{check.patent_published_date}</span>
                                    )}
                                  </div>
                                </div>

                                {/* Patent Title */}
                                <div>
                                  <h4 className="text-sm sm:text-base font-bold text-[#0F172A] leading-snug">
                                    {check.patent_title}
                                  </h4>
                                </div>

                                {/* AI Explanation Box */}
                                <div
                                  className={`p-3.5 rounded-xl border text-xs leading-relaxed space-y-1 ${
                                    isNovel
                                      ? "bg-[#ECFDF5] border-[#A7F3D0] text-[#065F46]"
                                      : "bg-[#FFFBEB] border-[#FDE68A] text-[#92400E]"
                                  }`}
                                >
                                  <span className="text-[10px] font-mono uppercase font-bold tracking-wider block">
                                    AI Novelty Analysis & Differentiation Rationale:
                                  </span>
                                  <p className="text-xs sm:text-sm leading-relaxed">
                                    {check.explanation}
                                  </p>
                                </div>

                                {/* Patent Abstract Snippet */}
                                {check.patent_abstract && (
                                  <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-xs text-[#334155]">
                                    <strong className="text-[#64748B] font-mono block text-[10px] uppercase font-semibold">
                                      Patent Abstract Extract:
                                    </strong>
                                    <p className="line-clamp-2 text-[#475569] text-xs mt-0.5">
                                      {check.patent_abstract}
                                    </p>
                                  </div>
                                )}

                                {/* Card Footer Link */}
                                <div className="flex items-center justify-between pt-2 border-t border-[#F1F5F9] text-xs">
                                  <span className="text-[11px] font-mono text-[#64748B]">
                                    Status: {isNovel ? "Non-infringing Whitespace Angle" : "Prior Art Flagged"}
                                  </span>

                                  {check.patent_source_url && (
                                    <a
                                      href={check.patent_source_url}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="text-xs font-bold text-[#4C1D95] hover:text-[#3B0764] flex items-center gap-1 hover:underline transition-colors"
                                    >
                                      <span>Inspect Patent Document</span>
                                      <ExternalLink className="w-3.5 h-3.5" />
                                    </a>
                                  )}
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
    </div>
  );
}
