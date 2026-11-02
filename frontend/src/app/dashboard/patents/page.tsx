"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  FileText,
  ShieldCheck,
  ShieldAlert,
  Search,
  ExternalLink,
  Sparkles,
  RefreshCw,
  AlertCircle,
  Percent,
  Plus,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  X,
  Compass,
  Layers,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Input } from "@/components/ui/Input";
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

export interface PatentMatch {
  patent_number: string;
  title: string;
  abstract: string;
  source: string;
  jurisdiction: string;
  published_date: string;
  source_url: string;
  similarity_score: number;
  similarity_percentage: number;
  overlap_flag: "POTENTIAL_OVERLAP" | "NOVEL_ANGLE";
  claims_analysis: string;
}

export interface IdeaPatentabilityResult {
  idea_title: string;
  idea_description: string;
  extracted_keywords: string[];
  novelty_score: number;
  verdict: "HIGH_NOVELTY" | "MODERATE_OVERLAP" | "HIGH_RISK_OVERLAP";
  verdict_title: string;
  max_prior_art_similarity: number;
  recommendation: string;
  evaluated_patents_count: number;
  prior_art_matches: PatentMatch[];
  evaluated_at: string;
}

export default function PatentsPage() {
  const [patentChecks, setPatentChecks] = useState<PatentCheckItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterFlag, setFilterFlag] = useState<"ALL" | "NOVEL_ANGLE" | "POTENTIAL_OVERLAP">("ALL");

  // Live Idea Verifier State
  const [ideaTitle, setIdeaTitle] = useState("");
  const [ideaDescription, setIdeaDescription] = useState("");
  const [verifying, setVerifying] = useState(false);
  const [verifyError, setVerifyError] = useState<string | null>(null);
  const [verifyResult, setVerifyResult] = useState<IdeaPatentabilityResult | null>(null);
  const [verifierExpanded, setVerifierExpanded] = useState(true);

  const fetchPatentChecks = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchApi<PatentCheckItem[]>("/api/patents/");
      setPatentChecks(data);
    } catch (err: any) {
      console.error("Failed to load patent intelligence data", err);
      setError(err?.detail || "Failed to load patent intelligence data.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPatentChecks();
  }, []);

  const handleVerifyIdea = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!ideaTitle.trim()) {
      setVerifyError("Please enter an invention or research idea title.");
      return;
    }
    setVerifying(true);
    setVerifyError(null);
    try {
      const res = await fetchApi<IdeaPatentabilityResult>("/api/patents/verify-idea/", {
        method: "POST",
        body: JSON.stringify({
          idea_title: ideaTitle,
          idea_description: ideaDescription,
        }),
      });
      setVerifyResult(res);
    } catch (err: any) {
      console.error("Patent verification failed", err);
      setVerifyError(err?.detail || "Failed to query live patent engines.");
    } finally {
      setVerifying(false);
    }
  };

  const loadExample = (title: string, desc: string) => {
    setIdeaTitle(title);
    setIdeaDescription(desc);
    setVerifyError(null);
    setVerifyResult(null);
  };

  const filteredChecks = patentChecks.filter((c) => {
    const matchesFilter = filterFlag === "ALL" || c.overlap_flag === filterFlag;
    const matchesSearch =
      searchTerm === "" ||
      c.patent_title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.hypothesis_text.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.explanation.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (c.patent_doi_or_id && c.patent_doi_or_id.toLowerCase().includes(searchTerm.toLowerCase()));
    return matchesFilter && matchesSearch;
  });

  const novelAnglesCount = patentChecks.filter((c) => c.overlap_flag === "NOVEL_ANGLE").length;
  const potentialOverlapsCount = patentChecks.filter((c) => c.overlap_flag === "POTENTIAL_OVERLAP").length;
  const avgSimilarity = patentChecks.length
    ? Math.round((patentChecks.reduce((acc, c) => acc + c.similarity_score, 0) / patentChecks.length) * 100)
    : 0;

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-2 border-b border-[#EDE9FE]">
        <div>
          <div className="flex items-center gap-2">
            <Badge variant="primary" size="sm">
              Stage 6 • Patent Intelligence & Freedom-to-Operate
            </Badge>
          </div>
          <h1 className="text-2xl font-bold text-[#0F172A] tracking-tight flex items-center gap-2 mt-1">
            <FileText className="w-6 h-6 text-[#4C1D95]" />
            Patent Intelligence & Prior-Art Novelty Radar
          </h1>
          <p className="text-xs sm:text-sm text-[#475569]">
            Federated live searches across USPTO, Google Patents, and WIPO PCT databases to verify whether ideas are patented.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Button
            variant="secondary"
            size="sm"
            onClick={fetchPatentChecks}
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

      {/* ==============================================================================
          LIVE IDEA PATENTABILITY VERIFICATION ENGINE
      ============================================================================== */}
      <Card
        accentBorder="purple"
        className="p-5 sm:p-6 bg-[#FFFFFF] border border-[#DDD6FE] shadow-sm relative overflow-hidden"
      >
        <div className="flex items-center justify-between gap-4 pb-3 border-b border-[#F1F5F9]">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#F5F3FF] border border-[#DDD6FE] flex items-center justify-center text-[#4C1D95]">
              <Compass className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-[#0F172A] flex items-center gap-2">
                Live Idea Patentability & Prior-Art Verifier
              </h2>
              <p className="text-xs text-[#64748B]">
                Verify whether your invention or scientific proposition overlaps with granted patents before filing.
              </p>
            </div>
          </div>

          <button
            onClick={() => setVerifierExpanded(!verifierExpanded)}
            className="p-1.5 rounded-lg text-[#64748B] hover:text-[#0F172A] hover:bg-[#F8FAFC] transition-colors"
          >
            {verifierExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
        </div>

        {verifierExpanded && (
          <div className="mt-4 space-y-4">
            {/* Live Data Streams Badge Strip */}
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono text-[#475569] bg-[#F8FAFC] p-2.5 rounded-lg border border-[#E2E8F0]">
              <span className="font-bold text-[#0F172A] uppercase tracking-wider text-[10px]">
                Live Patent Feeds:
              </span>
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-white border border-[#CBD5E1]">
                <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                USPTO Patents: Online
              </span>
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-white border border-[#CBD5E1]">
                <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                Google Patents: Connected
              </span>
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-white border border-[#CBD5E1]">
                <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                WIPO PCT: Active
              </span>
            </div>

            {/* Input Form */}
            <form onSubmit={handleVerifyIdea} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-[#0F172A] mb-1">
                  Invention or Research Idea Title *
                </label>
                <Input
                  placeholder="e.g., Autonomous Solar-Powered Drone with Dual-Band RF Soil Sensor"
                  value={ideaTitle}
                  onChange={(e) => setIdeaTitle(e.target.value)}
                  disabled={verifying}
                  className="font-medium text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#0F172A] mb-1">
                  Technical Claims & Description (Optional but Recommended)
                </label>
                <textarea
                  rows={2}
                  placeholder="Describe key architectures, frequency bands, physical constraints, or algorithmic mechanisms (e.g., uses 50MHz/2MHz impedance ratio to decouple ionic salinity without physical core extraction)..."
                  value={ideaDescription}
                  onChange={(e) => setIdeaDescription(e.target.value)}
                  disabled={verifying}
                  className="w-full text-xs p-2.5 rounded-lg border border-[#CBD5E1] bg-white text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#4C1D95] focus:border-transparent transition-all font-sans"
                />
              </div>

              {/* Quick Preset Buttons & Submit Button */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <div className="flex flex-wrap items-center gap-1.5 text-xs">
                  <span className="text-[#64748B] text-[11px] font-semibold mr-1">Quick Presets:</span>
                  <button
                    type="button"
                    onClick={() =>
                      loadExample(
                        "Self-Calibrating Dual-Frequency Impedance Soil Sensor",
                        "Sub-GHz wireless sensor apparatus decoupling moisture from salinity using high-frequency RF impedance ratio without core extraction."
                      )
                    }
                    className="text-[11px] font-mono bg-[#F1F5F9] hover:bg-[#EDE9FE] hover:text-[#4C1D95] text-[#475569] px-2.5 py-1 rounded border border-[#CBD5E1] transition-colors"
                  >
                    Soil RF Sensor
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      loadExample(
                        "Physics-Informed Neural Operator for Aquifer Depletion",
                        "Incorporates 1D Richards partial differential equation mass-conservation loss directly into neural architectures for groundwater forecasting."
                      )
                    }
                    className="text-[11px] font-mono bg-[#F1F5F9] hover:bg-[#EDE9FE] hover:text-[#4C1D95] text-[#475569] px-2.5 py-1 rounded border border-[#CBD5E1] transition-colors"
                  >
                    Physics Neural Net
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      loadExample(
                        "Sub-GHz Passive Backscatter Sensor Powered by Soil Fuel Cells",
                        "Battery-less underground wireless telemetry using ambient microbial fuel cell energy harvesting."
                      )
                    }
                    className="text-[11px] font-mono bg-[#F1F5F9] hover:bg-[#EDE9FE] hover:text-[#4C1D95] text-[#475569] px-2.5 py-1 rounded border border-[#CBD5E1] transition-colors"
                  >
                    Microbial Fuel Cell
                  </button>
                </div>

                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  disabled={verifying || !ideaTitle.trim()}
                  leftIcon={
                    verifying ? (
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="w-3.5 h-3.5" />
                    )
                  }
                  className="bg-[#4C1D95] hover:bg-[#3B0764] text-white"
                >
                  {verifying ? "Searching Live Patent Databases..." : "Verify Patent Overlap"}
                </Button>
              </div>
            </form>

            {/* Error Display */}
            {verifyError && (
              <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0 text-rose-600" />
                <span>{verifyError}</span>
              </div>
            )}

            {/* Verification Results Panel */}
            {verifyResult && (
              <div className="mt-5 p-4 sm:p-5 rounded-xl border border-[#EDE9FE] bg-[#FAF5FF] space-y-4 animate-fade-in">
                {/* Header Verdict Banner */}
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-3 border-b border-[#DDD6FE]">
                  <div className="flex items-center gap-2.5">
                    {verifyResult.verdict === "HIGH_NOVELTY" ? (
                      <div className="w-10 h-10 rounded-full bg-emerald-100 border border-emerald-300 text-emerald-700 flex items-center justify-center flex-shrink-0">
                        <ShieldCheck className="w-6 h-6" />
                      </div>
                    ) : verifyResult.verdict === "MODERATE_OVERLAP" ? (
                      <div className="w-10 h-10 rounded-full bg-amber-100 border border-amber-300 text-amber-700 flex items-center justify-center flex-shrink-0">
                        <ShieldAlert className="w-6 h-6" />
                      </div>
                    ) : (
                      <div className="w-10 h-10 rounded-full bg-rose-100 border border-rose-300 text-rose-700 flex items-center justify-center flex-shrink-0">
                        <AlertCircle className="w-6 h-6" />
                      </div>
                    )}
                    <div>
                      <span className="text-[10px] font-mono uppercase font-bold tracking-wider text-[#64748B]">
                        Freedom-To-Operate Assessment
                      </span>
                      <h3 className="text-base font-bold text-[#0F172A]">{verifyResult.verdict_title}</h3>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <span className="text-[10px] font-mono uppercase font-bold text-[#64748B] block">
                        Novelty Rating
                      </span>
                      <span className="text-xl font-black text-[#4C1D95]">
                        {verifyResult.novelty_score}%
                      </span>
                    </div>
                    <button
                      onClick={() => setVerifyResult(null)}
                      className="p-1 rounded text-[#64748B] hover:text-[#0F172A]"
                      title="Clear result"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Strategic Claim Differentiation Advice */}
                <div className="p-3.5 rounded-lg bg-white border border-[#DDD6FE] text-xs space-y-1">
                  <span className="text-[10px] font-mono uppercase font-bold text-[#4C1D95] block">
                    Strategic Claim Differentiation Strategy:
                  </span>
                  <p className="text-[#334155] leading-relaxed font-medium">
                    {verifyResult.recommendation}
                  </p>
                </div>

                {/* Prior-Art Matches List */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between text-xs font-mono text-[#64748B]">
                    <span className="font-bold text-[#0F172A] uppercase text-[11px]">
                      Top Prior-Art Citations ({verifyResult.prior_art_matches.length})
                    </span>
                    <span>Max Prior-Art Sim: {verifyResult.max_prior_art_similarity}%</span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {verifyResult.prior_art_matches.map((pat, idx) => {
                      const isNovel = pat.overlap_flag === "NOVEL_ANGLE";
                      return (
                        <div
                          key={idx}
                          className={`p-3.5 rounded-xl bg-white border ${
                            isNovel ? "border-[#A7F3D0]" : "border-[#FDE68A]"
                          } space-y-2 shadow-xs`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-[#F1F5F9] border border-[#CBD5E1] text-[#334155]">
                              {pat.patent_number}
                            </span>
                            <div className="flex items-center gap-1.5">
                              {isNovel ? (
                                <span className="text-[10px] font-mono text-[#047857] bg-[#ECFDF5] border border-[#A7F3D0] px-2 py-0.5 rounded-full font-bold flex items-center gap-1">
                                  <ShieldCheck className="w-3 h-3 text-[#059669]" />
                                  Novel Angle
                                </span>
                              ) : (
                                <span className="text-[10px] font-mono text-[#92400E] bg-[#FFFBEB] border border-[#FDE68A] px-2 py-0.5 rounded-full font-bold flex items-center gap-1">
                                  <ShieldAlert className="w-3 h-3 text-[#D97706]" />
                                  Potential Overlap
                                </span>
                              )}
                              <span className="text-[10px] font-mono font-bold text-[#4C1D95]">
                                {pat.similarity_percentage}% Sim
                              </span>
                            </div>
                          </div>

                          <h4 className="text-xs font-bold text-[#0F172A] line-clamp-1">{pat.title}</h4>
                          <p className="text-[11px] text-[#475569] leading-relaxed line-clamp-2">
                            {pat.claims_analysis}
                          </p>

                          <div className="flex items-center justify-between pt-1 border-t border-[#F1F5F9] text-[10px] font-mono text-[#64748B]">
                            <span>{pat.jurisdiction} • {pat.published_date}</span>
                            <a
                              href={pat.source_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-[#4C1D95] hover:text-[#3B0764] font-bold flex items-center gap-1 underline"
                            >
                              <span>Google Patents</span>
                              <ExternalLink className="w-2.5 h-2.5" />
                            </a>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </Card>

      {/* ==============================================================================
          PROJECT PRIOR-ART EVALUATIONS (STAGE 6 AGGREGATE)
      ============================================================================== */}
      <div className="space-y-4 pt-2">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-[#0F172A]">
            Project Prior-Art Checks & Hypothesis Overlap
          </h2>
        </div>

        {/* Aggregate Metrics Bar */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card accentBorder="purple" className="p-4 bg-[#FFFFFF] border border-[#EDE9FE] shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono text-[#64748B] uppercase font-bold">Prior-Art Checks</span>
              <FileText className="w-4 h-4 text-[#4C1D95]" />
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-2xl font-bold text-[#0F172A]">{patentChecks.length}</span>
              <span className="text-xs text-[#64748B] font-mono">Evaluated</span>
            </div>
          </Card>

          <Card accentBorder="purple" className="p-4 bg-[#FFFFFF] border border-[#EDE9FE] shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono text-[#64748B] uppercase font-bold">Novel Angles</span>
              <ShieldCheck className="w-4 h-4 text-[#059669]" />
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-2xl font-bold text-[#047857]">{novelAnglesCount}</span>
              <span className="text-xs text-[#64748B] font-mono">Differentiated</span>
            </div>
          </Card>

          <Card accentBorder="purple" className="p-4 bg-[#FFFFFF] border border-[#EDE9FE] shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono text-[#64748B] uppercase font-bold">Potential Overlaps</span>
              <ShieldAlert className="w-4 h-4 text-[#D97706]" />
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-2xl font-bold text-[#B45309]">{potentialOverlapsCount}</span>
              <span className="text-xs text-[#64748B] font-mono">Flagged</span>
            </div>
          </Card>

          <Card accentBorder="purple" className="p-4 bg-[#FFFFFF] border border-[#EDE9FE] shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono text-[#64748B] uppercase font-bold">Average Vector Sim</span>
              <Percent className="w-4 h-4 text-[#4C1D95]" />
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-2xl font-bold text-[#4C1D95]">{avgSimilarity}%</span>
              <span className="text-xs text-[#64748B] font-mono">Cosine Similarity</span>
            </div>
          </Card>
        </div>

        {/* Filter and Search Bar */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          {/* Flag Filters */}
          <div className="flex items-center gap-1.5 text-xs font-mono">
            <span className="text-[#64748B] mr-1 font-semibold">Filter:</span>
            <button
              onClick={() => setFilterFlag("ALL")}
              className={`px-3 py-1.5 rounded-lg border transition-all font-semibold ${
                filterFlag === "ALL"
                  ? "bg-[#4C1D95] text-white border-[#4C1D95] shadow-xs"
                  : "bg-[#FFFFFF] text-[#475569] border-[#E2E8F0] hover:text-[#0F172A]"
              }`}
            >
              All ({patentChecks.length})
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
              Overlaps ({potentialOverlapsCount})
            </button>
          </div>

          {/* Search */}
          <div className="max-w-xs w-full">
            <Input
              placeholder="Search patents or hypotheses..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              leftIcon={<Search className="w-4 h-4 text-[#64748B]" />}
            />
          </div>
        </div>

        {loading ? (
          <div className="min-h-[260px] flex flex-col items-center justify-center space-y-3">
            <RefreshCw className="w-6 h-6 animate-spin text-[#4C1D95]" />
            <p className="text-xs text-[#64748B] font-mono">Loading Patent Intelligence...</p>
          </div>
        ) : error ? (
          <div className="p-6 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm flex items-start gap-3">
            <AlertCircle className="w-5 h-5 flex-shrink-0 text-rose-600" />
            <div>
              <h4 className="font-bold">Error loading patent intelligence</h4>
              <p className="text-xs text-rose-700 mt-1">{error}</p>
            </div>
          </div>
        ) : filteredChecks.length === 0 ? (
          <Card accentBorder="purple" className="p-12 text-center bg-[#FFFFFF] border-dashed border-[#CBD5E1] shadow-xs">
            <div className="max-w-md mx-auto space-y-4">
              <div className="w-14 h-14 rounded-2xl bg-[#F5F3FF] text-[#4C1D95] border border-[#DDD6FE] flex items-center justify-center mx-auto shadow-xs">
                <FileText className="w-7 h-7" />
              </div>
              <div className="space-y-1">
                <h3 className="text-lg font-bold text-[#0F172A]">No Project Patent Checks Found</h3>
                <p className="text-xs text-[#475569] leading-relaxed">
                  Run the <strong>Patent Check Agent (Stage 6)</strong> inside your active Project Workspace, or use the <strong>Instant Idea Verifier</strong> above to test prior art.
                </p>
              </div>
              <Link href="/dashboard/projects">
                <Button variant="glow" size="md">
                  Open Project Workspace
                </Button>
              </Link>
            </div>
          </Card>
        ) : (
          <div className="space-y-4">
            {filteredChecks.map((check) => {
              const isNovel = check.overlap_flag === "NOVEL_ANGLE";
              const simPercent = Math.round(check.similarity_score * 100);

              return (
                <Card
                  key={check.id}
                  accentBorder="purple"
                  hoverEffect
                  className={`p-6 bg-[#FFFFFF] ${
                    isNovel ? "border-[#A7F3D0]" : "border-[#FDE68A]"
                  } shadow-xs`}
                >
                  <div className="space-y-4">
                    {/* Top Badges */}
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
                      <h3 className="text-base sm:text-lg font-bold text-[#0F172A] leading-snug">
                        {check.patent_title}
                      </h3>
                    </div>

                    {/* Testing Hypothesis */}
                    <div className="p-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-xs text-[#334155] space-y-1">
                      <span className="text-[10px] font-mono text-[#64748B] uppercase block font-semibold">
                        Evaluated Proposition (Hypothesis):
                      </span>
                      <p className="text-[#0F172A] italic font-semibold">"{check.hypothesis_text}"</p>
                    </div>

                    {/* AI Explanation Box */}
                    <div
                      className={`p-4 rounded-xl border text-xs leading-relaxed space-y-1 ${
                        isNovel
                          ? "bg-[#ECFDF5] border-[#A7F3D0] text-[#065F46]"
                          : "bg-[#FFFBEB] border-[#FDE68A] text-[#92400E]"
                      }`}
                    >
                      <span className="text-[10px] font-mono uppercase font-bold tracking-wider block">
                        Prior-Art Comparison & Differentiation Rationale:
                      </span>
                      <p className="text-xs sm:text-sm leading-relaxed">
                        {check.explanation}
                      </p>
                    </div>

                    {/* Bottom Actions */}
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#F1F5F9]">
                      <Link href={`/dashboard/projects/${check.project}`}>
                        <Button variant="secondary" size="sm">
                          View Project Workspace
                        </Button>
                      </Link>

                      {check.patent_source_url && (
                        <a
                          href={check.patent_source_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs font-mono text-[#4C1D95] hover:text-[#3B0764] font-bold flex items-center gap-1 underline underline-offset-2 transition-colors"
                        >
                          <span>Open Patent in Source DB</span>
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      )}
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
