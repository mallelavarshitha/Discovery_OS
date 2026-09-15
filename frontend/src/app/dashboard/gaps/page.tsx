"use client";

import React from "react";
import { GitPullRequestDraft, Sparkles, AlertTriangle, ArrowRight, Zap } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";

export default function ResearchGapsPage() {
  const gaps = [
    {
      title: "Absence of low-nanomolar selectivity for Switch-II pocket in GTP-bound state",
      domain: "Structural Oncology",
      contradiction: "Paper A asserts covalent locking prevents nucleotide exchange; Paper B demonstrates active GTP cycling in non-small cell lung cancer models.",
      impact: "High Breakthrough Potential",
      confidence: "94%",
    },
    {
      title: "Lack of long-term photochemical stability benchmarks above 85°C",
      domain: "Materials Science",
      contradiction: "Degradation pathways documented in inert nitrogen but uncharacterized under ambient relative humidity variations.",
      impact: "Commercial Barrier",
      confidence: "88%",
    },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-2 border-b border-slate-800/80">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Research Gaps & Contradictions</h1>
          <p className="text-xs sm:text-sm text-slate-400">
            AI-extracted knowledge voids, unproven assumptions, and literature conflicts.
          </p>
        </div>
        <Button variant="glow" size="sm" leftIcon={<Zap className="w-4 h-4" />}>
          Run Gap Discovery Scan
        </Button>
      </div>

      <div className="space-y-4">
        {gaps.map((gap, idx) => (
          <Card key={idx} accentBorder="blue" hoverEffect className="p-6">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Badge variant="warning" size="sm" dot>
                  {gap.domain}
                </Badge>
                <span className="text-xs font-mono text-electric-400 font-semibold">
                  AI Confidence: {gap.confidence}
                </span>
              </div>

              <h3 className="font-bold text-base text-white">{gap.title}</h3>

              <div className="p-3.5 rounded-lg bg-navy-900 border border-slate-800 text-xs text-slate-300 space-y-1">
                <span className="font-semibold text-amber-400 flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5" /> Detected Literature Tension:
                </span>
                <p className="leading-relaxed">{gap.contradiction}</p>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-slate-800/80">
                <span className="text-xs text-slate-400 font-mono">
                  Impact: <strong className="text-white">{gap.impact}</strong>
                </span>
                <Button variant="outline" size="sm" rightIcon={<ArrowRight className="w-3.5 h-3.5" />}>
                  Formulate Hypothesis on Gap
                </Button>
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
