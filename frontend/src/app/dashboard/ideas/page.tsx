"use client";

import React, { useState } from "react";
import { Lightbulb, Sparkles, Send, ArrowRight, Layers, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Input } from "@/components/ui/Input";

export default function NewIdeaPage() {
  const [ideaTitle, setIdeaTitle] = useState("");
  const [description, setDescription] = useState("");
  const [domain, setDomain] = useState("Biomedicine & Therapeutics");
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
  };

  return (
    <div className="space-y-6 max-w-4xl animate-fade-in">
      <div>
        <div className="flex items-center gap-2.5 mb-1">
          <h1 className="text-2xl font-bold text-white tracking-tight">Formulate New Research Idea</h1>
          <Badge variant="primary" size="sm" dot>AI Assistant Ready</Badge>
        </div>
        <p className="text-xs sm:text-sm text-slate-400">
          Describe your novel concept or scientific question to initiate automated literature synthesis and gap analysis.
        </p>
      </div>

      <Card accentBorder="blue">
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Lightbulb className="w-5 h-5 text-electric-400" />
            <span>Idea Specification</span>
          </CardTitle>
          <CardDescription>Our LLM pipeline will deconstruct your prompt into falsifiable claims and search terms.</CardDescription>
        </CardHeader>

        <CardContent>
          {submitted ? (
            <div className="p-6 rounded-xl bg-navy-900 border border-emerald-800/60 text-center space-y-3">
              <CheckCircle2 className="w-10 h-10 text-emerald-400 mx-auto" />
              <h3 className="font-bold text-white text-base">Idea Initialized & Pipeline Dispatched</h3>
              <p className="text-xs text-slate-400 max-w-md mx-auto">
                Background Celery workers are now querying PubMed, bioRxiv, and Google Patents to synthesize prior art.
              </p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setSubmitted(false);
                  setIdeaTitle("");
                  setDescription("");
                }}
              >
                Submit Another Idea
              </Button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <Input
                label="Initiative Title *"
                placeholder="e.g. Targeted Degradation of Tau Oligomers via Macrocyclic PROTACs"
                value={ideaTitle}
                onChange={(e) => setIdeaTitle(e.target.value)}
                required
              />

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-300 tracking-wide uppercase">
                  Domain & Field
                </label>
                <select
                  value={domain}
                  onChange={(e) => setDomain(e.target.value)}
                  className="w-full rounded-lg bg-navy-900 border border-slate-700/80 px-3.5 py-2.5 text-sm text-slate-100 focus:outline-none focus:border-electric-500 focus:ring-2 focus:ring-electric-500/20"
                >
                  <option value="Biomedicine & Therapeutics">Biomedicine & Therapeutics</option>
                  <option value="Materials Science & Clean Energy">Materials Science & Clean Energy</option>
                  <option value="Synthetic Biology & Gene Editing">Synthetic Biology & Gene Editing</option>
                  <option value="Quantum & Computational Chemistry">Quantum & Computational Chemistry</option>
                  <option value="Semiconductors & Photonics">Semiconductors & Photonics</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-300 tracking-wide uppercase">
                  Problem Description & Underlying Mechanics *
                </label>
                <textarea
                  rows={4}
                  placeholder="Outline the biological target, chemical pathway, or physical bottleneck you aim to solve..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full rounded-lg bg-navy-900 border border-slate-700/80 px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-electric-500 focus:ring-2 focus:ring-electric-500/20"
                  required
                />
              </div>

              <Button
                type="submit"
                variant="glow"
                size="md"
                className="w-full sm:w-auto"
                rightIcon={<Send className="w-4 h-4" />}
              >
                Dispatch Autonomous Synthesis Pipeline
              </Button>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
