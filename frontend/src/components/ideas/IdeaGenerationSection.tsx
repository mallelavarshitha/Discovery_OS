"use client";

import React, { useMemo } from "react";
import {
  Lightbulb,
  Sparkles,
  BookOpen,
  ArrowRight,
  Compass,
  Cpu,
  Database,
  CheckCircle2,
  User,
  Calendar,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";

interface IdeaGenerationSectionProps {
  projectId: string;
  projectTitle: string;
  projectDescription: string;
  projectStage: string;
  ownerUsername: string;
  createdAt: string;
  onProceedToKnowledge: () => void;
}

export function IdeaGenerationSection({
  projectId,
  projectTitle,
  projectDescription,
  projectStage,
  ownerUsername,
  createdAt,
  onProceedToKnowledge,
}: IdeaGenerationSectionProps) {
  // Extract intelligent search vectors / keywords dynamically from actual title and description
  const extractedKeywords = useMemo(() => {
    const combined = `${projectTitle} ${projectDescription}`.toLowerCase();
    const list: string[] = [projectTitle];

    // Clean tokens and filter stopwords
    const stopwords = new Set([
      "the", "and", "for", "with", "this", "that", "from", "using", "into",
      "our", "aim", "system", "project", "approach", "solution", "such",
      "also", "their", "which", "will", "have", "more", "than", "over",
      "between", "under", "about", "within", "based", "novel"
    ]);

    const words = combined
      .replace(/[^a-z0-9\s-]/g, " ")
      .split(/\s+/)
      .filter((w) => w.length > 2 && !stopwords.has(w));

    if (words.length >= 6) {
      list.push(`${words[0]} ${words[1]} ${words[2]}`);
      list.push(`${words[2]} ${words[3]} ${words[4]}`);
      list.push(`${words[0]} ${words[1]} mechanism`);
      list.push(`${words[3]} ${words[4]} experimental validation`);
    } else if (words.length >= 3) {
      list.push(`${words.slice(0, 3).join(" ")}`);
      list.push(`${words.slice(0, 2).join(" ")} methodology`);
    }

    return Array.from(new Set(list.filter(Boolean))).slice(0, 4);
  }, [projectTitle, projectDescription]);

  // Parse Problem vs Solution parts if present
  const { problemText, solutionText } = useMemo(() => {
    const desc = projectDescription || "";
    const lower = desc.toLowerCase();

    if (lower.includes("problem:") && lower.includes("solution:")) {
      const pMatch = desc.match(/problem:\s*(.*?)(?=solution:|$)/i);
      const sMatch = desc.match(/solution:\s*(.*?)$/i);
      return {
        problemText: pMatch ? pMatch[1].trim() : desc,
        solutionText: sMatch ? sMatch[1].trim() : "",
      };
    }

    // Split into 2 halves if standard description
    const sentences = desc.split(/(?<=[.?!])\s+/);
    if (sentences.length >= 2) {
      return {
        problemText: sentences[0],
        solutionText: sentences.slice(1).join(" "),
      };
    }

    return {
      problemText: desc,
      solutionText: "Formulate automated cross-database literature & patent discovery vectors.",
    };
  }, [projectDescription]);

  return (
    <div className="space-y-6 animate-fade-in text-[#3E2C1C]">
      {/* Top Banner / Core Idea Overview */}
      <Card accentBorder="blue" className="p-6 sm:p-8 bg-[#F0EAE0] border-[#E5DDD0] shadow-md">
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Badge variant="primary" size="sm" className="font-mono">
                Stage 1 / 7: Idea Specification
              </Badge>
              <span className="text-[11px] font-mono text-[#6B8E4E] flex items-center gap-1 font-semibold">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Research Scope Formulated
              </span>
            </div>

            <h2 className="text-xl sm:text-2xl font-bold text-[#3E2C1C] tracking-tight flex items-center gap-2.5">
              <Lightbulb className="w-6 h-6 text-[#7C3F00] flex-shrink-0" />
              <span>{projectTitle}</span>
            </h2>

            <p className="text-xs sm:text-sm text-[#705742] max-w-3xl leading-relaxed">
              Foundational problem decomposition and automated keyword extraction vectors prepared for downstream multi-database literature harvesting and AI gap synthesis.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full lg:w-auto">
            <Button
              variant="primary"
              size="lg"
              onClick={onProceedToKnowledge}
              leftIcon={<BookOpen className="w-5 h-5 text-white" />}
              rightIcon={<ArrowRight className="w-5 h-5" />}
            >
              Harvest Literature & Patents (Stage 2)
            </Button>
          </div>
        </div>
      </Card>

      {/* 2-Column Grid: Problem Decomposition & Solution Architecture */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Core Bottleneck / Problem Card */}
        <Card accentBorder="blue" className="p-6 bg-[#F0EAE0] border-[#E5DDD0] shadow-md space-y-3">
          <div className="flex items-center gap-2 text-[#B3541E] font-semibold text-xs uppercase tracking-wider">
            <div className="p-1.5 rounded-lg bg-[#FDF0E9] border border-[#F3CDBC]">
              <Compass className="w-4 h-4 text-[#B3541E]" />
            </div>
            <span>Identified Research Bottleneck</span>
          </div>

          <h3 className="text-base font-bold text-[#3E2C1C]">
            Core Scientific Challenge
          </h3>

          <p className="text-xs sm:text-sm text-[#3E2C1C] leading-relaxed bg-[#FAF7F2] p-4 rounded-xl border border-[#E5DDD0]">
            {problemText || "Scope definition underway. Awaiting empirical baseline parameter configuration."}
          </p>

          <div className="pt-1 flex items-center gap-2 text-[11px] font-mono text-[#705742]">
            <span className="w-2 h-2 rounded-full bg-[#B3541E]" />
            <span>Target: Uncovering unexplored whitespaces in Stage 3</span>
          </div>
        </Card>

        {/* Proposed Solution / Technical Mechanism */}
        <Card accentBorder="blue" className="p-6 bg-[#F0EAE0] border-[#E5DDD0] shadow-md space-y-3">
          <div className="flex items-center gap-2 text-[#6B8E4E] font-semibold text-xs uppercase tracking-wider">
            <div className="p-1.5 rounded-lg bg-[#EAF2E4] border border-[#C5DCB8]">
              <Cpu className="w-4 h-4 text-[#6B8E4E]" />
            </div>
            <span>Proposed Technical Mechanism</span>
          </div>

          <h3 className="text-base font-bold text-[#3E2C1C]">
            Hypothesis & Architectural Vector
          </h3>

          <p className="text-xs sm:text-sm text-[#3E2C1C] leading-relaxed bg-[#FAF7F2] p-4 rounded-xl border border-[#E5DDD0]">
            {solutionText || "Multi-modal modeling fusing experimental in-situ parameters with algorithmic benchmarks."}
          </p>

          <div className="pt-1 flex items-center gap-2 text-[11px] font-mono text-[#705742]">
            <span className="w-2 h-2 rounded-full bg-[#6B8E4E]" />
            <span>Target: Falsifiable assay formulation in Stage 4</span>
          </div>
        </Card>
      </div>

      {/* Automated Extraction Keywords & Vector Queries Card */}
      <Card accentBorder="blue" className="p-6 bg-[#F0EAE0] border-[#E5DDD0] shadow-md space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-[#E5DDD0]">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-[#FAF7F2] border border-[#E5DDD0] text-[#7C3F00]">
              <Sparkles className="w-4 h-4 text-[#7C3F00]" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[#3E2C1C] flex items-center gap-2">
                Automated Extraction Vectors & Query Keys
                <Badge variant="primary" size="sm" className="font-mono text-[10px]">
                  {extractedKeywords.length} Search Vectors
                </Badge>
              </h3>
              <p className="text-[11px] text-[#705742]">
                Generated from idea parameters to harvest papers and patent prior art in Stage 2.
              </p>
            </div>
          </div>

          <span className="text-[11px] font-mono text-[#705742]">
            OpenAlex • Semantic Scholar • USPTO
          </span>
        </div>

        {/* Vector Pills */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
          {extractedKeywords.map((kw, idx) => (
            <div
              key={idx}
              className="p-3.5 rounded-xl bg-[#FAF7F2] border border-[#E5DDD0] hover:border-[#7C3F00] flex items-center gap-3 transition-colors shadow-sm"
            >
              <div className="w-7 h-7 rounded-lg bg-[#F0EAE0] border border-[#E5DDD0] flex items-center justify-center text-xs font-mono font-bold text-[#7C3F00]">
                0{idx + 1}
              </div>
              <div className="min-w-0">
                <span className="text-xs font-mono font-medium text-[#3E2C1C] block truncate">
                  "{kw}"
                </span>
                <span className="text-[10px] text-[#705742] font-mono">
                  Target: Multi-modal Literature & Patent Graph
                </span>
              </div>
            </div>
          ))}
        </div>
      </Card>

      {/* Metadata & Workspace Provenance */}
      <div className="p-4 rounded-xl bg-[#FAF7F2] border border-[#E5DDD0] flex flex-wrap items-center justify-between gap-3 text-xs font-mono text-[#705742]">
        <div className="flex items-center gap-4 flex-wrap">
          <span className="flex items-center gap-1.5">
            <Database className="w-3.5 h-3.5 text-[#7C3F00]" />
            <span>Workspace: <strong className="text-[#3E2C1C]">proj_{projectId.replace(/-/g, "_").slice(0, 16)}</strong></span>
          </span>
          <span>•</span>
          <span className="flex items-center gap-1.5">
            <User className="w-3.5 h-3.5 text-[#705742]" />
            <span>Owner: <strong className="text-[#3E2C1C]">{ownerUsername}</strong></span>
          </span>
          <span>•</span>
          <span className="flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5 text-[#705742]" />
            <span>Created: {new Date(createdAt).toLocaleDateString()}</span>
          </span>
        </div>

        <div className="text-[11px] text-[#7C3F00] font-semibold">
          Stage 1 Complete • Ready for Multi-source Harvesting
        </div>
      </div>
    </div>
  );
}
