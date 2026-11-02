"use client";

import React from "react";
import { GitPullRequestDraft, Sparkles, AlertTriangle, ArrowRight, Zap } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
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
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-2 border-b border-[#EDE9FE]">
        <div>
          <h1 className="text-2xl font-bold text-[#0F172A] tracking-tight">Research Gaps & Contradictions</h1>
          <p className="text-xs sm:text-sm text-[#475569]">
            AI-extracted knowledge voids, unproven assumptions, and literature conflicts.
          </p>
        </div>
        <Button variant="glow" size="sm" leftIcon={<Zap className="w-4 h-4" />}>
          Run Gap Discovery Scan
        </Button>
      </div>

      <div className="space-y-4">
        {gaps.map((gap, idx) => (
          <Card key={idx} accentBorder="purple" hoverEffect className="p-6 bg-[#FFFFFF] border border-[#EDE9FE] shadow-xs">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Badge variant="warning" size="sm" dot>
                  {gap.domain}
                </Badge>
                <span className="text-xs font-mono text-[#4C1D95] font-semibold">
                  AI Confidence: {gap.confidence}
                </span>
              </div>

              <h3 className="font-bold text-base text-[#0F172A]">{gap.title}</h3>

              <div className="p-3.5 rounded-xl bg-[#FFFBEB] border border-[#FDE68A] text-xs text-[#92400E] space-y-1">
                <span className="font-semibold text-[#B45309] flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5" /> Detected Literature Tension:
                </span>
                <p className="leading-relaxed text-[#78350F]">{gap.contradiction}</p>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-[#F1F5F9]">
                <span className="text-xs text-[#475569] font-mono">
                  Impact: <strong className="text-[#0F172A]">{gap.impact}</strong>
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
