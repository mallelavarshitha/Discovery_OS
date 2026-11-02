"use client";

import React from "react";
import {
  X,
  Scale,
  ThumbsUp,
  AlertTriangle,
  ExternalLink,
  BookOpen,
  Calendar,
  User,
  Quote,
  CheckCircle2,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";

export interface ComparisonPaper {
  id: string;
  title: string;
  abstract: string;
  source_url?: string;
  authors?: string[] | string;
  published_date?: string;
  doi_or_id?: string;
  advantages?: string[];
  disadvantages?: string[];
  metadata?: Record<string, any>;
}

interface PaperComparisonModalProps {
  isOpen: boolean;
  onClose: () => void;
  papers: ComparisonPaper[];
}

export function PaperComparisonModal({
  isOpen,
  onClose,
  papers,
}: PaperComparisonModalProps) {
  if (!isOpen || papers.length === 0) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/60 backdrop-blur-sm animate-fade-in">
      <div className="bg-[#FAF7F2] border border-[#D8CEBF] rounded-3xl shadow-2xl w-full max-w-6xl max-h-[90vh] flex flex-col overflow-hidden text-[#3E2C1C]">
        {/* Header */}
        <div className="px-6 py-4 bg-[#F0EAE0] border-b border-[#E5DDD0] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-[#7C3F00] text-white shadow-xs">
              <Scale className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-[#3E2C1C]">
                  Scientific Literature Comparison Matrix
                </h3>
                <Badge variant="primary" size="sm">
                  {papers.length} Papers Selected
                </Badge>
              </div>
              <p className="text-xs text-[#705742]">
                Side-by-side methodological advantages, limitations, and empirical trade-offs
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#705742] hover:text-[#3E2C1C] hover:bg-[#E5DDD0] transition-colors cursor-pointer"
            title="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Comparison Grid Table */}
        <div className="flex-1 overflow-auto p-6">
          <div
            className="grid gap-4 min-w-[700px]"
            style={{
              gridTemplateColumns: `repeat(${papers.length}, minmax(300px, 1fr))`,
            }}
          >
            {papers.map((paper, idx) => {
              const authorsStr = Array.isArray(paper.authors)
                ? paper.authors.join(", ")
                : paper.authors || "Unknown Authors";
              const dateStr = paper.published_date
                ? new Date(paper.published_date).getFullYear()
                : "Recent";
              const engineSource = paper.metadata?.source || "Academic Index";
              const advList = paper.advantages || [];
              const disList = paper.disadvantages || [];

              return (
                <div
                  key={paper.id || idx}
                  className="flex flex-col bg-[#F0EAE0]/60 rounded-2xl border border-[#E5DDD0] overflow-hidden shadow-xs"
                >
                  {/* Paper Header Box */}
                  <div className="p-4 bg-[#FAF7F2] border-b border-[#E5DDD0] space-y-2">
                    <div className="flex items-center justify-between gap-1 text-[10px] font-mono text-[#705742]">
                      <span className="px-2 py-0.5 rounded-md bg-[#EAE2D5] font-semibold text-[#7C3F00] truncate max-w-[180px]">
                        {engineSource}
                      </span>
                      <span>{dateStr}</span>
                    </div>

                    <h4 className="text-xs font-bold text-[#3E2C1C] leading-snug line-clamp-3">
                      {paper.title}
                    </h4>

                    <div className="text-[10px] text-[#705742] flex items-center gap-1.5 truncate">
                      <User className="w-3 h-3 text-[#7C3F00] shrink-0" />
                      <span className="truncate">{authorsStr}</span>
                    </div>

                    {paper.doi_or_id && (
                      <div className="text-[10px] font-mono text-[#705742] truncate">
                        DOI: {paper.doi_or_id}
                      </div>
                    )}
                  </div>

                  {/* Body Comparison Cells */}
                  <div className="p-4 space-y-4 flex-1 text-xs">
                    {/* Methodological Advantages */}
                    <div className="space-y-2">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-[#4E6B34]">
                        <ThumbsUp className="w-3.5 h-3.5 text-[#6B8E4E]" />
                        <span>Key Advantages & Strengths:</span>
                      </div>
                      {advList.length > 0 ? (
                        <ul className="space-y-1.5 bg-[#EAF2E4]/60 p-2.5 rounded-xl border border-[#C5DCB8]">
                          {advList.map((adv, i) => (
                            <li
                              key={i}
                              className="text-[11px] text-[#3E2C1C] flex items-start gap-1.5 leading-snug"
                            >
                              <span className="text-[#6B8E4E] font-bold">✓</span>
                              <span>{adv}</span>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="text-[11px] text-[#705742] italic bg-[#EAF2E4]/30 p-2 rounded-lg">
                          Standard empirical protocol baseline.
                        </p>
                      )}
                    </div>

                    {/* Disadvantages / Limitations */}
                    <div className="space-y-2">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-[#B3541E]">
                        <AlertTriangle className="w-3.5 h-3.5 text-[#B3541E]" />
                        <span>Critical Limitations:</span>
                      </div>
                      {disList.length > 0 ? (
                        <ul className="space-y-1.5 bg-[#FDF0E9]/60 p-2.5 rounded-xl border border-[#F3CDBC]">
                          {disList.map((dis, i) => (
                            <li
                              key={i}
                              className="text-[11px] text-[#3E2C1C] flex items-start gap-1.5 leading-snug"
                            >
                              <span className="text-[#B3541E] font-bold">⚠️</span>
                              <span>{dis}</span>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="text-[11px] text-[#705742] italic bg-[#FDF0E9]/30 p-2 rounded-lg">
                          Boundary conditions subject to lab validation.
                        </p>
                      )}
                    </div>

                    {/* Abstract Excerpt */}
                    <div className="space-y-1 pt-2 border-t border-[#E5DDD0]/70">
                      <span className="text-[10px] font-mono uppercase text-[#705742] font-semibold">
                        Abstract Excerpt:
                      </span>
                      <p className="text-[11px] text-[#705742] leading-relaxed line-clamp-5">
                        {paper.abstract || "No abstract available for this work."}
                      </p>
                    </div>
                  </div>

                  {/* Footer Link */}
                  {paper.source_url && (
                    <div className="p-3 bg-[#FAF7F2] border-t border-[#E5DDD0] flex justify-end">
                      <a
                        href={paper.source_url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] font-mono text-[#7C3F00] font-bold hover:underline"
                      >
                        <span>View Source Paper</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-3 bg-[#F0EAE0] border-t border-[#E5DDD0] flex items-center justify-between text-xs">
          <span className="text-[#705742] font-mono">
            Comparing {papers.length} scholarly works
          </span>
          <Button variant="secondary" size="sm" onClick={onClose}>
            Close Matrix
          </Button>
        </div>
      </div>
    </div>
  );
}
