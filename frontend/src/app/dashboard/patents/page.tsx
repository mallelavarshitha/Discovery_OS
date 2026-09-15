"use client";

import React from "react";
import { FileText, Shield, Search, ExternalLink, Sparkles, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Input } from "@/components/ui/Input";

export default function PatentsPage() {
  const patents = [
    {
      num: "WO2024/098765A1",
      title: "Macrocyclic small molecule binders for oncogenic RAS targets",
      assignee: "OncoNova Therapeutics",
      filingDate: "2024-03-12",
      freedomToOperate: "High (Whitespace detected in aliphatic linker region)",
      fToScore: "88/100",
    },
    {
      num: "US11,987,654B2",
      title: "Encapsulation method for halide perovskite photovoltaic modules",
      assignee: "SolarTech Quantum Corp",
      filingDate: "2023-11-20",
      freedomToOperate: "Moderate (Narrow independent claim scope)",
      fToScore: "62/100",
    },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-2 border-b border-slate-800/80">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Patent Whitespace & IP Intelligence</h1>
          <p className="text-xs sm:text-sm text-slate-400">
            Automated claim analysis, freedom-to-operate scans, and IP defensibility mapping.
          </p>
        </div>
        <Button variant="glow" size="sm" leftIcon={<Sparkles className="w-4 h-4" />}>
          Analyze Claim Whitespace
        </Button>
      </div>

      <div className="space-y-4">
        {patents.map((pat, idx) => (
          <Card key={idx} accentBorder="blue" hoverEffect className="p-6">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Badge variant="primary" size="sm">
                    {pat.num}
                  </Badge>
                  <span className="text-xs text-slate-400 font-mono">Filing: {pat.filingDate}</span>
                </div>
                <div className="flex items-center gap-1.5 text-xs text-emerald-400 font-mono">
                  <Shield className="w-3.5 h-3.5" />
                  <span>FTO Score: {pat.fToScore}</span>
                </div>
              </div>

              <div>
                <h3 className="font-bold text-base text-white">{pat.title}</h3>
                <p className="text-xs text-slate-400 mt-0.5">Assignee: {pat.assignee}</p>
              </div>

              <div className="p-3 rounded-lg bg-navy-900 border border-slate-800 text-xs text-slate-300">
                <span className="text-slate-400 font-medium">Freedom to Operate Analysis: </span>
                <span className="text-electric-300 font-medium">{pat.freedomToOperate}</span>
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
