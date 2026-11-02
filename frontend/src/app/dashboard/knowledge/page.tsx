"use client";

import React, { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import {
  BookOpen,
  Search,
  Filter,
  Plus,
  FileText,
  ExternalLink,
  Sparkles,
  RefreshCw,
  Compass,
  Layers,
  AlertCircle,
  Table,
  Network,
  Share2,
  FolderOpen,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Input } from "@/components/ui/Input";
import { fetchApi } from "@/lib/api";
import {
  InteractiveForceGraph,
  GraphNodeData,
  GraphEdgeData,
} from "@/components/knowledge/InteractiveForceGraph";

interface GraphApiResponse {
  nodes: GraphNodeData[];
  edges: GraphEdgeData[];
  metrics: {
    total_nodes: number;
    total_edges: number;
    papers_count: number;
    patents_count: number;
    gaps_count: number;
    hypotheses_count: number;
    entities_count: number;
    density: number;
  };
  categories: Array<{
    type: string;
    name: string;
    color: string;
    count: number;
  }>;
}

interface ProjectOption {
  id: string;
  title: string;
}

export default function KnowledgeBasePage() {
  const [graphData, setGraphData] = useState<GraphApiResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedProjectId, setSelectedProjectId] = useState<string>("ALL");
  const [projects, setProjects] = useState<ProjectOption[]>([]);
  const [viewMode, setViewMode] = useState<"GRAPH" | "TABLE">("GRAPH");
  const [tableSearch, setTableSearch] = useState("");

  const loadProjects = async () => {
    try {
      const data = await fetchApi<any>("/api/projects/");
      const list = Array.isArray(data) ? data : data?.results || [];
      setProjects(list.map((p: any) => ({ id: p.id, title: p.title })));
    } catch (err) {
      console.warn("Could not load project dropdown options", err);
    }
  };

  const loadGraph = async (projectId: string = "ALL") => {
    setLoading(true);
    setError(null);
    try {
      const url =
        projectId !== "ALL"
          ? `/api/knowledge/graph/?project_id=${projectId}`
          : `/api/knowledge/graph/`;
      const res = await fetchApi<GraphApiResponse>(url);
      setGraphData(res);
    } catch (err: any) {
      console.error("Failed to load knowledge graph", err);
      setError(err?.detail || "Failed to load knowledge graph data.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProjects();
    loadGraph();
  }, []);

  const handleProjectFilterChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const pId = e.target.value;
    setSelectedProjectId(pId);
    loadGraph(pId);
  };

  // Filtered papers and patents for Table View
  const tableItems = useMemo(() => {
    if (!graphData?.nodes) return [];
    return graphData.nodes.filter((n) => {
      const isDoc = n.type === "paper" || n.type === "patent";
      if (!isDoc) return false;
      if (!tableSearch.trim()) return true;
      const q = tableSearch.toLowerCase();
      return (
        n.label.toLowerCase().includes(q) ||
        n.full_title.toLowerCase().includes(q) ||
        (n.details?.authors && n.details.authors.toLowerCase().includes(q)) ||
        (n.details?.venue && n.details.venue.toLowerCase().includes(q)) ||
        (n.details?.patent_number && n.details.patent_number.toLowerCase().includes(q))
      );
    });
  }, [graphData, tableSearch]);

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-2 border-b border-[#EDE9FE]">
        <div>
          <div className="flex items-center gap-2">
            <Badge variant="primary" size="sm">
              Stage 2 • Multi-Disciplinary Knowledge Topology
            </Badge>
          </div>
          <h1 className="text-2xl font-bold text-[#0F172A] tracking-tight flex items-center gap-2 mt-1">
            <Network className="w-6 h-6 text-[#4C1D95]" />
            Knowledge Base & Interactive Semantic Graph
          </h1>
          <p className="text-xs sm:text-sm text-[#475569]">
            Explore real-time semantic connections between scientific literature, prior-art patents, research gaps, and hypotheses.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {/* Project Filter Dropdown */}
          <div className="flex items-center gap-1.5 bg-white border border-[#CBD5E1] rounded-xl px-2.5 py-1 shadow-xs text-xs">
            <FolderOpen className="w-3.5 h-3.5 text-[#64748B]" />
            <select
              value={selectedProjectId}
              onChange={handleProjectFilterChange}
              className="bg-transparent text-[#0F172A] font-semibold focus:outline-none cursor-pointer pr-1"
            >
              <option value="ALL">All Workspace Projects</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title.length > 30 ? p.title.slice(0, 28) + "..." : p.title}
                </option>
              ))}
            </select>
          </div>

          <Button
            variant="secondary"
            size="sm"
            onClick={() => loadGraph(selectedProjectId)}
            leftIcon={<RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />}
          >
            Refresh
          </Button>

          <Link href="/dashboard/projects">
            <Button variant="glow" size="sm" leftIcon={<Plus className="w-4 h-4" />}>
              Open Project
            </Button>
          </Link>
        </div>
      </div>

      {/* Aggregate Graph Metrics */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <Card accentBorder="purple" className="p-3 bg-white border border-[#EDE9FE] shadow-xs">
          <span className="text-[10px] font-mono text-[#64748B] uppercase font-bold block">
            Total Nodes
          </span>
          <div className="mt-1 flex items-baseline gap-1.5">
            <span className="text-xl font-black text-[#0F172A]">
              {graphData?.metrics.total_nodes || 0}
            </span>
            <span className="text-[10px] text-[#64748B] font-mono">Entities</span>
          </div>
        </Card>

        <Card accentBorder="purple" className="p-3 bg-white border border-[#EDE9FE] shadow-xs">
          <span className="text-[10px] font-mono text-[#64748B] uppercase font-bold block">
            Graph Edges
          </span>
          <div className="mt-1 flex items-baseline gap-1.5">
            <span className="text-xl font-black text-[#4C1D95]">
              {graphData?.metrics.total_edges || 0}
            </span>
            <span className="text-[10px] text-[#64748B] font-mono">Relations</span>
          </div>
        </Card>

        <Card accentBorder="purple" className="p-3 bg-white border border-[#EDE9FE] shadow-xs">
          <span className="text-[10px] font-mono text-[#64748B] uppercase font-bold block">
            Papers
          </span>
          <div className="mt-1 flex items-baseline gap-1.5">
            <span className="text-xl font-black text-[#4C1D95]">
              {graphData?.metrics.papers_count || 0}
            </span>
            <span className="text-[10px] text-[#64748B] font-mono">Indexed</span>
          </div>
        </Card>

        <Card accentBorder="purple" className="p-3 bg-white border border-[#EDE9FE] shadow-xs">
          <span className="text-[10px] font-mono text-[#64748B] uppercase font-bold block">
            Patents
          </span>
          <div className="mt-1 flex items-baseline gap-1.5">
            <span className="text-xl font-black text-[#D97706]">
              {graphData?.metrics.patents_count || 0}
            </span>
            <span className="text-[10px] text-[#64748B] font-mono">Claims</span>
          </div>
        </Card>

        <Card accentBorder="purple" className="p-3 bg-white border border-[#EDE9FE] shadow-xs">
          <span className="text-[10px] font-mono text-[#64748B] uppercase font-bold block">
            Research Gaps
          </span>
          <div className="mt-1 flex items-baseline gap-1.5">
            <span className="text-xl font-black text-[#DC2626]">
              {graphData?.metrics.gaps_count || 0}
            </span>
            <span className="text-[10px] text-[#64748B] font-mono">Whitespaces</span>
          </div>
        </Card>

        <Card accentBorder="purple" className="p-3 bg-white border border-[#EDE9FE] shadow-xs">
          <span className="text-[10px] font-mono text-[#64748B] uppercase font-bold block">
            Hypotheses
          </span>
          <div className="mt-1 flex items-baseline gap-1.5">
            <span className="text-xl font-black text-[#2563EB]">
              {graphData?.metrics.hypotheses_count || 0}
            </span>
            <span className="text-[10px] text-[#64748B] font-mono">Synthesized</span>
          </div>
        </Card>
      </div>

      {/* View Mode Switcher */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 bg-white p-1 rounded-xl border border-[#CBD5E1] shadow-xs text-xs font-mono">
          <button
            onClick={() => setViewMode("GRAPH")}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all font-semibold ${
              viewMode === "GRAPH"
                ? "bg-[#4C1D95] text-white shadow-xs"
                : "text-[#64748B] hover:text-[#0F172A]"
            }`}
          >
            <Network className="w-3.5 h-3.5" />
            <span>Interactive Force Graph</span>
          </button>
          <button
            onClick={() => setViewMode("TABLE")}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all font-semibold ${
              viewMode === "TABLE"
                ? "bg-[#4C1D95] text-white shadow-xs"
                : "text-[#64748B] hover:text-[#0F172A]"
            }`}
          >
            <Table className="w-3.5 h-3.5" />
            <span>Corpus Table ({tableItems.length})</span>
          </button>
        </div>

        {viewMode === "TABLE" && (
          <div className="max-w-xs w-full">
            <Input
              placeholder="Search papers or patents..."
              value={tableSearch}
              onChange={(e) => setTableSearch(e.target.value)}
              leftIcon={<Search className="w-3.5 h-3.5 text-[#64748B]" />}
              className="h-8 text-xs bg-white"
            />
          </div>
        )}
      </div>

      {/* Main Content Area */}
      {loading ? (
        <div className="min-h-[480px] flex flex-col items-center justify-center space-y-3 bg-white rounded-2xl border border-[#EDE9FE]">
          <RefreshCw className="w-7 h-7 animate-spin text-[#4C1D95]" />
          <p className="text-xs text-[#64748B] font-mono">
            Synthesizing high-dimensional knowledge topology...
          </p>
        </div>
      ) : error ? (
        <div className="p-6 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-sm flex items-start gap-3">
          <AlertCircle className="w-5 h-5 flex-shrink-0 text-rose-600 mt-0.5" />
          <div>
            <h4 className="font-bold">Error loading knowledge graph</h4>
            <p className="text-xs text-rose-700 mt-1">{error}</p>
          </div>
        </div>
      ) : viewMode === "GRAPH" ? (
        /* ==============================================================================
           INTERACTIVE 2D FORCE-DIRECTED CANVAS GRAPH
        ============================================================================== */
        <InteractiveForceGraph
          nodes={graphData?.nodes || []}
          edges={graphData?.edges || []}
          height={680}
        />
      ) : (
        /* ==============================================================================
           TABLE CORPUS VIEW
        ============================================================================== */
        <div className="space-y-3">
          {tableItems.length === 0 ? (
            <div className="p-10 text-center bg-white rounded-2xl border border-dashed border-[#CBD5E1]">
              <BookOpen className="w-8 h-8 text-[#94A3B8] mx-auto mb-2" />
              <p className="text-sm text-[#64748B]">No matching papers or patents found.</p>
            </div>
          ) : (
            tableItems.map((item) => {
              const isPaper = item.type === "paper";
              return (
                <Card
                  key={item.id}
                  accentBorder="purple"
                  hoverEffect
                  className="p-5 bg-white border border-[#EDE9FE] shadow-xs"
                >
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                    <div className="space-y-1.5 flex-1">
                      <div className="flex items-center gap-2">
                        <Badge variant={isPaper ? "primary" : "warning"} size="sm">
                          {isPaper ? "Scientific Paper" : "Prior-Art Patent"}
                        </Badge>
                        <span className="text-xs text-[#64748B] font-mono">
                          {item.details?.venue || item.details?.assignee || "Academic Press"} •{" "}
                          {item.details?.year || item.details?.published_date || "2024"}
                        </span>
                        {isPaper && item.details?.citations !== undefined && (
                          <span className="text-[11px] font-mono font-bold text-[#4C1D95] bg-[#F5F3FF] px-2 py-0.5 rounded border border-[#DDD6FE]">
                            {item.details.citations} Citations
                          </span>
                        )}
                      </div>

                      <h3 className="font-bold text-sm sm:text-base text-[#0F172A] leading-snug">
                        {item.full_title}
                      </h3>

                      <p className="text-xs text-[#64748B] font-mono">
                        {isPaper
                          ? `Authors: ${item.details?.authors || "Contributing Researchers"} • DOI: ${item.details?.doi || "N/A"}`
                          : `Patent ID: ${item.details?.patent_number || "US-PATENT"} • Jurisdiction: ${item.details?.assignee || "USPTO"}`}
                      </p>

                      <p className="text-xs text-[#334155] leading-relaxed line-clamp-2 pt-1">
                        {item.details?.abstract}
                      </p>
                    </div>

                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 flex-shrink-0">
                      {item.details?.source_url && (
                        <a
                          href={item.details.source_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] hover:bg-[#EDE9FE] hover:text-[#4C1D95] text-xs font-bold text-[#1E293B] transition-colors"
                        >
                          <span>Inspect Source</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  </div>
                </Card>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
