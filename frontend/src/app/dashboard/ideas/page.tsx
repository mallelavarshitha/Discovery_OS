"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Lightbulb, Sparkles, Send, ArrowRight, AlertCircle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Input } from "@/components/ui/Input";
import { fetchApi } from "@/lib/api";

const EXAMPLE_IDEA = {
  title: "AI-powered soil moisture prediction for smallholder farms",
  description:
    "A low-cost edge AI system combining multi-spectral satellite imagery (Sentinel-2), local hyper-localized weather forecasts, and affordable capacitance soil sensors to deliver predictive, water-conserving irrigation recommendations for smallholder farming communities in drought-prone regions.",
};

export default function NewIdeaPage() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleApplyExample = () => {
    setTitle(EXAMPLE_IDEA.title);
    setDescription(EXAMPLE_IDEA.description);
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
        }),
      });

      // Redirect directly to the project detail page
      router.push(`/dashboard/projects/${project.id}`);
    } catch (err: any) {
      const errorMsg =
        err?.title?.[0] ||
        err?.description?.[0] ||
        err?.detail ||
        "Failed to create project. Please try again.";
      setError(errorMsg);
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-2 border-b border-slate-800/80">
        <div>
          <div className="flex items-center gap-2.5 mb-1">
            <h1 className="text-2xl font-bold text-white tracking-tight">Formulate New Research Idea</h1>
            <Badge variant="primary" size="sm" dot>Stage 1: Idea Generation</Badge>
          </div>
          <p className="text-xs sm:text-sm text-slate-400">
            Submit your research concept to initiate the 7-stage DiscoveryOS autonomous workflow.
          </p>
        </div>

        <button
          type="button"
          onClick={handleApplyExample}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-dashed border-electric-500/50 hover:border-electric-400 bg-electric-950/40 hover:bg-electric-950/70 text-xs font-mono text-electric-300 transition-colors"
        >
          <Sparkles className="w-3.5 h-3.5 text-electric-400" />
          <span>Load Example Idea</span>
        </button>
      </div>

      {/* Idea Form Card */}
      <Card accentBorder="blue" className="bg-navy-900/90 shadow-2xl">
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Lightbulb className="w-5 h-5 text-electric-400" />
            <span>Idea Specification & Core Hypothesis</span>
          </CardTitle>
          <CardDescription>
            Provide a clear initiative title and summary of the underlying mechanism or challenge.
          </CardDescription>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-5">
            {error && (
              <div className="p-3 rounded-lg bg-rose-950/70 border border-rose-800/60 text-xs text-rose-300 flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5 text-rose-400" />
                <span>{error}</span>
              </div>
            )}

            <Input
              label="Initiative Title *"
              placeholder="e.g. AI-powered soil moisture prediction for smallholder farms"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="block text-xs font-semibold text-slate-300 tracking-wide uppercase">
                  Problem & Solution Description *
                </label>
                <span className="text-[11px] font-mono text-slate-500">
                  {description.length} chars
                </span>
              </div>
              <textarea
                rows={5}
                placeholder="Describe the scientific hypothesis, target users, physical or chemical mechanism, and intended experimental outcomes..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full rounded-lg bg-navy-900 border border-slate-700/80 px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-electric-500 focus:ring-2 focus:ring-electric-500/20"
                required
              />
            </div>

            <div className="pt-2 flex items-center justify-between">
              <p className="text-xs text-slate-400">
                Sets workflow stage to <strong className="text-electric-400 font-mono">IDEA_GENERATION</strong>
              </p>

              <Button
                type="submit"
                variant="glow"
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
