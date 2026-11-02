"use client";

import React, { useState, useMemo } from "react";
import {
  Calendar,
  Clock,
  CheckCircle2,
  AlertCircle,
  Layers,
  Sparkles,
  ChevronRight,
  ShieldCheck,
  Target,
  Zap,
  TestTube2,
  Info,
  ChevronLeft,
  SkipBack,
  SkipForward,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";

export interface GanttProtocolStep {
  phase: string;
  duration_weeks: number;
  description: string;
  deliverables?: string;
}

export interface GanttExperiment {
  id: string;
  title: string;
  estimated_duration_weeks: number;
  estimated_risk?: "LOW" | "MEDIUM" | "HIGH" | string;
  protocol_steps?: GanttProtocolStep[];
  evaluation_metrics?: Array<{
    name: string;
    target: string;
    baseline?: string;
    unit?: string;
    description?: string;
  }>;
}

interface ExperimentGanttChartProps {
  experiments: GanttExperiment[];
}

interface DefaultPhasePlan {
  phaseNumber: number;
  name: string;
  weekStart: number;
  weekEnd: number;
  dayStart: number;
  dayEnd: number;
  color: string;
  badgeBg: string;
  badgeText: string;
  borderColor: string;
  defaultTitle: string;
  defaultTasks: string[];
  deliverable: string;
}

const DEFAULT_4_WEEK_PHASES: DefaultPhasePlan[] = [
  {
    phaseNumber: 1,
    name: "Phase 1: Baseline Setup & Reagent Calibration",
    weekStart: 1,
    weekEnd: 1,
    dayStart: 1,
    dayEnd: 7,
    color: "#6E4928",
    badgeBg: "bg-[#F3EBD9]",
    badgeText: "text-[#381E0B]",
    borderColor: "border-[#D7CEBD]",
    defaultTitle: "Hardware Preparation & Zero-Point Baseline Benchmarks",
    defaultTasks: [
      "Reagent / buffer synthesis & chemical purity verification",
      "Environmental control calibration (temp, pH, voltage stability)",
      "Zero-point negative control baseline data recording",
    ],
    deliverable: "Standardized Baseline Calibration Log & Zero-Point Dataset",
  },
  {
    phaseNumber: 2,
    name: "Phase 2: High-Throughput Assay & Parameter Sweep",
    weekStart: 2,
    weekEnd: 2,
    dayStart: 8,
    dayEnd: 14,
    color: "#B45309",
    badgeBg: "bg-[#FFFBEB]",
    badgeText: "text-[#B45309]",
    borderColor: "border-[#FDE68A]",
    defaultTitle: "High-Throughput Parametric Execution & Primary Readout",
    defaultTasks: [
      "Multi-variable concentration / load gradient testing",
      "Real-time sensor telemetry acquisition & optical spectroscopy",
      "Dynamic response curve curve-fitting and anomaly filtering",
    ],
    deliverable: "Primary Assay Response Curves & Raw Signal Matrix",
  },
  {
    phaseNumber: 3,
    name: "Phase 3: Biological/Technical Triplicates & Controls",
    weekStart: 3,
    weekEnd: 3,
    dayStart: 15,
    dayEnd: 21,
    color: "#047857",
    badgeBg: "bg-[#ECFDF5]",
    badgeText: "text-[#047857]",
    borderColor: "border-[#A7F3D0]",
    defaultTitle: "Replicate Stability & Positive/Negative Stress Assays",
    defaultTasks: [
      "N=3 independent biological / technical replicates execution",
      "Adversarial stress testing against boundary edge cases",
      "Cross-batch reproducibility variance assessment (CV < 5%)",
    ],
    deliverable: "Triplicate Replicate Consistency Report (p < 0.01)",
  },
  {
    phaseNumber: 4,
    name: "Phase 4: Statistical Validation & Dossier Logging",
    weekStart: 4,
    weekEnd: 4,
    dayStart: 22,
    dayEnd: 28,
    color: "#047857",
    badgeBg: "bg-[#ECFDF5]",
    badgeText: "text-[#047857]",
    borderColor: "border-[#A7F3D0]",
    defaultTitle: "Statistical Hypothesis Falsification & Evidence Synthesis",
    defaultTasks: [
      "Bayesian posterior confidence calculation vs prior odds",
      "Target threshold validation against quantitative benchmarks",
      "Audit trail export to publication-grade research dossier",
    ],
    deliverable: "Verified Protocol Synthesis & Dossier Ready for Peer Review",
  },
];

export function ExperimentGanttChart({ experiments }: ExperimentGanttChartProps) {
  const [selectedExpId, setSelectedExpId] = useState<string>(
    experiments.length > 0 ? experiments[0].id : ""
  );
  const [activeDay, setActiveDay] = useState<number>(10); // Default to mid-week 2

  const activeExperiment = useMemo(() => {
    return (
      experiments.find((e) => e.id === selectedExpId) ||
      experiments[0] ||
      null
    );
  }, [experiments, selectedExpId]);

  // Determine which phase activeDay belongs to
  const activePhase = useMemo(() => {
    return (
      DEFAULT_4_WEEK_PHASES.find(
        (p) => activeDay >= p.dayStart && activeDay <= p.dayEnd
      ) || DEFAULT_4_WEEK_PHASES[0]
    );
  }, [activeDay]);

  if (!experiments || experiments.length === 0) return null;

  return (
    <div className="bg-white rounded-2xl border border-[#E5D6BD] shadow-sm overflow-hidden text-[#2B1607]">
      {/* Header */}
      <div className="p-5 bg-[#FDF9F0] border-b border-[#E5D6BD] flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="p-1.5 rounded-lg bg-[#F3EBD9] border border-[#D7CEBD] text-[#6E4928] shadow-2xs">
              <Calendar className="w-4 h-4 text-[#6E4928]" />
            </span>
            <h3 className="text-base font-bold text-[#2B1607]">
              4-Week Interactive Experiment Schedule & Milestone Timeline
            </h3>
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-[#F3EBD9] text-[#381E0B] border border-[#D7CEBD]">
              28-Day Plan
            </span>
          </div>
          <p className="text-xs text-[#8A6440]">
            Visualizes protocol phases, day-by-day milestone checkpoints, control replicates, and statistical validation gates.
          </p>
        </div>

        {/* Protocol Selector Pills */}
        {experiments.length > 1 && (
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 max-w-full">
            <span className="text-[11px] font-mono font-bold text-[#8A6440] shrink-0 mr-1">
              Protocol:
            </span>
            {experiments.map((exp, idx) => (
              <button
                key={exp.id}
                type="button"
                onClick={() => setSelectedExpId(exp.id)}
                className={`px-3 py-1 rounded-xl text-xs font-mono font-semibold transition-all whitespace-nowrap cursor-pointer ${
                  activeExperiment?.id === exp.id
                    ? "bg-[#381E0B] text-white shadow-xs font-bold"
                    : "bg-white text-[#6E4928] hover:bg-[#F3EBD9] border border-[#D7CEBD]"
                }`}
              >
                #{idx + 1} {exp.title.slice(0, 18)}...
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Main Gantt Timeline Area */}
      <div className="p-6 space-y-6">
        {/* Active Protocol Header Card */}
        {activeExperiment && (
          <div className="p-4 rounded-xl bg-[#FAF6ED] border border-[#E5D6BD] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <div className="space-y-1">
              <span className="text-[10px] font-mono uppercase tracking-wider text-[#6E4928] font-bold">
                Selected Assay Protocol
              </span>
              <h4 className="font-bold text-sm text-[#2B1607]">
                {activeExperiment.title}
              </h4>
            </div>
            <div className="flex items-center gap-2 font-mono shrink-0">
              <span className="px-2.5 py-1 rounded-lg bg-white border border-[#D7CEBD] text-[#381E0B] font-bold flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-[#6E4928]" />
                {activeExperiment.estimated_duration_weeks || 4} Weeks Total
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-[#ECFDF5] border border-[#A7F3D0] text-[#047857] font-bold flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-[#10B981]" />
                {activeExperiment.estimated_risk || "MED"} Risk
              </span>
            </div>
          </div>
        )}

        {/* 4-Week Structured Grid with Day Chips */}
        <div className="space-y-3">
          <div className="flex items-center justify-between text-xs font-mono">
            <span className="font-bold text-[#6E4928] flex items-center gap-1.5 uppercase tracking-wider">
              <Zap className="w-3.5 h-3.5 text-[#6E4928]" />
              4-Phase Schedule & Interactive Day Selector:
            </span>
            <span className="text-[#2B1607] font-semibold bg-[#F3EBD9] px-2.5 py-0.5 rounded-md border border-[#D7CEBD]">
              Viewing <strong>Day {activeDay} of 28</strong> (Week {Math.ceil(activeDay / 7)})
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {DEFAULT_4_WEEK_PHASES.map((phase) => {
              const isCurrentSelectedPhase = activePhase.phaseNumber === phase.phaseNumber;
              const daysInPhase = Array.from(
                { length: phase.dayEnd - phase.dayStart + 1 },
                (_, i) => phase.dayStart + i
              );

              return (
                <div
                  key={phase.phaseNumber}
                  className={`p-4 rounded-xl border transition-all flex flex-col justify-between space-y-3 ${
                    isCurrentSelectedPhase
                      ? "bg-[#FDF9F0] border-2 border-[#6E4928] shadow-sm ring-2 ring-[#6E4928]/20"
                      : "bg-white border-[#E5D6BD] hover:border-[#CCA882] shadow-2xs"
                  }`}
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className={`text-[10px] font-mono px-2 py-0.5 rounded-md font-bold border ${phase.badgeBg} ${phase.badgeText} ${phase.borderColor}`}>
                        PHASE {phase.phaseNumber} • WEEK {phase.weekStart}
                      </span>
                      <span className="text-[10px] font-mono text-[#8A6440] font-semibold">
                        Days {phase.dayStart}–{phase.dayEnd}
                      </span>
                    </div>

                    <h5 className="text-xs font-bold text-[#2B1607] line-clamp-2 leading-tight">
                      {phase.defaultTitle}
                    </h5>
                  </div>

                  {/* 7-Day Interactive Grid Chips */}
                  <div className="pt-2 border-t border-[#E5D6BD]">
                    <div className="grid grid-cols-7 gap-1">
                      {daysInPhase.map((day) => {
                        const isDaySelected = day === activeDay;
                        const isMilestoneGate = day === phase.dayEnd;

                        return (
                          <button
                            key={day}
                            type="button"
                            onClick={() => setActiveDay(day)}
                            className={`h-7 rounded-md text-[11px] font-mono font-bold transition-all flex items-center justify-center cursor-pointer select-none ${
                              isDaySelected
                                ? "bg-[#381E0B] text-white shadow-xs scale-105 ring-2 ring-[#6E4928]/40"
                                : isMilestoneGate
                                ? "bg-[#ECFDF5] text-[#047857] border border-[#A7F3D0] hover:bg-[#D1FAE5]"
                                : "bg-[#FAF6ED] text-[#6E4928] border border-[#E5D6BD] hover:bg-[#F3EBD9] hover:text-[#2B1607]"
                            }`}
                            title={`Day ${day} (${isMilestoneGate ? 'Milestone Gate' : 'Daily Task'})`}
                          >
                            {day}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-[10px] font-mono text-[#8A6440] pt-1">
                    <span className="truncate max-w-[140px]" title={phase.deliverable}>
                      {phase.deliverable}
                    </span>
                    <ChevronRight className="w-3.5 h-3.5 text-[#6E4928] shrink-0" />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Timeline Slider Navigation Toolbar */}
        <div className="p-3.5 bg-[#FAF6ED] rounded-xl border border-[#E5D6BD] flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveDay(1)}
              className="p-1.5 rounded-lg bg-white hover:bg-[#F3EBD9] text-[#6E4928] hover:text-[#2B1607] border border-[#D7CEBD] shadow-2xs transition-colors cursor-pointer"
              title="Jump to Day 1"
            >
              <SkipBack className="w-4 h-4" />
            </button>
            <button
              type="button"
              disabled={activeDay <= 1}
              onClick={() => setActiveDay((prev) => Math.max(1, prev - 1))}
              className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-[#F3EBD9] text-[#6E4928] hover:text-[#2B1607] border border-[#D7CEBD] disabled:opacity-30 shadow-2xs transition-colors cursor-pointer flex items-center gap-1 text-xs font-mono font-bold"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Prev Day</span>
            </button>
          </div>

          <div className="flex-1 max-w-md w-full px-2">
            <input
              type="range"
              min={1}
              max={28}
              value={activeDay}
              onChange={(e) => setActiveDay(Number(e.target.value))}
              className="w-full accent-[#6E4928] cursor-pointer h-2 bg-[#E5D6BD] rounded-lg"
            />
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={activeDay >= 28}
              onClick={() => setActiveDay((prev) => Math.min(28, prev + 1))}
              className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-[#F3EBD9] text-[#6E4928] hover:text-[#2B1607] border border-[#D7CEBD] disabled:opacity-30 shadow-2xs transition-colors cursor-pointer flex items-center gap-1 text-xs font-mono font-bold"
            >
              <span>Next Day</span>
              <ChevronRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setActiveDay(28)}
              className="p-1.5 rounded-lg bg-white hover:bg-[#F3EBD9] text-[#6E4928] hover:text-[#2B1607] border border-[#D7CEBD] shadow-2xs transition-colors cursor-pointer"
              title="Jump to Day 28"
            >
              <SkipForward className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Day Detail & Deliverable Breakdown Card */}
        <div className="p-5 rounded-2xl bg-[#FDF9F0] border border-[#E5D6BD] space-y-4 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#E5D6BD] pb-3">
            <div className="flex items-center gap-2.5">
              <span
                className="w-3.5 h-3.5 rounded-full shrink-0 shadow-2xs"
                style={{ backgroundColor: activePhase.color }}
              />
              <h4 className="text-sm font-bold text-[#2B1607]">
                Day {activeDay} Execution Detail: {activePhase.name}
              </h4>
            </div>
            <span className="font-mono text-xs font-bold px-2.5 py-0.5 rounded-full bg-white border border-[#D7CEBD] text-[#6E4928]">
              Days {activePhase.dayStart}–{activePhase.dayEnd} Milestone Window
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            {/* Scheduled Tasks for this Phase */}
            <div className="p-4 rounded-xl bg-white border border-[#D7CEBD] space-y-2 shadow-2xs">
              <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#6E4928] flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-[#6E4928]" />
                Active Experimental Protocol Tasks:
              </span>
              <ul className="space-y-1.5 text-xs text-[#2B1607]">
                {activePhase.defaultTasks.map((task, tIdx) => (
                  <li key={tIdx} className="flex items-start gap-2">
                    <span className="text-[#10B981] font-bold mt-0.5">•</span>
                    <span>{task}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Phase Deliverable & Benchmark Gate */}
            <div className="p-4 rounded-xl bg-white border border-[#D7CEBD] space-y-2 flex flex-col justify-between shadow-2xs">
              <div className="space-y-1.5">
                <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#047857] flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#10B981]" />
                  Milestone Deliverable Gate:
                </span>
                <p className="text-xs font-semibold text-[#2B1607] leading-relaxed">
                  {activePhase.deliverable}
                </p>
              </div>

              {activeExperiment?.evaluation_metrics && activeExperiment.evaluation_metrics.length > 0 && (
                <div className="pt-2 border-t border-[#E5D6BD] text-[11px] font-mono text-[#8A6440] flex items-center justify-between">
                  <span>Target Benchmark:</span>
                  <strong className="text-[#047857]">
                    {activeExperiment.evaluation_metrics[0].target} (
                    {activeExperiment.evaluation_metrics[0].name})
                  </strong>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
