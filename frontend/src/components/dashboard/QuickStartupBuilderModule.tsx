"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Rocket,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  AlertTriangle,
  RefreshCw,
  Building2,
  Sparkles,
} from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { fetchApi } from "@/lib/api";
import { StartupPlanData } from "@/types/startup";
import { StartupPlanCanvas } from "@/components/startup/StartupPlanCanvas";

export function QuickStartupBuilderModule() {
  const [ideaTitle, setIdeaTitle] = useState("");
  const [ideaDescription, setIdeaDescription] = useState("");
  const [targetIndustry, setTargetIndustry] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<StartupPlanData | null>(null);
  const [isExpanded, setIsExpanded] = useState(true);

  const handleGenerateStartup = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!ideaTitle.trim()) {
      setError("Please provide an invention title or research concept.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const data = await fetchApi<StartupPlanData>("/api/projects/startup-plans/generate/", {
        method: "POST",
        requiresAuth: false,
        body: JSON.stringify({
          idea_title: ideaTitle.trim(),
          idea_description: ideaDescription.trim(),
          target_industry: targetIndustry.trim() || undefined,
          save_plan: true,
        }),
      });
      setResult(data);
    } catch (err: any) {
      console.error("Startup plan generation failed", err);
      setError(err?.detail || err?.error || "Failed to synthesize startup plan. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card
      accentBorder="purple"
      className="p-5 sm:p-6 bg-white border border-[#DDD6FE] shadow-sm relative overflow-hidden transition-all"
    >
      {/* Decorative Gradient Background Glow */}
      <div className="absolute top-0 right-0 w-80 h-80 bg-linear-to-br from-[#EDE9FE]/40 via-[#F5F3FF]/20 to-transparent rounded-full blur-2xl pointer-events-none -mr-20 -mt-20" />

      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-4 border-b border-[#EDE9FE] relative z-10">
        <div className="flex items-start gap-3">
          <div className="p-2.5 rounded-xl bg-linear-to-br from-[#4C1D95] to-[#7C3AED] text-white shadow-xs shrink-0">
            <Rocket className="w-5 h-5 text-amber-300" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-bold text-[#0F172A] tracking-tight">
                DeepTech Startup &amp; Commercialization Studio
              </h2>
              <Badge variant="primary" size="sm">
                Venture Builder
              </Badge>
            </div>
            <p className="text-xs text-[#475569] mt-0.5">
              Turn your scientific invention into an investor-ready startup roadmap, business model, and TRL milestones.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-end sm:self-center">
          <button
            type="button"
            onClick={() => setIsExpanded(!isExpanded)}
            className="text-xs font-semibold text-[#4C1D95] hover:text-[#6D28D9] flex items-center gap-1 px-2.5 py-1.5 rounded-lg hover:bg-[#F5F3FF] transition-colors cursor-pointer"
          >
            {isExpanded ? (
              <>
                <ChevronUp className="w-3.5 h-3.5" /> Collapse
              </>
            ) : (
              <>
                <ChevronDown className="w-3.5 h-3.5" /> Open Studio
              </>
            )}
          </button>
          <Link href="/dashboard/startup">
            <Button variant="secondary" size="sm" rightIcon={<ArrowRight className="w-3.5 h-3.5" />}>
              Full Studio
            </Button>
          </Link>
        </div>
      </div>

      {isExpanded && (
        <div className="mt-4 space-y-4 relative z-10 animate-fade-in">
          {/* Form */}
          <form onSubmit={handleGenerateStartup} className="space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="md:col-span-1">
                <label className="block text-xs font-bold text-[#1E293B] mb-1">
                  Invention / Solution Title <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={ideaTitle}
                  onChange={(e) => setIdeaTitle(e.target.value)}
                  placeholder="e.g. Asynchronous P2P Spoilage Allocation"
                  className="w-full text-xs sm:text-sm px-3.5 py-2.5 rounded-lg border border-[#CBD5E1] bg-white text-[#0F172A] placeholder-[#94A3B8] focus:outline-hidden focus:ring-2 focus:ring-[#7C3AED] focus:border-transparent transition-all"
                />
              </div>

              <div className="md:col-span-1">
                <label className="block text-xs font-bold text-[#1E293B] mb-1">
                  Proposed Solution &amp; Mechanism (Optional)
                </label>
                <input
                  type="text"
                  value={ideaDescription}
                  onChange={(e) => setIdeaDescription(e.target.value)}
                  placeholder="e.g. Edge gossip consensus and few-shot meta-learning"
                  className="w-full text-xs sm:text-sm px-3.5 py-2.5 rounded-lg border border-[#CBD5E1] bg-white text-[#0F172A] placeholder-[#94A3B8] focus:outline-hidden focus:ring-2 focus:ring-[#7C3AED] focus:border-transparent transition-all"
                />
              </div>

              <div className="md:col-span-1">
                <label className="block text-xs font-bold text-[#1E293B] mb-1">
                  Target Industry Domain (Optional)
                </label>
                <input
                  type="text"
                  value={targetIndustry}
                  onChange={(e) => setTargetIndustry(e.target.value)}
                  placeholder="e.g. AgriTech & Cold Logistics"
                  className="w-full text-xs sm:text-sm px-3.5 py-2.5 rounded-lg border border-[#CBD5E1] bg-white text-[#0F172A] placeholder-[#94A3B8] focus:outline-hidden focus:ring-2 focus:ring-[#7C3AED] focus:border-transparent transition-all"
                />
              </div>
            </div>

            {error && (
              <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div className="flex items-center justify-between pt-1">
              <span className="text-xs text-[#64748B] flex items-center gap-1">
                <Building2 className="w-3.5 h-3.5 text-[#4C1D95]" />
                Synthesizes TAM/SAM/SOM, ICP, unit economics, TRL &amp; 18-month seed milestones
              </span>
              <Button
                type="submit"
                variant="primary"
                size="sm"
                disabled={loading || !ideaTitle.trim()}
                leftIcon={
                  loading ? (
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Rocket className="w-3.5 h-3.5 text-amber-300" />
                  )
                }
              >
                {loading ? "Synthesizing Venture Roadmap..." : "Generate Startup Plan"}
              </Button>
            </div>
          </form>

          {/* Render Result Canvas */}
          {result && (
            <div className="pt-2 border-t border-[#EDE9FE]">
              <StartupPlanCanvas plan={result} />
            </div>
          )}
        </div>
      )}
    </Card>
  );
}
