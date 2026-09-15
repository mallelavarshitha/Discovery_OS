"use client";

import React from "react";
import { TestTube2, Play, Plus, Clock, CheckCircle2, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";

export default function ExperimentsPage() {
  const experiments = [
    {
      id: "EXP-881",
      name: "Surface Plasmon Resonance (SPR) Binding Kinetics Screen",
      hypothesis: "HYP-001 (KRAS G12D Allosteric Binding)",
      stage: "Assay Execution",
      status: "Running (Worker #2)",
      progress: 74,
    },
    {
      id: "EXP-882",
      name: "DFT Molecular Dynamics Solvent Barrier Free Energy Scan",
      hypothesis: "HYP-002 (Perovskite Moisture Passivation)",
      stage: "Simulation In Silico",
      status: "Queued in Celery",
      progress: 15,
    },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-2 border-b border-slate-800/80">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Experiment & Pipeline Execution</h1>
          <p className="text-xs sm:text-sm text-slate-400">
            Orchestrate in silico simulations, robotic lab protocols, and automated data collection.
          </p>
        </div>
        <Button variant="glow" size="sm" leftIcon={<Plus className="w-4 h-4" />}>
          New Experiment
        </Button>
      </div>

      <div className="space-y-4">
        {experiments.map((exp) => (
          <Card key={exp.id} accentBorder="blue" hoverEffect className="p-6">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono font-bold text-electric-400 bg-navy-900 border border-slate-800 px-2 py-0.5 rounded">
                    {exp.id}
                  </span>
                  <Badge variant="primary" size="sm">
                    {exp.hypothesis}
                  </Badge>
                </div>
                <Badge variant={exp.progress > 50 ? "primary" : "warning"} size="sm" dot>
                  {exp.status}
                </Badge>
              </div>

              <div>
                <h3 className="font-bold text-base text-white">{exp.name}</h3>
                <p className="text-xs text-slate-400 mt-0.5">Stage: {exp.stage}</p>
              </div>

              <div className="space-y-1.5 pt-1">
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className="text-slate-400">Execution Progress</span>
                  <span className="text-electric-300 font-semibold">{exp.progress}%</span>
                </div>
                <div className="w-full bg-navy-950 rounded-full h-2 overflow-hidden">
                  <div
                    className="bg-gradient-to-r from-electric-600 to-electric-400 h-2 rounded-full transition-all duration-500"
                    style={{ width: `${exp.progress}%` }}
                  />
                </div>
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
