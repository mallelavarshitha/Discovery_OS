"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  FileText,
  ShieldCheck,
  ShieldAlert,
  ExternalLink,
  Sparkles,
  RefreshCw,
  AlertCircle,
  Plus,
  X,
  Compass,
  FolderOpen,
  Search,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Input } from "@/components/ui/Input";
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
  // Live Idea Verifier State
  const [ideaTitle, setIdeaTitle] = useState("");
  const [ideaDescription, setIdeaDescription] = useState("");
  const [verifying, setVerifying] = useState(false);
  const [verifyError, setVerifyError] = useState<string | null>(null);
  const [verifyResult, setVerifyResult] = useState<IdeaPatentabilityResult | null>(null);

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

  const handleReset = () => {
    setIdeaTitle("");
    setIdeaDescription("");
    setVerifyResult(null);
    setVerifyError(null);
  };

  return (
    <div className="space-y-6 animate-fade-in pb-16">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-3 border-b border-[#EDE9FE]">
        <div>
          <div className="flex items-center gap-2">
            <Badge variant="primary" size="sm">
              Stage 6 • Patent Intelligence & Freedom-to-Operate
            </Badge>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#F5F3FF] text-[#4C1D95] border border-[#DDD6FE] font-bold">
              USPTO • Google Patents • WIPO PCT
            </span>
          </div>
          <h1 className="text-2xl font-bold text-[#0F172A] tracking-tight flex items-center gap-2 mt-1">
            <FileText className="w-6 h-6 text-[#4C1D95]" />
            Live Patent Clearance & Novelty Radar
          </h1>
          <p className="text-xs sm:text-sm text-[#475569]">
            Verify whether inventions, research ideas, and claims have prior-art overlap across patent registries.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {(ideaTitle || verifyResult) && (
            <Button
              variant="secondary"
              size="sm"
              onClick={handleReset}
              leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
            >
              Clear Radar
            </Button>
          )}
          <Link href="/dashboard/projects">
            <Button variant="secondary" size="sm" leftIcon={<FolderOpen className="w-4 h-4" />}>
              Project Workspaces
            </Button>
          </Link>
        </div>
      </div>

      {/* ==============================================================================
          LIVE IDEA PATENTABILITY VERIFICATION ENGINE
      ============================================================================== */}
      <Card
        accentBorder="purple"
        className="p-5 sm:p-6 bg-[#FFFFFF] border border-[#DDD6FE] shadow-sm relative overflow-hidden space-y-4"
      >
        <div className="flex items-center justify-between gap-4 pb-3 border-b border-[#F1F5F9]">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#F5F3FF] border border-[#DDD6FE] flex items-center justify-center text-[#4C1D95]">
              <Compass className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-[#0F172A] flex items-center gap-2">
                Live Idea Patentability & Prior-Art Radar
              </h2>
              <p className="text-xs text-[#64748B]">
                Screen your invention or scientific proposition against global patent databases before drafting claims.
              </p>
            </div>
          </div>
        </div>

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
        <form onSubmit={handleVerifyIdea} className="space-y-3.5">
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
              rows={3}
              placeholder="Describe key architectures, frequency bands, physical constraints, or algorithmic mechanisms (e.g., uses 50MHz/2MHz impedance ratio to decouple ionic salinity without physical core extraction)..."
              value={ideaDescription}
              onChange={(e) => setIdeaDescription(e.target.value)}
              disabled={verifying}
              className="w-full text-xs p-3 rounded-xl border border-[#CBD5E1] bg-white text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#4C1D95] focus:border-transparent transition-all font-sans"
            />
          </div>

          {/* Submit Button */}
          <div className="flex items-center justify-end pt-1">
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
              className="bg-[#4C1D95] hover:bg-[#3B0764] text-white font-bold"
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
                  className="p-1 rounded text-[#64748B] hover:text-[#0F172A] cursor-pointer"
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

        {/* Informational Guidance when no check has been performed yet */}
        {!verifyResult && !verifying && (
          <div className="p-8 text-center bg-[#F8FAFC] rounded-xl border border-dashed border-[#CBD5E1] space-y-2">
            <div className="w-10 h-10 rounded-xl bg-white border border-[#CBD5E1] text-[#4C1D95] flex items-center justify-center mx-auto shadow-xs">
              <Search className="w-5 h-5 text-[#4C1D95]" />
            </div>
            <h3 className="text-xs font-bold text-[#0F172A] uppercase tracking-wider font-mono">
              Ready for Prior-Art Analysis
            </h3>
            <p className="text-xs text-[#64748B] max-w-md mx-auto">
              Enter your invention title and optional technical claims above. The radar evaluates live similarity across USPTO, Google Patents, and WIPO databases.
            </p>
          </div>
        )}
      </Card>
    </div>
  );
}
