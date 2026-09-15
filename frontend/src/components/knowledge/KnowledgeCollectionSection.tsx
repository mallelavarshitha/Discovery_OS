"use client";

import React, { useEffect, useState, useCallback, useMemo } from "react";
import {
  BookOpen,
  FileText,
  Sparkles,
  RefreshCw,
  ExternalLink,
  Search,
  Users,
  Calendar,
  Layers,
  ChevronDown,
  ChevronUp,
  AlertCircle,
  CheckCircle2,
  Filter,
  Tag,
  Quote,
  Flame,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card, CardContent } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Input } from "@/components/ui/Input";
import { fetchApi } from "@/lib/api";

export interface KnowledgeItem {
  id: string;
  project: string;
  item_type: "PAPER" | "PATENT";
  item_type_display: string;
  title: string;
  abstract: string;
  source_url: string;
  authors: string[] | string;
  published_date: string;
  doi_or_id: string;
  metadata?: {
    citationCount?: number;
    venue?: string;
    source?: string;
    patent_number?: string;
    claims_count?: number;
    jurisdiction?: string;
    query?: string;
    [key: string]: any;
  };
  created_at: string;
  updated_at: string;
}

export interface KnowledgeStatus {
  status: "PENDING" | "RUNNING" | "COMPLETED" | "FAILED";
  workflow_stage: string;
  workflow_stage_display: string;
  keywords: string[];
  papers_count: number;
  patents_count: number;
  total_items: number;
  started_at?: string;
  completed_at?: string;
}

interface KnowledgeCollectionSectionProps {
  projectId: string;
  projectStage: string;
  onProjectUpdated?: () => void;
}

export function KnowledgeCollectionSection({
  projectId,
  projectStage,
  onProjectUpdated,
}: KnowledgeCollectionSectionProps) {
  const [items, setItems] = useState<KnowledgeItem[]>([]);
  const [statusData, setStatusData] = useState<KnowledgeStatus | null>(null);
  const [loadingItems, setLoadingItems] = useState(false);
  const [isCollecting, setIsCollecting] = useState(false);
  const [activeTab, setActiveTab] = useState<"papers" | "patents">("papers");
  const [searchQuery, setSearchQuery] = useState("");
  const [expandedAbstracts, setExpandedAbstracts] = useState<Record<string, boolean>>({});
  const [error, setError] = useState<string | null>(null);

  // Fetch items
  const fetchItems = useCallback(async () => {
    if (!projectId) return;
    setLoadingItems(true);
    try {
      const data = await fetchApi<KnowledgeItem[]>(`/api/projects/${projectId}/knowledge-items/`);
      setItems(data);
    } catch (err: any) {
      console.error("Failed to load knowledge items", err);
    } finally {
      setLoadingItems(false);
    }
  }, [projectId]);

  // Fetch status
  const fetchStatus = useCallback(async () => {
    if (!projectId) return null;
    try {
      const data = await fetchApi<KnowledgeStatus>(`/api/projects/${projectId}/knowledge-status/`);
      setStatusData(data);
      return data;
    } catch (err: any) {
      console.error("Failed to check knowledge status", err);
      return null;
    }
  }, [projectId]);

  // Initial load
  useEffect(() => {
    let isMounted = true;
    const load = async () => {
      const st = await fetchStatus();
      if (!isMounted) return;
      if (st && st.status === "RUNNING") {
        setIsCollecting(true);
      }
      await fetchItems();
    };
    load();
    return () => {
      isMounted = false;
    };
  }, [fetchStatus, fetchItems]);

  // Polling effect when collecting
  useEffect(() => {
    if (!isCollecting) return;

    const interval = setInterval(async () => {
      const st = await fetchStatus();
      if (st) {
        if (st.status === "COMPLETED") {
          setIsCollecting(false);
          await fetchItems();
          if (onProjectUpdated) {
            onProjectUpdated();
          }
        } else if (st.status === "FAILED") {
          setIsCollecting(false);
          setError("Knowledge collection failed. Please check network connectivity or retry.");
        }
      }
    }, 1500);

    return () => clearInterval(interval);
  }, [isCollecting, fetchStatus, fetchItems, onProjectUpdated]);

  const handleTriggerCollection = async () => {
    setError(null);
    setIsCollecting(true);
    try {
      await fetchApi(`/api/projects/${projectId}/collect-knowledge/`, {
        method: "POST",
      });
      await fetchStatus();
    } catch (err: any) {
      setError(err?.detail || "Failed to trigger knowledge collection.");
      setIsCollecting(false);
    }
  };

  const toggleExpandAbstract = (id: string) => {
    setExpandedAbstracts((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  // Filter items by tab and search
  const papers = useMemo(() => items.filter((it) => it.item_type === "PAPER"), [items]);
  const patents = useMemo(() => items.filter((it) => it.item_type === "PATENT"), [items]);

  const currentList = activeTab === "papers" ? papers : patents;

  const filteredItems = useMemo(() => {
    if (!searchQuery.trim()) return currentList;
    const q = searchQuery.toLowerCase();
    return currentList.filter((item) => {
      const matchTitle = item.title?.toLowerCase().includes(q);
      const matchAbstract = item.abstract?.toLowerCase().includes(q);
      const authorsStr = Array.isArray(item.authors)
        ? item.authors.join(" ").toLowerCase()
        : String(item.authors || "").toLowerCase();
      const matchAuthors = authorsStr.includes(q);
      const matchDoi = item.doi_or_id?.toLowerCase().includes(q);
      return matchTitle || matchAbstract || matchAuthors || matchDoi;
    });
  }, [currentList, searchQuery]);

  const formatAuthors = (authors: string[] | string | undefined) => {
    if (!authors) return "Unknown Authors / Assignee";
    if (Array.isArray(authors)) {
      if (authors.length === 0) return "Unknown Authors";
      if (authors.length <= 3) return authors.join(", ");
      return `${authors.slice(0, 3).join(", ")} et al. (${authors.length} authors)`;
    }
    return String(authors);
  };

  return (
    <div className="space-y-6">
      {/* Top Banner / Engine Controller */}
      <Card accentBorder="blue" className="p-6 bg-navy-900/90 shadow-xl backdrop-blur-md">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <Badge variant="primary" size="sm" dot={isCollecting}>
                {isCollecting ? "Live Ingestion In Progress" : "Knowledge Ingestion Engine"}
              </Badge>
              {statusData?.completed_at && !isCollecting && (
                <span className="text-[11px] font-mono text-emerald-400 flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Synced {new Date(statusData.completed_at).toLocaleDateString()}
                </span>
              )}
            </div>
            <h2 className="text-xl font-bold text-white tracking-tight flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-electric-400" />
              Automated Literature & Patent Corpus
            </h2>
            <p className="text-xs text-slate-300 max-w-2xl leading-relaxed">
              Real-time ingestion across Semantic Scholar, arXiv Open Access, and PatentsView/USPTO.
              Analyzes peer-reviewed research, prior art claims, and experimental whitespace.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Quick Metrics */}
            <div className="flex items-center gap-2 text-xs font-mono bg-navy-950/80 px-3.5 py-2 rounded-xl border border-slate-800">
              <div className="text-center px-2">
                <span className="text-slate-500 block text-[10px] uppercase">Papers</span>
                <span className="text-electric-400 font-bold text-sm">{papers.length}</span>
              </div>
              <div className="w-[1px] h-6 bg-slate-800" />
              <div className="text-center px-2">
                <span className="text-slate-500 block text-[10px] uppercase">Patents</span>
                <span className="text-emerald-400 font-bold text-sm">{patents.length}</span>
              </div>
            </div>

            <Button
              variant="glow"
              size="md"
              isLoading={isCollecting}
              onClick={handleTriggerCollection}
              leftIcon={<RefreshCw className={`w-4 h-4 ${isCollecting ? "animate-spin" : ""}`} />}
            >
              {items.length === 0 ? "Collect Knowledge" : "Re-run Collection"}
            </Button>
          </div>
        </div>

        {/* Live Running Banner / Keywords Cloud */}
        {isCollecting && (
          <div className="mt-5 p-4 rounded-xl bg-electric-950/40 border border-electric-800/60 animate-pulse space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-electric-300 flex items-center gap-2">
                <RefreshCw className="w-3.5 h-3.5 animate-spin text-electric-400" />
                Querying academic graphs & patent repositories...
              </span>
              <span className="font-mono text-electric-400">Scanning APIs in parallel</span>
            </div>
            {statusData?.keywords && statusData.keywords.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                <span className="text-[11px] text-slate-400 font-mono mr-1 flex items-center">
                  Search Vectors:
                </span>
                {statusData.keywords.map((kw, i) => (
                  <span
                    key={i}
                    className="px-2 py-0.5 rounded-md bg-electric-900/60 border border-electric-700/60 text-[11px] text-electric-200 font-mono"
                  >
                    "{kw}"
                  </span>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Extracted Keywords Pills when completed */}
        {!isCollecting && statusData?.keywords && statusData.keywords.length > 0 && (
          <div className="mt-4 pt-3 border-t border-slate-800/80 flex flex-wrap items-center gap-2 text-xs">
            <span className="text-slate-400 font-mono flex items-center gap-1">
              <Tag className="w-3.5 h-3.5 text-slate-500" />
              Extracted Vector Queries:
            </span>
            {statusData.keywords.map((kw, i) => (
              <Badge key={i} variant="outline" size="sm" className="font-mono text-slate-300 border-slate-700/80">
                {kw}
              </Badge>
            ))}
          </div>
        )}

        {error && (
          <div className="mt-4 p-3 rounded-lg bg-rose-950/80 border border-rose-800 text-rose-300 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-400 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}
      </Card>

      {/* Empty State when no items yet and not collecting */}
      {items.length === 0 && !isCollecting && !loadingItems && (
        <Card accentBorder="blue" className="p-12 text-center bg-navy-900/60 border-dashed border-slate-800">
          <div className="max-w-md mx-auto space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-electric-600/20 text-electric-400 border border-electric-500/30 flex items-center justify-center mx-auto shadow-glow-sm">
              <Sparkles className="w-7 h-7" />
            </div>
            <div className="space-y-1">
              <h3 className="text-lg font-bold text-white">No Knowledge Collected Yet</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Trigger DiscoveryOS's automated pipeline to ingest relevant peer-reviewed papers from Semantic Scholar/arXiv and patent filings from USPTO/PatentsView for this idea.
              </p>
            </div>
            <Button
              variant="glow"
              size="lg"
              onClick={handleTriggerCollection}
              leftIcon={<Sparkles className="w-4 h-4" />}
            >
              Start Automated Knowledge Collection
            </Button>
          </div>
        </Card>
      )}

      {/* Ingested Items Explorer */}
      {(items.length > 0 || isCollecting) && (
        <div className="space-y-4">
          {/* Tabs and Search Bar Controls */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-1 border-b border-slate-800">
            {/* Tab Buttons */}
            <div className="flex items-center gap-2">
              <button
                onClick={() => setActiveTab("papers")}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
                  activeTab === "papers"
                    ? "bg-electric-600 text-white shadow-glow-sm"
                    : "bg-navy-950/80 text-slate-400 hover:text-slate-200 border border-slate-800"
                }`}
              >
                <BookOpen className="w-4 h-4" />
                <span>Academic Papers</span>
                <span
                  className={`text-[10px] font-mono px-1.5 py-0.2 rounded-full ${
                    activeTab === "papers" ? "bg-white/20 text-white" : "bg-slate-800 text-slate-400"
                  }`}
                >
                  {papers.length}
                </span>
              </button>

              <button
                onClick={() => setActiveTab("patents")}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
                  activeTab === "patents"
                    ? "bg-emerald-600 text-white shadow-glow-sm"
                    : "bg-navy-950/80 text-slate-400 hover:text-slate-200 border border-slate-800"
                }`}
              >
                <FileText className="w-4 h-4" />
                <span>Patent Prior Art</span>
                <span
                  className={`text-[10px] font-mono px-1.5 py-0.2 rounded-full ${
                    activeTab === "patents" ? "bg-white/20 text-white" : "bg-slate-800 text-slate-400"
                  }`}
                >
                  {patents.length}
                </span>
              </button>
            </div>

            {/* Search filter within tab */}
            <div className="relative w-full sm:w-64">
              <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={`Filter ${activeTab}...`}
                className="w-full bg-navy-950/90 border border-slate-800 focus:border-electric-500 text-slate-200 text-xs rounded-xl pl-8 pr-3 py-1.5 focus:outline-none placeholder:text-slate-600 transition-colors"
              />
            </div>
          </div>

          {/* Items List */}
          {filteredItems.length === 0 ? (
            <div className="p-8 text-center rounded-2xl bg-navy-900/40 border border-slate-800/80 text-xs text-slate-400 space-y-1">
              <p className="font-semibold text-slate-300">No matching items found</p>
              <p className="text-slate-500">Try adjusting your search filter or re-running knowledge collection.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4">
              {filteredItems.map((item) => {
                const isExpanded = !!expandedAbstracts[item.id];
                const isPaper = item.item_type === "PAPER";
                const meta = item.metadata || {};

                return (
                  <div
                    key={item.id}
                    className="p-5 rounded-2xl bg-navy-900/90 border border-slate-800 hover:border-slate-700/90 transition-all duration-200 shadow-md group relative overflow-hidden"
                  >
                    {/* Left edge indicator color */}
                    <div
                      className={`absolute left-0 top-0 bottom-0 w-1 ${
                        isPaper ? "bg-electric-500 group-hover:bg-electric-400" : "bg-emerald-500 group-hover:bg-emerald-400"
                      }`}
                    />

                    <div className="space-y-3 pl-1">
                      {/* Top Badges & Meta Row */}
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge
                            variant={isPaper ? "primary" : "success"}
                            size="sm"
                            className="font-mono"
                          >
                            {isPaper ? "Paper" : "Patent"}
                          </Badge>

                          {meta.source && (
                            <Badge variant="outline" size="sm" className="font-mono text-slate-400">
                              {meta.source}
                            </Badge>
                          )}

                          {isPaper && typeof meta.citationCount === "number" && (
                            <span className="text-[11px] font-mono text-electric-300 bg-electric-950/60 border border-electric-800/50 px-2 py-0.5 rounded-full flex items-center gap-1">
                              <Quote className="w-3 h-3 text-electric-400" />
                              {meta.citationCount} Citations
                            </span>
                          )}

                          {!isPaper && item.doi_or_id && (
                            <span className="text-[11px] font-mono text-emerald-300 bg-emerald-950/60 border border-emerald-800/50 px-2 py-0.5 rounded-full">
                              ID: {item.doi_or_id}
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-3 text-xs text-slate-400 font-mono">
                          {item.published_date && (
                            <span className="flex items-center gap-1">
                              <Calendar className="w-3 h-3 text-slate-500" />
                              {item.published_date}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Title */}
                      <h4 className="text-base font-bold text-white group-hover:text-electric-300 transition-colors leading-snug">
                        {item.title}
                      </h4>

                      {/* Authors / Inventors */}
                      <div className="flex items-center gap-1.5 text-xs text-slate-300">
                        <Users className="w-3.5 h-3.5 text-slate-500 flex-shrink-0" />
                        <span className="truncate">{formatAuthors(item.authors)}</span>
                      </div>

                      {/* Abstract / Summary */}
                      {item.abstract && (
                        <div className="space-y-1.5 pt-1">
                          <p
                            className={`text-xs text-slate-300 leading-relaxed ${
                              !isExpanded ? "line-clamp-2" : ""
                            }`}
                          >
                            {item.abstract}
                          </p>
                          {item.abstract.length > 150 && (
                            <button
                              onClick={() => toggleExpandAbstract(item.id)}
                              className="text-[11px] font-mono text-electric-400 hover:text-electric-300 flex items-center gap-1 focus:outline-none transition-colors"
                            >
                              {isExpanded ? (
                                <>
                                  <ChevronUp className="w-3 h-3" /> Show Less
                                </>
                              ) : (
                                <>
                                  <ChevronDown className="w-3 h-3" /> Read Full Abstract
                                </>
                              )}
                            </button>
                          )}
                        </div>
                      )}

                      {/* Footer Actions & External Link */}
                      <div className="flex items-center justify-between pt-2 border-t border-slate-800/60 text-xs">
                        <span className="text-[11px] text-slate-500 font-mono">
                          {item.doi_or_id ? `Ref: ${item.doi_or_id}` : `Query: ${meta.query || "Domain Search"}`}
                        </span>

                        {item.source_url && (
                          <a
                            href={item.source_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs font-semibold text-electric-400 hover:text-electric-300 hover:underline transition-colors"
                          >
                            <span>{isPaper ? "View Full Paper / DOI" : "View Patent Filing"}</span>
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
