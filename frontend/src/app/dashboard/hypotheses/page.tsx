"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { FlaskConical, Plus, CheckCircle2, TrendingUp, ArrowRight, Sparkles, Lightbulb, Target, ShieldAlert, Layers } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { fetchApi } from "@/lib/api";

interface LiveHypothesis {
  id: string;
  project: string;
  gap: string;
  gap_title: string;
  gap_type: string;
  gap_type_display: string;
  gap_impact_score: number;
  hypothesis_text: string;
  rationale: string;
  testability: "HIGH" | "MEDIUM" | "LOW";
  testability_display: string;
  confidence_score: number;
  falsification_criteria: string;
  is_selected: boolean;
  created_at: string;
}

export default function HypothesesPage() {
  const [hypotheses, setHypotheses] = useState<LiveHypothesis[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const data = await fetchApi<LiveHypothesis[]>("/api/hypotheses/");
        setHypotheses(data);
      } catch (err) {
        console.error("Could not fetch hypotheses", err);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-2 border-b border-[#EDE9FE]">
        <div>
          <h1 className="text-2xl font-bold text-[#0F172A] tracking-tight flex items-center gap-2">
            <Lightbulb className="w-6 h-6 text-[#4C1D95]" />
            Hypothesis Formulation Engine
          </h1>
          <p className="text-xs sm:text-sm text-[#475569]">
            Falsifiable scientific propositions chained from literature gaps with quantitative testability benchmarks.
          </p>
        </div>
        <Link href="/dashboard">
          <Button variant="glow" size="sm" leftIcon={<Sparkles className="w-4 h-4" />}>
            Explore Active Projects
          </Button>
        </Link>
      </div>

      {hypotheses.length === 0 && !loading ? (
        <Card accentBorder="purple" className="p-12 text-center bg-[#FFFFFF] border-dashed border-[#CBD5E1] shadow-xs">
          <div className="max-w-md mx-auto space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-[#F5F3FF] text-[#4C1D95] border border-[#DDD6FE] flex items-center justify-center mx-auto shadow-xs">
              <Lightbulb className="w-7 h-7" />
            </div>
            <div className="space-y-1">
              <h3 className="text-lg font-bold text-[#0F172A]">No Hypotheses Formulated Yet</h3>
              <p className="text-xs text-[#475569] leading-relaxed">
                Open a research project workspace and trigger the AI Hypothesis Generation agent to formulate testable propositions.
              </p>
            </div>
            <Link href="/dashboard">
              <Button variant="glow" size="md">
                Go to Projects Dashboard
              </Button>
            </Link>
          </div>
        </Card>
      ) : (
        <div className="space-y-4">
          {hypotheses.map((hyp, idx) => (
            <Card key={hyp.id} accentBorder="purple" hoverEffect className="p-6 bg-[#FFFFFF] border border-[#EDE9FE] shadow-xs">
              <div className="space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-mono font-bold text-[#3B0764] bg-[#F5F3FF] border border-[#DDD6FE] px-2.5 py-0.5 rounded">
                      HYPOTHESIS #{idx + 1}
                    </span>
                    <span className="text-[11px] font-mono text-[#1D4ED8] bg-[#EFF6FF] border border-[#BFDBFE] px-2.5 py-0.5 rounded-full font-medium">
                      {hyp.gap_type_display || hyp.gap_type}
                    </span>
                    <span className="text-[11px] font-mono text-[#047857] bg-[#ECFDF5] border border-[#A7F3D0] px-2.5 py-0.5 rounded-full flex items-center gap-1 font-semibold">
                      <Target className="w-3 h-3 text-[#059669]" />
                      {hyp.testability} Testability
                    </span>
                  </div>

                  <span className="text-xs font-mono text-[#64748B]">
                    Confidence: <strong className="text-[#047857]">{hyp.confidence_score}/10</strong>
                  </span>
                </div>

                <h3 className="text-sm sm:text-base font-bold text-[#0F172A] leading-relaxed">
                  "{hyp.hypothesis_text}"
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                  <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-1">
                    <span className="text-[10px] font-mono text-[#3B0764] uppercase font-bold flex items-center gap-1">
                      <Lightbulb className="w-3.5 h-3.5" /> Chained Gap Rationale:
                    </span>
                    <p className="text-[#334155] text-xs leading-relaxed">
                      {hyp.rationale}
                    </p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-[#FEF2F2] border border-[#FECACA] space-y-1">
                    <span className="text-[10px] font-mono text-[#B91C1C] uppercase font-bold flex items-center gap-1">
                      <ShieldAlert className="w-3.5 h-3.5" /> Falsification Criteria:
                    </span>
                    <p className="text-[#7F1D1D] text-xs leading-relaxed italic">
                      "{hyp.falsification_criteria}"
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-[#F1F5F9]">
                  <span className="text-xs text-[#64748B] font-mono">
                    Parent Gap: <strong className="text-[#0F172A]">{hyp.gap_title}</strong>
                  </span>
                  <Link href={`/dashboard/projects/${hyp.project}`}>
                    <Button variant="outline" size="sm" rightIcon={<ArrowRight className="w-3.5 h-3.5" />}>
                      Open Project Workspace
                    </Button>
                  </Link>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
