"use client";

import React from "react";
import {
  Cpu,
  Atom,
  Users,
  HeartPulse,
  TrendingUp,
  Wrench,
  Sprout,
  BookMarked,
  Sparkles,
  Check,
  FileText,
  Sliders,
  ShieldCheck,
} from "lucide-react";
import { DisciplineId, DISCIPLINE_PRESETS, DisciplineInfo } from "@/types/discipline";

interface DisciplineSelectorProps {
  selectedDiscipline: DisciplineId;
  onSelectDiscipline: (discipline: DisciplineId) => void;
  onApplyTemplate?: (template: { title: string; description: string }) => void;
}

export function DisciplineSelector({
  selectedDiscipline,
  onSelectDiscipline,
  onApplyTemplate,
}: DisciplineSelectorProps) {
  const currentInfo: DisciplineInfo = DISCIPLINE_PRESETS[selectedDiscipline] || DISCIPLINE_PRESETS.GENERAL;

  const renderIcon = (id: DisciplineId, className: string = "w-4 h-4") => {
    switch (id) {
      case "COMPUTER_SCIENCE":
        return <Cpu className={`${className} text-blue-600`} />;
      case "NATURAL_SCIENCES":
        return <Atom className={`${className} text-purple-900`} />;
      case "SOCIAL_SCIENCES":
        return <Users className={`${className} text-emerald-600`} />;
      case "BIOMEDICAL":
        return <HeartPulse className={`${className} text-rose-600`} />;
      case "BUSINESS_ECONOMICS":
        return <TrendingUp className={`${className} text-amber-600`} />;
      case "ENGINEERING":
        return <Wrench className={`${className} text-orange-600`} />;
      case "ENVIRONMENTAL_AGRI":
        return <Sprout className={`${className} text-teal-600`} />;
      case "HUMANITIES_POLICY":
        return <BookMarked className={`${className} text-indigo-600`} />;
      case "GENERAL":
      default:
        return <Sparkles className={`${className} text-violet-900`} />;
    }
  };

  const disciplines = Object.values(DISCIPLINE_PRESETS);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <label className="block text-xs font-semibold text-[#1E1B4B] tracking-wide uppercase flex items-center gap-1.5">
          <Sliders className="w-3.5 h-3.5 text-[#4C1D95]" />
          Research Discipline Mode *
        </label>
        <span className="text-[11px] font-mono text-[#6B7280]">
          Tailors AI reasoning & validation metrics
        </span>
      </div>

      {/* Discipline Quick Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-3 gap-2.5">
        {disciplines.map((d) => {
          const isSelected = d.id === selectedDiscipline;
          return (
            <button
              key={d.id}
              type="button"
              onClick={() => onSelectDiscipline(d.id)}
              className={`p-3 rounded-xl text-left transition-all duration-150 border flex flex-col justify-between gap-2 cursor-pointer ${
                isSelected
                  ? "bg-[#FFFFFF] border-[#4C1D95] shadow-sm ring-2 ring-[#4C1D95]/20 border-l-[3.5px] border-l-[#4C1D95]"
                  : "bg-[#FFFFFF] border-[#EDE9FE] hover:border-[#DDD6FE] hover:bg-[#F5F3FF]"
              }`}
            >
              <div className="flex items-start justify-between w-full">
                <div className="p-1.5 rounded-lg bg-[#F8FAFC] border border-[#EDE9FE]">
                  {renderIcon(d.id, "w-4 h-4")}
                </div>
                {isSelected && (
                  <span className="p-0.5 rounded-full bg-[#4C1D95] text-white">
                    <Check className="w-3 h-3" />
                  </span>
                )}
              </div>
              <div>
                <p className={`text-xs font-bold leading-tight ${isSelected ? "text-[#1E1B4B]" : "text-[#1E1B4B]"}`}>
                  {d.name}
                </p>
                <p className="text-[10px] text-[#6B7280] line-clamp-2 mt-0.5 leading-snug">
                  {d.tagline}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Active Discipline Deep-Dive Card */}
      <div className="p-4 rounded-xl bg-[#FFFFFF] border border-[#EDE9FE] border-l-[3.5px] border-l-[#4C1D95] shadow-xs space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-[#EDE9FE]">
          <div className="flex items-center gap-2">
            {renderIcon(currentInfo.id, "w-5 h-5")}
            <div>
              <h4 className="text-xs font-bold text-[#1E1B4B] flex items-center gap-1.5">
                {currentInfo.name} Methodology Envelope
              </h4>
              <p className="text-[11px] text-[#6B7280]">
                {currentInfo.validation_framework}
              </p>
            </div>
          </div>

          {currentInfo.sample_template && onApplyTemplate && (
            <button
              type="button"
              onClick={() => onApplyTemplate(currentInfo.sample_template!)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F5F3FF] hover:bg-[#EDE9FE] text-[#4C1D95] text-[11px] font-semibold border border-[#DDD6FE] transition-colors cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5 text-[#4C1D95]" />
              Load {currentInfo.name.split(" ")[0]} Template
            </button>
          )}
        </div>

        {/* Experiment Types & Target Metrics Preview */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
          <div className="space-y-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#6B7280] flex items-center gap-1">
              <ShieldCheck className="w-3 h-3 text-[#10B981]" />
              Standard Experiment Protocols
            </span>
            <div className="flex flex-wrap gap-1.5">
              {currentInfo.experiment_types.map((type, idx) => (
                <span
                  key={idx}
                  className="px-2 py-0.5 rounded-md bg-[#F8FAFC] border border-[#EDE9FE] text-[10px] font-medium text-[#1E1B4B]"
                >
                  {type}
                </span>
              ))}
            </div>
          </div>

          <div className="space-y-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#6B7280]">
              Discipline Target Metrics
            </span>
            <div className="grid grid-cols-2 gap-1.5">
              {currentInfo.default_metrics.map((m, idx) => (
                <div
                  key={idx}
                  className="px-2 py-1 rounded-md bg-[#F8FAFC] border border-[#EDE9FE] text-[10px]"
                >
                  <p className="text-[#6B7280] truncate font-medium">{m.name}</p>
                  <p className="font-bold text-[#1E1B4B]">{m.target}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
