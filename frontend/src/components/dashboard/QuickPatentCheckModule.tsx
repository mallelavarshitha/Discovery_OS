"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  FileText,
  ShieldCheck,
  ShieldAlert,
  Search,
  RefreshCw,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  AlertTriangle,
  CheckCircle2,
  ArrowRight,
  HelpCircle,
  Compass,
} from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { fetchApi } from "@/lib/api";

export interface PatentMatch {
  patent_number: string;
  title: string;
  abstract: string;
  source: string;
  jurisdiction: string;
  published_date: string;
  source_url: string;
  similarity_score: number;
  similarity_percentage?: number;
  overlap_flag: "POTENTIAL_OVERLAP" | "NOVEL_ANGLE";
  explanation?: string;
  claims_analysis?: string;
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

export function QuickPatentCheckModule() {
  const [ideaTitle, setIdeaTitle] = useState("");
  const [ideaDescription, setIdeaDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<IdeaPatentabilityResult | null>(null);
  const [isExpanded, setIsExpanded] = useState(true);

  const handleCheckPatent = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!ideaTitle.trim()) {
      setError("Please enter your invention or research idea title.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const data = await fetchApi<IdeaPatentabilityResult>("/api/patents/verify-idea/", {
        method: "POST",
        requiresAuth: false,
        body: JSON.stringify({
          idea_title: ideaTitle.trim(),
          idea_description: ideaDescription.trim(),
        }),
      });
      setResult(data);
    } catch (err: any) {
      console.error("Patent check failed", err);
      setError(err?.detail || err?.error || "Failed to query live patent engines. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card
      accentBorder="purple"
      className="p-5 sm:p-6 bg-white border border-[#DDD6FE] shadow-sm relative overflow-hidden transition-all"
    >
      {/* Background Decorative Accent */}
      <div className="absolute top-0 right-0 w-80 h-80 bg-linear-to-br from-[#EDE9FE]/40 via-[#F5F3FF]/20 to-transparent rounded-full blur-2xl pointer-events-none -mr-20 -mt-20" />

      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-4 border-b border-[#EDE9FE] relative z-10">
        <div className="flex items-start gap-3">
          <div className="p-2.5 rounded-xl bg-linear-to-br from-[#4C1D95] to-[#6D28D9] text-white shadow-xs shrink-0">
            <FileText className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-bold text-[#0F172A] tracking-tight">
                Live Patent Clearance &amp; Novelty Radar
              </h2>
              <Badge variant="primary" size="sm">
                USPTO &amp; WIPO
              </Badge>
            </div>
            <p className="text-xs text-[#475569] mt-0.5">
              Check if your idea or invention is already patented and evaluate prior-art novelty.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-end sm:self-center">
          <button
            type="button"
            onClick={() => setIsExpanded(!isExpanded)}
            className="text-xs font-semibold text-[#4C1D95] hover:text-[#6D28D9] flex items-center gap-1 px-2.5 py-1.5 rounded-lg hover:bg-[#F5F3FF] transition-colors cursor-pointer"
          >
            {isExpanded ? (
              <>
                <ChevronUp className="w-3.5 h-3.5" /> Collapse
              </>
            ) : (
              <>
                <ChevronDown className="w-3.5 h-3.5" /> Expand Checker
              </>
            )}
          </button>
          <Link href="/dashboard/patents">
            <Button variant="secondary" size="sm" rightIcon={<ArrowRight className="w-3.5 h-3.5" />}>
              Full Radar
            </Button>
          </Link>
        </div>
      </div>

      {isExpanded && (
        <div className="mt-4 space-y-4 relative z-10">
          {/* Form */}
          <form onSubmit={handleCheckPatent} className="space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="md:col-span-1">
                <label className="block text-xs font-bold text-[#1E293B] mb-1">
                  Idea / Invention Title <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={ideaTitle}
                  onChange={(e) => setIdeaTitle(e.target.value)}
                  placeholder="e.g. Asynchronous P2P Spoilage Allocation"
                  className="w-full text-xs sm:text-sm px-3.5 py-2.5 rounded-lg border border-[#CBD5E1] bg-white text-[#0F172A] placeholder-[#94A3B8] focus:outline-hidden focus:ring-2 focus:ring-[#7C3AED] focus:border-transparent transition-all"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-xs font-bold text-[#1E293B] mb-1">
                  Technical Mechanism &amp; Novelty Claims (Optional)
                </label>
                <input
                  type="text"
                  value={ideaDescription}
                  onChange={(e) => setIdeaDescription(e.target.value)}
                  placeholder="e.g. Local few-shot model adaptation under 5 gradient steps with edge consensus"
                  className="w-full text-xs sm:text-sm px-3.5 py-2.5 rounded-lg border border-[#CBD5E1] bg-white text-[#0F172A] placeholder-[#94A3B8] focus:outline-hidden focus:ring-2 focus:ring-[#7C3AED] focus:border-transparent transition-all"
                />
              </div>
            </div>

            {error && (
              <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div className="flex items-center justify-between pt-1">
              <span className="text-xs text-[#64748B] flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-[#059669]" /> USPTO, Google Patents &amp; WIPO databases
              </span>
              <Button
                type="submit"
                variant="primary"
                size="sm"
                disabled={loading || !ideaTitle.trim()}
                leftIcon={<Search className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />}
              >
                {loading ? "Searching Patent Registries..." : "Check if Patented"}
              </Button>
            </div>
          </form>

          {/* Verification Results Panel */}
          {result && (
            <div className="mt-4 p-4.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-4 animate-fade-in">
              {/* Verdict Header Banner */}
              <div
                className={`p-4 rounded-lg border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 ${
                  result.verdict === "HIGH_NOVELTY"
                    ? "bg-emerald-50 border-emerald-200 text-emerald-950"
                    : result.verdict === "MODERATE_OVERLAP"
                    ? "bg-amber-50 border-amber-200 text-amber-950"
                    : "bg-rose-50 border-rose-200 text-rose-950"
                }`}
              >
                <div className="flex items-start gap-3">
                  {result.verdict === "HIGH_NOVELTY" ? (
                    <div className="p-2 rounded-lg bg-emerald-600 text-white shrink-0 mt-0.5">
                      <ShieldCheck className="w-5 h-5" />
                    </div>
                  ) : result.verdict === "MODERATE_OVERLAP" ? (
                    <div className="p-2 rounded-lg bg-amber-600 text-white shrink-0 mt-0.5">
                      <Compass className="w-5 h-5" />
                    </div>
                  ) : (
                    <div className="p-2 rounded-lg bg-rose-600 text-white shrink-0 mt-0.5">
                      <ShieldAlert className="w-5 h-5" />
                    </div>
                  )}
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-white/80 shadow-2xs">
                        {result.verdict.replace(/_/g, " ")}
                      </span>
                      <span className="text-xs text-[#475569]">
                        Evaluated {result.evaluated_patents_count} prior-art citations
                      </span>
                    </div>
                    <h3 className="text-sm sm:text-base font-bold mt-0.5">{result.verdict_title}</h3>
                    <p className="text-xs mt-1 text-[#334155] leading-relaxed">
                      {result.recommendation}
                    </p>
                  </div>
                </div>

                {/* Score Pills */}
                <div className="flex sm:flex-col items-center sm:items-end justify-between w-full sm:w-auto shrink-0 border-t sm:border-t-0 pt-2 sm:pt-0 border-black/10 gap-2">
                  <div className="text-left sm:text-right">
                    <div className="text-xs font-semibold text-[#64748B]">Novelty Score</div>
                    <div className="text-xl font-extrabold text-[#0F172A]">{result.novelty_score} / 100</div>
                  </div>
                  <div className="text-right">
                    <div className="text-xs font-semibold text-[#64748B]">Max Overlap</div>
                    <div className="text-sm font-bold text-rose-700">{result.max_prior_art_similarity}%</div>
                  </div>
                </div>
              </div>

              {/* Keywords Extracted */}
              {result.extracted_keywords && result.extracted_keywords.length > 0 && (
                <div className="flex items-center gap-1.5 flex-wrap text-xs text-[#475569]">
                  <span className="font-semibold">Extracted Keywords:</span>
                  {result.extracted_keywords.map((kw, i) => (
                    <span key={i} className="px-2 py-0.5 rounded-md bg-[#EDE9FE] text-[#5B21B6] font-medium">
                      #{kw}
                    </span>
                  ))}
                </div>
              )}

              {/* Matching Patents List */}
              {result.prior_art_matches && result.prior_art_matches.length > 0 && (
                <div className="space-y-2 pt-1">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-[#475569]">
                    Top Matching Prior-Art Inventions Detected:
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                    {result.prior_art_matches.map((pat, idx) => (
                      <div
                        key={idx}
                        className="p-3 rounded-lg bg-white border border-[#CBD5E1] shadow-2xs hover:border-[#7C3AED] transition-all space-y-1.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="text-xs font-mono font-bold text-[#4C1D95] bg-[#F5F3FF] px-2 py-0.5 rounded-sm">
                            {pat.patent_number}
                          </span>
                          <span
                            className={`text-2xs font-bold px-2 py-0.5 rounded-full ${
                              pat.overlap_flag === "POTENTIAL_OVERLAP"
                                ? "bg-rose-100 text-rose-800"
                                : "bg-emerald-100 text-emerald-800"
                            }`}
                          >
                            {pat.overlap_flag.replace(/_/g, " ")}
                          </span>
                        </div>
                        <h5 className="text-xs font-bold text-[#0F172A] line-clamp-1">{pat.title}</h5>
                        <p className="text-2xs text-[#475569] line-clamp-2 leading-relaxed">
                          {pat.explanation || pat.abstract}
                        </p>
                        <div className="flex items-center justify-between text-2xs pt-1 border-t border-[#F1F5F9]">
                          <span className="text-[#64748B]">
                            Similarity: <b>{Math.round(pat.similarity_score * 100)}%</b>
                          </span>
                          {pat.source_url && (
                            <a
                              href={pat.source_url}
                              target="_blank"
                              rel="noreferrer"
                              className="text-[#4C1D95] hover:underline flex items-center gap-0.5 font-semibold"
                            >
                              View USPTO / WIPO <ExternalLink className="w-2.5 h-2.5" />
                            </a>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </Card>
  );
}
