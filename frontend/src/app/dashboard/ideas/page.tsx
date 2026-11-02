"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Lightbulb, ArrowRight, AlertCircle, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Input } from "@/components/ui/Input";
import { fetchApi } from "@/lib/api";
import { DisciplineId } from "@/types/discipline";
import { DisciplineSelector } from "@/components/ideas/DisciplineSelector";

export default function NewIdeaPage() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [discipline, setDiscipline] = useState<DisciplineId>("COMPUTER_SCIENCE");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleApplyTemplate = (tmpl: { title: string; description: string }) => {
    setTitle(tmpl.title);
    setDescription(tmpl.description);
    setError("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError("Please provide a title for your idea.");
      return;
    }

    setError("");
    setLoading(true);

    try {
      const project = await fetchApi<{ id: string; title: string }>("/api/projects/", {
        method: "POST",
        body: JSON.stringify({
          title: title.trim(),
          description: description.trim(),
          discipline: discipline,
        }),
      });

      // Redirect directly to the project detail page
      router.push(`/dashboard/projects/${project.id}`);
    } catch (err: any) {
      const errorMsg =
        err?.title?.[0] ||
        err?.description?.[0] ||
        err?.detail ||
        err?.error ||
        "Failed to create project. Please try again.";
      setError(errorMsg);
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto animate-fade-in text-[#1E1B4B]">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-3 border-b border-[#EDE9FE]">
        <div>
          <div className="flex items-center gap-2.5 mb-1">
            <h1 className="text-2xl font-extrabold text-[#1E1B4B] tracking-tight">Formulate New Research Idea</h1>
            <Badge variant="primary" size="sm" dot>Stage 1: Idea Generation</Badge>
          </div>
          <p className="text-xs sm:text-sm text-[#6B7280]">
            Submit your research concept across any academic, technical, or business discipline to initiate the 7-stage DiscoveryOS autonomous workflow.
          </p>
        </div>
      </div>

      {/* Idea Form Card */}
      <Card accentBorder="blue" className="bg-[#FFFFFF] border-[#EDE9FE] shadow-sm">
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2 text-[#1E1B4B]">
            <Lightbulb className="w-5 h-5 text-[#4C1D95]" />
            <span>Idea Specification & Core Hypothesis</span>
          </CardTitle>
          <CardDescription className="text-[#6B7280]">
            Select your research discipline mode and summarize the underlying problem, mechanism, or intervention.
          </CardDescription>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            {error && (
              <div className="p-3 rounded-lg bg-[#FFF1F2] border border-[#FECDD3] text-xs text-[#E11D48] flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5 text-[#E11D48]" />
                <span>{error}</span>
              </div>
            )}

            {/* Discipline Mode Selector */}
            <DisciplineSelector
              selectedDiscipline={discipline}
              onSelectDiscipline={setDiscipline}
              onApplyTemplate={handleApplyTemplate}
            />

            <Input
              label="Initiative Title *"
              placeholder="e.g. Contrastive Decoding to Prevent Hallucinations in Technical Reasoning"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="block text-xs font-semibold text-[#1E1B4B] tracking-wide uppercase">
                  Problem & Solution Description *
                </label>
                <span className="text-[11px] font-mono text-[#6B7280]">
                  {description.length} chars
                </span>
              </div>
              <textarea
                rows={5}
                placeholder="Describe the research hypothesis, target domain, underlying mechanism, and intended experimental or observational outcomes..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full rounded-lg bg-[#FFFFFF] border border-[#EDE9FE] px-3.5 py-2.5 text-sm text-[#1E1B4B] placeholder:text-[#6B7280]/60 focus:outline-none focus:border-[#4C1D95] focus:ring-2 focus:ring-[#4C1D95]/20 font-sans leading-relaxed"
                required
              />
            </div>

            <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-[#EDE9FE]">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#4C1D95]" />
                <p className="text-xs text-[#6B7280]">
                  Sets workflow stage to <strong className="text-[#4C1D95] font-mono">IDEA_GENERATION</strong>
                </p>
              </div>

              <Button
                type="submit"
                variant="primary"
                size="md"
                isLoading={loading}
                rightIcon={<ArrowRight className="w-4 h-4" />}
              >
                Create Project & Launch Pipeline
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
