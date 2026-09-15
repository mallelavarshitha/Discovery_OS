"use client";

import React from "react";
import { BookOpen, Search, Filter, Plus, FileText, ExternalLink, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Input } from "@/components/ui/Input";

export default function KnowledgeBasePage() {
  const items = [
    {
      title: "Structure-guided design of covalent inhibitors targeting KRAS G12D",
      type: "Scientific Paper",
      doi: "10.1038/s41586-024-07120-x",
      source: "Nature",
      date: "2024-08-14",
      tags: ["Oncology", "Structural Biology", "Small Molecule"],
    },
    {
      title: "High-efficiency perovskite-silicon tandem solar cells with suppressed non-radiative recombination",
      type: "Scientific Paper",
      doi: "10.1126/science.ade3452",
      source: "Science",
      date: "2024-05-22",
      tags: ["Solar Cells", "Perovskites", "Photovoltaics"],
    },
    {
      title: "Methods for multi-target allosteric modulation of oncogenic GTPases",
      type: "Patent",
      doi: "US20250019283A1",
      source: "USPTO",
      date: "2025-01-16",
      tags: ["Patent", "GTPase", "IP Claim"],
    },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-2 border-b border-slate-800/80">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Knowledge Base</h1>
          <p className="text-xs sm:text-sm text-slate-400">
            Synthesized literature repository, indexed research papers, and patent corpora.
          </p>
        </div>
        <Button variant="glow" size="sm" leftIcon={<Plus className="w-4 h-4" />}>
          Ingest Literature / DOI
        </Button>
      </div>

      {/* Search & Filter Bar */}
      <div className="flex flex-col sm:flex-row items-center gap-3">
        <Input
          placeholder="Filter indexed papers by keyword, author, DOI, or biological target..."
          leftIcon={<Search className="w-4 h-4" />}
          className="flex-1"
        />
        <Button variant="secondary" size="md" leftIcon={<Filter className="w-4 h-4" />}>
          Filter
        </Button>
      </div>

      {/* Item List */}
      <div className="space-y-3">
        {items.map((item, idx) => (
          <Card key={idx} accentBorder="blue" hoverEffect className="p-5">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <div className="space-y-1.5 flex-1">
                <div className="flex items-center gap-2">
                  <Badge variant={item.type === "Patent" ? "warning" : "primary"} size="sm">
                    {item.type}
                  </Badge>
                  <span className="text-xs text-slate-400 font-mono">{item.source} • {item.date}</span>
                </div>
                <h3 className="font-bold text-sm text-white hover:text-electric-300 transition-colors cursor-pointer">
                  {item.title}
                </h3>
                <p className="text-xs text-slate-400 font-mono">Identifier: {item.doi}</p>
                <div className="flex items-center gap-1.5 pt-1">
                  {item.tags.map((tag) => (
                    <span key={tag} className="text-[10px] font-mono text-slate-400 bg-navy-900 border border-slate-800 px-2 py-0.5 rounded">
                      #{tag}
                    </span>
                  ))}
                </div>
              </div>
              <Button variant="ghost" size="sm" rightIcon={<ExternalLink className="w-3.5 h-3.5" />}>
                Inspect Semantic Graph
              </Button>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
