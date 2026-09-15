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
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-2 border-b border-slate-800/80">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2">
            <Lightbulb className="w-6 h-6 text-electric-400" />
            Hypothesis Formulation Engine
          </h1>
          <p className="text-xs sm:text-sm text-slate-400">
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
        <Card accentBorder="blue" className="p-12 text-center bg-navy-900/60 border-dashed border-slate-800">
          <div className="max-w-md mx-auto space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-electric-600/20 text-electric-400 border border-electric-500/30 flex items-center justify-center mx-auto shadow-glow-sm">
              <Lightbulb className="w-7 h-7" />
            </div>
            <div className="space-y-1">
              <h3 className="text-lg font-bold text-white">No Hypotheses Formulated Yet</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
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
            <Card key={hyp.id} accentBorder="blue" hoverEffect className="p-6 bg-navy-900/90">
              <div className="space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-mono font-bold text-electric-400 bg-navy-950 border border-slate-800 px-2.5 py-0.5 rounded">
                      HYPOTHESIS #{idx + 1}
                    </span>
                    <span className="text-[11px] font-mono text-cyan-300 bg-cyan-950/80 border border-cyan-800/60 px-2.5 py-0.5 rounded-full">
                      {hyp.gap_type_display || hyp.gap_type}
                    </span>
                    <span className="text-[11px] font-mono text-emerald-300 bg-emerald-950/80 border border-emerald-800/60 px-2.5 py-0.5 rounded-full flex items-center gap-1">
                      <Target className="w-3 h-3 text-emerald-400" />
                      {hyp.testability} Testability
                    </span>
                  </div>

                  <span className="text-xs font-mono text-slate-400">
                    Confidence: <strong className="text-emerald-400">{hyp.confidence_score}/10</strong>
                  </span>
                </div>

                <h3 className="text-sm sm:text-base font-bold text-white leading-relaxed">
                  "{hyp.hypothesis_text}"
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs bg-navy-950/80 p-3.5 rounded-xl border border-slate-800">
                  <div className="space-y-1">
                    <span className="text-[10px] font-mono text-electric-400 uppercase font-semibold">
                      Chained Gap Rationale:
                    </span>
                    <p className="text-slate-300 text-xs leading-relaxed">
                      {hyp.rationale}
                    </p>
                  </div>
                  <div className="space-y-1">
                    <span className="text-[10px] font-mono text-rose-400 uppercase font-semibold">
                      Falsification Criteria:
                    </span>
                    <p className="text-slate-300 text-xs leading-relaxed italic">
                      "{hyp.falsification_criteria}"
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-slate-800/80">
                  <span className="text-xs text-slate-400 font-mono">
                    Parent Gap: <strong className="text-slate-200">{hyp.gap_title}</strong>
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
