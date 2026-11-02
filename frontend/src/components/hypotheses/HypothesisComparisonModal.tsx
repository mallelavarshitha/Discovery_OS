"use client";

import React from "react";
import {
  X,
  Scale,
  Target,
  ShieldAlert,
  Sparkles,
  Lightbulb,
  CheckCircle2,
  GitBranch,
  Layers,
  ArrowRight,
  TrendingUp,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";

export interface ComparisonHypothesis {
  id: string;
  project: string;
  gap_title?: string;
  gap_type?: string;
  gap_type_display?: string;
  gap_impact_score?: number;
  hypothesis_text: string;
  rationale: string;
  testability: "HIGH" | "MEDIUM" | "LOW" | string;
  testability_display?: string;
  confidence_score: number;
  falsification_criteria: string;
  created_at?: string;
}

interface HypothesisComparisonModalProps {
  isOpen: boolean;
  onClose: () => void;
  hypotheses: ComparisonHypothesis[];
}

export function HypothesisComparisonModal({
  isOpen,
  onClose,
  hypotheses,
}: HypothesisComparisonModalProps) {
  if (!isOpen || hypotheses.length === 0) return null;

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
                  Bayesian Hypothesis Comparison Matrix
                </h3>
                <Badge variant="primary" size="sm">
                  {hypotheses.length} Selected
                </Badge>
              </div>
              <p className="text-xs text-[#705742]">
                Side-by-side prior odds, falsification boundaries, testability rankings, and chained gap impact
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
              gridTemplateColumns: `repeat(${hypotheses.length}, minmax(300px, 1fr))`,
            }}
          >
            {hypotheses.map((hyp, idx) => {
              const testabilityColor =
                hyp.testability === "HIGH"
                  ? "bg-[#6B8E4E] text-white"
                  : hyp.testability === "LOW"
                  ? "bg-[#B3541E] text-white"
                  : "bg-[#7C3F00] text-white";

              return (
                <div
                  key={hyp.id || idx}
                  className="bg-[#F0EAE0] border border-[#E5DDD0] rounded-2xl p-5 flex flex-col justify-between space-y-4 shadow-sm"
                >
                  <div className="space-y-4">
                    {/* Top Tag & Confidence Score */}
                    <div className="flex items-center justify-between pb-3 border-b border-[#E5DDD0]">
                      <span className="text-xs font-mono font-bold text-[#7C3F00] bg-[#FAF7F2] border border-[#E5DDD0] px-2.5 py-0.5 rounded-md">
                        HYPOTHESIS #{idx + 1}
                      </span>
                      <div className="flex items-center gap-1.5 font-mono text-xs font-bold text-[#6B8E4E] bg-[#6B8E4E]/10 border border-[#6B8E4E]/20 px-2 py-0.5 rounded-full">
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>Score: {hyp.confidence_score}/10</span>
                      </div>
                    </div>

                    {/* Proposition Title */}
                    <div>
                      <span className="text-[10px] font-mono text-[#7C3F00] uppercase font-bold block mb-1">
                        Scientific Proposition
                      </span>
                      <h4 className="text-sm font-bold text-[#3E2C1C] leading-snug">
                        "{hyp.hypothesis_text}"
                      </h4>
                    </div>

                    {/* Testability & Gap Type Badges */}
                    <div className="flex flex-wrap items-center gap-1.5 pt-1">
                      <span
                        className={`text-[10px] font-mono px-2 py-0.5 rounded font-bold ${testabilityColor}`}
                      >
                        {hyp.testability} Testability
                      </span>
                      {hyp.gap_type && (
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#FAF7F2] border border-[#E5DDD0] text-[#705742] font-semibold">
                          {hyp.gap_type_display || hyp.gap_type}
                        </span>
                      )}
                    </div>

                    {/* Chained Rationale */}
                    <div className="p-3.5 rounded-xl bg-[#FAF7F2] border border-[#E5DDD0] space-y-1.5">
                      <span className="text-[10px] font-mono uppercase text-[#7C3F00] font-bold flex items-center gap-1">
                        <GitBranch className="w-3.5 h-3.5" />
                        Chained Gap Rationale:
                      </span>
                      <p className="text-xs text-[#3E2C1C]/80 leading-relaxed">
                        {hyp.rationale}
                      </p>
                      {hyp.gap_title && (
                        <p className="text-[11px] font-mono text-[#705742] pt-1.5 border-t border-[#E5DDD0]">
                          <strong>Gap Origin:</strong> {hyp.gap_title}
                        </p>
                      )}
                    </div>

                    {/* Falsification Boundary */}
                    <div className="p-3.5 rounded-xl bg-[#FDF5F0] border border-[#F5D5C6] space-y-1.5">
                      <span className="text-[10px] font-mono uppercase text-[#B3541E] font-bold flex items-center gap-1">
                        <ShieldAlert className="w-3.5 h-3.5" />
                        Falsification Boundary:
                      </span>
                      <p className="text-xs text-[#5C260A] italic leading-relaxed">
                        "{hyp.falsification_criteria}"
                      </p>
                    </div>
                  </div>

                  {/* Footer Action */}
                  <div className="pt-3 border-t border-[#E5DDD0] flex items-center justify-between">
                    <span className="text-[10px] font-mono text-[#705742]">
                      Stage 4 Proposition
                    </span>
                    <a
                      href={`/dashboard/projects/${hyp.project}`}
                      className="inline-flex items-center gap-1 text-xs font-mono font-bold text-[#7C3F00] hover:underline"
                    >
                      <span>Open Workspace</span>
                      <ArrowRight className="w-3 h-3" />
                    </a>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-3.5 bg-[#F0EAE0] border-t border-[#E5DDD0] flex items-center justify-between text-xs font-mono">
          <span className="text-[#705742]">
            DiscoveryOS Multi-Hypothesis Comparative Evaluation
          </span>
          <Button variant="outline" size="sm" onClick={onClose}>
            Close Matrix
          </Button>
        </div>
      </div>
    </div>
  );
}
