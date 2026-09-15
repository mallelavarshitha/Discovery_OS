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
  Award,
  Info,
  Layers,
  Percent,
  Plus,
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

export default function PatentsPage() {
  const [patentChecks, setPatentChecks] = useState<PatentCheckItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterFlag, setFilterFlag] = useState<"ALL" | "NOVEL_ANGLE" | "POTENTIAL_OVERLAP">("ALL");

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

  // Filtered list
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
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-2 border-b border-slate-800/80">
        <div>
          <div className="flex items-center gap-2">
            <Badge variant="primary" size="sm">
              Phase 8 • Patent Intelligence & Research Novelty
            </Badge>
          </div>
          <h1 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2 mt-1">
            <FileText className="w-6 h-6 text-electric-400" />
            Patent Intelligence & Prior-Art Novelty Radar
          </h1>
          <p className="text-xs sm:text-sm text-slate-400">
            Vector-grounded prior-art similarity checks, claim overlap flags, and novel angle differentiators.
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

      {/* Aggregate Overview Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card accentBorder="blue" className="p-4 bg-navy-900/80">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono text-slate-400 uppercase">Prior-Art Checks</span>
            <FileText className="w-4 h-4 text-electric-400" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-white">{patentChecks.length}</span>
            <span className="text-xs text-slate-400 font-mono">Evaluated</span>
          </div>
        </Card>

        <Card accentBorder="blue" className="p-4 bg-navy-900/80">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono text-slate-400 uppercase">Novel Angles</span>
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-emerald-400">{novelAnglesCount}</span>
            <span className="text-xs text-slate-400 font-mono">Differentiated</span>
          </div>
        </Card>

        <Card accentBorder="blue" className="p-4 bg-navy-900/80">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono text-slate-400 uppercase">Potential Overlaps</span>
            <ShieldAlert className="w-4 h-4 text-amber-400" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-amber-400">{potentialOverlapsCount}</span>
            <span className="text-xs text-slate-400 font-mono">Flagged</span>
          </div>
        </Card>

        <Card accentBorder="blue" className="p-4 bg-navy-900/80">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono text-slate-400 uppercase">Average Vector Sim</span>
            <Percent className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-cyan-400">{avgSimilarity}%</span>
            <span className="text-xs text-slate-400 font-mono">Cosine Similarity</span>
          </div>
        </Card>
      </div>

      {/* Academic Disclaimer Notice */}
      <div className="p-4 rounded-xl bg-amber-950/30 border border-amber-800/50 flex items-start gap-3 text-xs text-amber-200/90 leading-relaxed">
        <Info className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
        <div>
          <strong className="text-amber-300 font-semibold block text-[11px] uppercase tracking-wider mb-0.5">
            Academic & Research Novelty Signal Disclaimer
          </strong>
          This intelligence module uses vector embeddings to compare hypotheses against indexed patent databases for research novelty scoping. It does <strong>not</strong> constitute formal legal Freedom-to-Operate (FTO) advice or patent claim validation.
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs font-mono">
          <span className="text-slate-400">Filter:</span>
          <button
            onClick={() => setFilterFlag("ALL")}
            className={`px-2.5 py-1 rounded-lg border transition-all ${
              filterFlag === "ALL"
                ? "bg-electric-600 text-white border-electric-500"
                : "bg-navy-950 text-slate-400 border-slate-800 hover:text-white"
            }`}
          >
            All ({patentChecks.length})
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

        <div className="w-full sm:w-72">
          <Input
            placeholder="Search patents or hypotheses..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            leftIcon={<Search className="w-4 h-4 text-slate-400" />}
          />
        </div>
      </div>

      {/* Main Content */}
      {loading ? (
        <div className="min-h-[260px] flex flex-col items-center justify-center space-y-3">
          <RefreshCw className="w-6 h-6 animate-spin text-electric-400" />
          <p className="text-xs text-slate-400 font-mono">Loading Patent Intelligence...</p>
        </div>
      ) : error ? (
        <div className="p-6 rounded-xl bg-rose-950/60 border border-rose-800 text-rose-300 text-sm flex items-start gap-3">
          <AlertCircle className="w-5 h-5 flex-shrink-0 text-rose-400" />
          <div>
            <h4 className="font-bold">Error loading patent intelligence</h4>
            <p className="text-xs text-rose-400 mt-1">{error}</p>
          </div>
        </div>
      ) : filteredChecks.length === 0 ? (
        <Card accentBorder="blue" className="p-12 text-center bg-navy-900/60 border-dashed border-slate-800">
          <div className="max-w-md mx-auto space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-electric-600/20 text-electric-400 border border-electric-500/30 flex items-center justify-center mx-auto shadow-glow-sm">
              <FileText className="w-7 h-7" />
            </div>
            <div className="space-y-1">
              <h3 className="text-lg font-bold text-white">No Patent Intelligence Checks Found</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Run the **Patent Check Agent (Stage 6)** inside your active Project Workspace to evaluate prior-art patent overlaps.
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
                accentBorder="blue"
                hoverEffect
                className={`p-6 ${
                  isNovel ? "border-emerald-800/40" : "border-amber-800/40"
                }`}
              >
                <div className="space-y-4">
                  {/* Top Badges */}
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
                      <span className="bg-navy-950 px-2 py-0.5 rounded border border-slate-800">
                        {check.patent_doi_or_id || "PATENT"}
                      </span>
                      {check.patent_published_date && (
                        <span>{check.patent_published_date}</span>
                      )}
                    </div>
                  </div>

                  {/* Patent Title */}
                  <div>
                    <h3 className="text-base sm:text-lg font-bold text-white leading-snug">
                      {check.patent_title}
                    </h3>
                  </div>

                  {/* Testing Hypothesis */}
                  <div className="p-3 rounded-xl bg-navy-950/90 border border-slate-800 text-xs text-slate-300 space-y-1">
                    <span className="text-[10px] font-mono text-slate-500 uppercase block font-semibold">
                      Evaluated Proposition (Hypothesis):
                    </span>
                    <p className="text-white italic">"{check.hypothesis_text}"</p>
                  </div>

                  {/* AI Explanation Box */}
                  <div
                    className={`p-4 rounded-xl border text-xs leading-relaxed space-y-1 ${
                      isNovel
                        ? "bg-emerald-950/30 border-emerald-800/40 text-emerald-100"
                        : "bg-amber-950/30 border-amber-800/40 text-amber-100"
                    }`}
                  >
                    <span className="text-[10px] font-mono uppercase font-bold tracking-wider block opacity-80">
                      Prior-Art Comparison & Differentiation Rationale:
                    </span>
                    <p className="text-slate-200 text-xs sm:text-sm">
                      {check.explanation}
                    </p>
                  </div>

                  {/* Bottom Actions */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800/60">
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
                        className="text-xs font-mono text-cyan-400 hover:text-cyan-300 flex items-center gap-1 underline underline-offset-2 transition-colors"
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
  );
}
