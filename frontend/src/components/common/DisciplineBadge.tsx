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
} from "lucide-react";
import { DisciplineId, DISCIPLINE_PRESETS } from "@/types/discipline";

interface DisciplineBadgeProps {
  discipline?: string | DisciplineId;
  size?: "sm" | "md" | "lg";
  showIcon?: boolean;
  className?: string;
}

export function DisciplineBadge({
  discipline = "GENERAL",
  size = "md",
  showIcon = true,
  className = "",
}: DisciplineBadgeProps) {
  const normalizedKey = (discipline as DisciplineId) in DISCIPLINE_PRESETS
    ? (discipline as DisciplineId)
    : "GENERAL";
  const info = DISCIPLINE_PRESETS[normalizedKey];

  const renderIcon = () => {
    const iconClass = size === "sm" ? "w-3 h-3" : size === "lg" ? "w-4 h-4" : "w-3.5 h-3.5";
    switch (normalizedKey) {
      case "COMPUTER_SCIENCE":
        return <Cpu className={`${iconClass} text-blue-600`} />;
      case "NATURAL_SCIENCES":
        return <Atom className={`${iconClass} text-purple-900`} />;
      case "SOCIAL_SCIENCES":
        return <Users className={`${iconClass} text-emerald-600`} />;
      case "BIOMEDICAL":
        return <HeartPulse className={`${iconClass} text-rose-600`} />;
      case "BUSINESS_ECONOMICS":
        return <TrendingUp className={`${iconClass} text-amber-600`} />;
      case "ENGINEERING":
        return <Wrench className={`${iconClass} text-orange-600`} />;
      case "ENVIRONMENTAL_AGRI":
        return <Sprout className={`${iconClass} text-teal-600`} />;
      case "HUMANITIES_POLICY":
        return <BookMarked className={`${iconClass} text-indigo-600`} />;
      case "GENERAL":
      default:
        return <Sparkles className={`${iconClass} text-violet-900`} />;
    }
  };

  const colorStyles: Record<string, string> = {
    blue: "bg-blue-50 text-blue-800 border-blue-200",
    purple: "bg-purple-50 text-purple-800 border-purple-200",
    emerald: "bg-emerald-50 text-emerald-800 border-emerald-200",
    rose: "bg-rose-50 text-rose-800 border-rose-200",
    amber: "bg-amber-50 text-amber-850 border-amber-200",
    orange: "bg-orange-50 text-orange-800 border-orange-200",
    teal: "bg-teal-50 text-teal-800 border-teal-200",
    indigo: "bg-indigo-50 text-indigo-800 border-indigo-200",
    violet: "bg-violet-50 text-violet-800 border-violet-200",
  };

  const currentStyle = colorStyles[info.badge_color] || colorStyles.violet;

  const sizeStyles = {
    sm: "text-[10px] px-2 py-0.5 gap-1",
    md: "text-xs px-2.5 py-1 gap-1.5",
    lg: "text-sm px-3.5 py-1.5 gap-2 font-semibold",
  };

  return (
    <span
      className={`inline-flex items-center rounded-full font-medium border shadow-2xs ${currentStyle} ${sizeStyles[size]} ${className}`}
      title={`${info.name} • ${info.validation_framework}`}
    >
      {showIcon && renderIcon()}
      <span>{info.name}</span>
    </span>
  );
}
