"use client";

import React from "react";
import { FlaskConical, Plus, CheckCircle2, TrendingUp, ArrowRight, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";

export default function HypothesesPage() {
  const hypotheses = [
    {
      id: "HYP-001",
      statement: "Incorporating a fluoro-substituted azetidine linker at position C7 will enhance hydrophobic packing in Switch-II, increasing cell-membrane permeability by >3.5x.",
      target: "KRAS G12D / HRAS Isoform",
      confidence: 0.91,
      status: "Validation Ready",
      falsificationCriteria: "IC50 shift > 500nM in wild-type control lines or lack of cytosolic accumulation.",
    },
    {
      id: "HYP-002",
      statement: "Passivating methylammonium lead iodide perovskite grain boundaries with 2D phenylethylammonium iodide forms a self-healing moisture barrier extending T80 lifetime past 2,000h.",
      target: "MAPbI3 Photovoltaic Layer",
      confidence: 0.86,
      status: "In Simulation",
      falsificationCriteria: "Efficiency loss > 15% under ISOS-D-1 damp heat testing (85°C / 85% RH).",
    },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-2 border-b border-slate-800/80">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Hypothesis Formulation Engine</h1>
          <p className="text-xs sm:text-sm text-slate-400">
            Falsifiable propositions with mathematical confidence scores and automated experimental proposals.
          </p>
        </div>
        <Button variant="glow" size="sm" leftIcon={<Plus className="w-4 h-4" />}>
          Generate New Hypotheses
        </Button>
      </div>

      <div className="space-y-4">
        {hypotheses.map((hyp) => (
          <Card key={hyp.id} accentBorder="blue" hoverEffect className="p-6">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono font-bold text-electric-400 bg-navy-900 border border-slate-800 px-2.5 py-1 rounded">
                    {hyp.id}
                  </span>
                  <Badge variant="primary" size="sm">
                    {hyp.target}
                  </Badge>
                </div>
                <Badge variant={hyp.status === "Validation Ready" ? "success" : "warning"} size="sm" dot>
                  {hyp.status}
                </Badge>
              </div>

              <p className="font-semibold text-sm sm:text-base text-white leading-relaxed">
                "{hyp.statement}"
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs bg-navy-900/80 p-3 rounded-xl border border-slate-800">
                <div>
                  <span className="text-slate-400 font-medium">Confidence Score:</span>
                  <div className="text-emerald-400 font-bold text-sm mt-0.5">
                    {(hyp.confidence * 100).toFixed(0)}% (Multi-evidence Bayesian Prior)
                  </div>
                </div>
                <div>
                  <span className="text-slate-400 font-medium">Falsification Protocol:</span>
                  <div className="text-slate-300 truncate mt-0.5 font-mono text-[11px]" title={hyp.falsificationCriteria}>
                    {hyp.falsificationCriteria}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end pt-2">
                <Button variant="outline" size="sm" rightIcon={<ArrowRight className="w-3.5 h-3.5" />}>
                  Design Verification Experiment
                </Button>
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
