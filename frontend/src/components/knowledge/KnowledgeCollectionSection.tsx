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
  X,
  SlidersHorizontal,
  Compass,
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
  similarity_score?: number;
  distance?: number;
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
  const [semanticQuery, setSemanticQuery] = useState("");
  const [isSearchingSemantic, setIsSearchingSemantic] = useState(false);
  const [isSemanticActive, setIsSemanticActive] = useState(false);
  const [expandedAbstracts, setExpandedAbstracts] = useState<Record<string, boolean>>({});
  const [error, setError] = useState<string | null>(null);

  // Fetch all items from DB
  const fetchDefaultItems = useCallback(async () => {
    if (!projectId) return;
    setLoadingItems(true);
    try {
      const data = await fetchApi<KnowledgeItem[]>(`/api/projects/${projectId}/knowledge-items/`);
      setItems(data);
      setIsSemanticActive(false);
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
      await fetchDefaultItems();
    };
    load();
    return () => {
      isMounted = false;
    };
  }, [fetchStatus, fetchDefaultItems]);

  // Polling effect when collecting
  useEffect(() => {
    if (!isCollecting) return;

    const interval = setInterval(async () => {
      const st = await fetchStatus();
      if (st) {
        if (st.status === "COMPLETED") {
          setIsCollecting(false);
          await fetchDefaultItems();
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
  }, [isCollecting, fetchStatus, fetchDefaultItems, onProjectUpdated]);

  // Debounced Semantic Search Effect
  useEffect(() => {
    const trimmed = semanticQuery.trim();
    if (!trimmed) {
      if (isSemanticActive) {
        fetchDefaultItems();
      }
      return;
    }

    const timer = setTimeout(async () => {
      setIsSearchingSemantic(true);
      try {
        const searchResults = await fetchApi<KnowledgeItem[]>(
          `/api/projects/${projectId}/search-knowledge/`,
          {
            method: "POST",
            body: JSON.stringify({ query: trimmed, limit: 30 }),
          }
        );
        setItems(searchResults);
        setIsSemanticActive(true);
      } catch (err) {
        console.error("Semantic search failed", err);
      } finally {
        setIsSearchingSemantic(false);
      }
    }, 320);

    return () => clearTimeout(timer);
  }, [semanticQuery, projectId, isSemanticActive, fetchDefaultItems]);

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

  const handleClearSearch = () => {
    setSemanticQuery("");
    fetchDefaultItems();
  };

  // Filter items by active tab
  const papers = useMemo(() => items.filter((it) => it.item_type === "PAPER"), [items]);
  const patents = useMemo(() => items.filter((it) => it.item_type === "PATENT"), [items]);

  const currentList = activeTab === "papers" ? papers : patents;

  const formatAuthors = (authors: string[] | string | undefined) => {
    if (!authors) return "Unknown Authors / Assignee";
    if (Array.isArray(authors)) {
      if (authors.length === 0) return "Unknown Authors";
      if (authors.length <= 3) return authors.join(", ");
      return `${authors.slice(0, 3).join(", ")} et al. (${authors.length} authors)`;
    }
    return String(authors);
  };

  // Dynamic suggested queries based on extracted keywords or project domain
  const suggestedQueries = useMemo(() => {
    if (statusData?.keywords && statusData.keywords.length > 0) {
      return statusData.keywords;
    }
    return [
      "soil sensor calibration",
      "satellite remote sensing irrigation",
      "capacitance sensor soil moisture IoT",
      "machine learning yield prediction",
    ];
  }, [statusData]);

  return (
    <div className="space-y-6">
      {/* Top Banner / Engine Controller */}
      <Card accentBorder="purple" className="p-6 bg-[#FFFFFF] border border-[#EDE9FE] shadow-sm">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <Badge variant="primary" size="sm" dot={isCollecting}>
                {isCollecting ? "Live Ingestion In Progress" : "Knowledge & Vector Engine"}
              </Badge>
              {statusData?.completed_at && !isCollecting && (
                <span className="text-[11px] font-mono text-[#059669] flex items-center gap-1 font-semibold">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Vector Index Synchronized
                </span>
              )}
            </div>
            <h2 className="text-xl font-bold text-[#0F172A] tracking-tight flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-[#4C1D95]" />
              Automated Literature & Patent Knowledge Base
            </h2>
            <p className="text-xs text-[#334155] max-w-2xl leading-relaxed">
              Real-time ingestion across OpenAlex, Semantic Scholar, arXiv, and USPTO PatentsView.
              Embeddings indexed in <strong className="text-[#0F172A]">ChromaDB</strong> for sub-millisecond semantic search and downstream gap analysis.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Quick Metrics */}
            <div className="flex items-center gap-2 text-xs font-mono bg-[#F8FAFC] px-3.5 py-2 rounded-xl border border-[#E2E8F0]">
              <div className="text-center px-2">
                <span className="text-[#64748B] block text-[10px] uppercase font-semibold">Papers</span>
                <span className="text-[#4C1D95] font-bold text-sm">{papers.length}</span>
              </div>
              <div className="w-[1px] h-6 bg-[#CBD5E1]" />
              <div className="text-center px-2">
                <span className="text-[#64748B] block text-[10px] uppercase font-semibold">Patents</span>
                <span className="text-[#059669] font-bold text-sm">{patents.length}</span>
              </div>
            </div>

            <Button
              variant="glow"
              size="md"
              isLoading={isCollecting}
              onClick={handleTriggerCollection}
              leftIcon={<RefreshCw className={`w-4 h-4 ${isCollecting ? "animate-spin" : ""}`} />}
            >
              {items.length === 0 ? "Collect Knowledge" : "Re-run Ingestion"}
            </Button>
          </div>
        </div>

        {/* Live Running Banner / Keywords Cloud */}
        {isCollecting && (
          <div className="mt-5 p-4 rounded-xl bg-[#F5F3FF] border border-[#DDD6FE] animate-pulse space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-[#3B0764] flex items-center gap-2">
                <RefreshCw className="w-3.5 h-3.5 animate-spin text-[#4C1D95]" />
                Querying academic graphs & patent repositories...
              </span>
              <span className="font-mono text-[#4C1D95] font-medium">Scanning APIs in parallel</span>
            </div>
            {statusData?.keywords && statusData.keywords.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                <span className="text-[11px] text-[#475569] font-mono mr-1 flex items-center">
                  Search Vectors:
                </span>
                {statusData.keywords.map((kw, i) => (
                  <span
                    key={i}
                    className="px-2 py-0.5 rounded-md bg-[#EDE9FE] border border-[#DDD6FE] text-[11px] text-[#2E1065] font-mono font-medium"
                  >
                    "{kw}"
                  </span>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Extracted Vector Keywords Pills */}
        {!isCollecting && statusData?.keywords && statusData.keywords.length > 0 && (
          <div className="mt-4 pt-3 border-t border-[#EDE9FE] flex flex-wrap items-center gap-2 text-xs">
            <span className="text-[#64748B] font-mono flex items-center gap-1 font-medium">
              <Tag className="w-3.5 h-3.5 text-[#4C1D95]" />
              Extraction Vectors:
            </span>
            {statusData.keywords.map((kw, i) => (
              <button
                key={i}
                onClick={() => setSemanticQuery(kw)}
                className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#F8FAFC] hover:bg-[#F5F3FF] text-[#334155] hover:text-[#4C1D95] border border-[#CBD5E1] hover:border-[#DDD6FE] text-[11px] font-mono transition-all font-medium"
              >
                <span>{kw}</span>
              </button>
            ))}
          </div>
        )}

        {error && (
          <div className="mt-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}
      </Card>

      {/* Semantic Search Box Bar */}
      {(items.length > 0 || isSemanticActive) && (
        <Card accentBorder="purple" className="p-4 bg-[#FFFFFF] border border-[#EDE9FE] shadow-sm">
          <div className="space-y-3">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <div className="p-1.5 rounded-lg bg-[#F5F3FF] border border-[#DDD6FE] text-[#4C1D95]">
                  <Sparkles className="w-4 h-4 text-[#4C1D95]" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-[#0F172A] flex items-center gap-2">
                    Semantic Vector Search
                    {isSemanticActive && (
                      <Badge variant="primary" size="sm" className="font-mono text-[10px]">
                        Active Vector Filter
                      </Badge>
                    )}
                  </h3>
                  <p className="text-[11px] text-[#475569]">
                    Query by conceptual meaning using ChromaDB embeddings.
                  </p>
                </div>
              </div>

              {isSemanticActive && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleClearSearch}
                  leftIcon={<X className="w-3.5 h-3.5" />}
                  className="text-[#64748B] hover:text-[#0F172A]"
                >
                  Clear Semantic Filter
                </Button>
              )}
            </div>

            {/* Search Input */}
            <div className="relative">
              <Search className="w-4 h-4 text-[#4C1D95] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={semanticQuery}
                onChange={(e) => setSemanticQuery(e.target.value)}
                placeholder="Search by concept or question, e.g. 'soil sensor calibration', 'dielectric permittivity telemetry', 'PINNs for hydrology'..."
                className="w-full bg-[#FFFFFF] border border-[#CBD5E1] focus:border-[#4C1D95] text-[#0F172A] text-xs rounded-xl pl-10 pr-10 py-2.5 focus:outline-none placeholder:text-[#94A3B8] shadow-xs transition-colors"
              />
              {isSearchingSemantic ? (
                <RefreshCw className="w-4 h-4 text-[#4C1D95] animate-spin absolute right-3.5 top-1/2 -translate-y-1/2" />
              ) : semanticQuery ? (
                <button
                  onClick={handleClearSearch}
                  className="p-1 text-[#64748B] hover:text-[#0F172A] absolute right-3 top-1/2 -translate-y-1/2 focus:outline-none"
                >
                  <X className="w-4 h-4" />
                </button>
              ) : null}
            </div>

            {/* Suggested quick searches */}
            <div className="flex flex-wrap items-center gap-1.5 text-[11px] pt-0.5">
              <span className="text-[#64748B] font-mono flex items-center gap-1 mr-1 font-medium">
                <Compass className="w-3 h-3 text-[#4C1D95]" />
                Try Concepts:
              </span>
              {suggestedQueries.slice(0, 4).map((q, idx) => (
                <button
                  key={idx}
                  onClick={() => setSemanticQuery(q)}
                  className="px-2.5 py-0.5 rounded-full bg-[#F8FAFC] hover:bg-[#F5F3FF] text-[#475569] hover:text-[#4C1D95] border border-[#E2E8F0] hover:border-[#DDD6FE] font-mono transition-all text-[10px] font-medium"
                >
                  "{q}"
                </button>
              ))}
            </div>
          </div>
        </Card>
      )}

      {/* Empty State when no items yet and not collecting */}
      {items.length === 0 && !isCollecting && !loadingItems && !isSemanticActive && (
        <Card accentBorder="purple" className="p-12 text-center bg-[#FFFFFF] border-dashed border-[#CBD5E1] shadow-xs">
          <div className="max-w-md mx-auto space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-[#F5F3FF] text-[#4C1D95] border border-[#DDD6FE] flex items-center justify-center mx-auto shadow-xs">
              <Sparkles className="w-7 h-7" />
            </div>
            <div className="space-y-1">
              <h3 className="text-lg font-bold text-[#0F172A]">No Knowledge Collected Yet</h3>
              <p className="text-xs text-[#475569] leading-relaxed">
                Trigger DiscoveryOS's automated pipeline to ingest relevant peer-reviewed papers from Semantic Scholar/OpenAlex and patent filings from USPTO/PatentsView for this idea.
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
          {/* Tab Navigation */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-1 border-b border-[#EDE9FE]">
            {/* Tab Buttons */}
            <div className="flex items-center gap-2">
              <button
                onClick={() => setActiveTab("papers")}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
                  activeTab === "papers"
                    ? "bg-[#4C1D95] text-white shadow-xs"
                    : "bg-[#FFFFFF] text-[#475569] hover:text-[#0F172A] border border-[#E2E8F0]"
                }`}
              >
                <BookOpen className="w-4 h-4" />
                <span>Academic Papers</span>
                <span
                  className={`text-[10px] font-mono px-1.5 py-0.2 rounded-full ${
                    activeTab === "papers" ? "bg-white/20 text-white" : "bg-[#F1F5F9] text-[#64748B]"
                  }`}
                >
                  {papers.length}
                </span>
              </button>

              <button
                onClick={() => setActiveTab("patents")}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
                  activeTab === "patents"
                    ? "bg-[#059669] text-white shadow-xs"
                    : "bg-[#FFFFFF] text-[#475569] hover:text-[#0F172A] border border-[#E2E8F0]"
                }`}
              >
                <FileText className="w-4 h-4" />
                <span>Patent Prior Art</span>
                <span
                  className={`text-[10px] font-mono px-1.5 py-0.2 rounded-full ${
                    activeTab === "patents" ? "bg-white/20 text-white" : "bg-[#F1F5F9] text-[#64748B]"
                  }`}
                >
                  {patents.length}
                </span>
              </button>
            </div>

            {isSemanticActive && (
              <span className="text-xs font-mono text-[#4C1D95] flex items-center gap-1.5 font-medium">
                <Sparkles className="w-3.5 h-3.5" />
                Ranked by Vector Cosine Similarity
              </span>
            )}
          </div>

          {/* Items List */}
          {currentList.length === 0 ? (
            <div className="p-8 text-center rounded-2xl bg-[#FFFFFF] border border-[#EDE9FE] text-xs text-[#475569] space-y-1 shadow-xs">
              <p className="font-semibold text-[#0F172A]">No matching items found</p>
              <p className="text-[#64748B]">Try adjusting your query or re-running knowledge collection.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4">
              {currentList.map((item) => {
                const isExpanded = !!expandedAbstracts[item.id];
                const isPaper = item.item_type === "PAPER";
                const meta = item.metadata || {};
                const hasScore = typeof item.similarity_score === "number" && item.similarity_score < 1.0;

                return (
                  <div
                    key={item.id}
                    className={`p-5 rounded-2xl bg-[#FFFFFF] border ${
                      hasScore ? "border-[#DDD6FE] shadow-sm" : "border-[#EDE9FE]"
                    } hover:border-[#4C1D95]/50 transition-all duration-200 shadow-xs group relative overflow-hidden`}
                  >
                    {/* Left edge indicator color */}
                    <div
                      className={`absolute left-0 top-0 bottom-0 w-1.5 ${
                        hasScore
                          ? "bg-gradient-to-b from-[#4C1D95] to-[#3B82F6]"
                          : isPaper
                          ? "bg-[#4C1D95] group-hover:bg-[#3B0764]"
                          : "bg-[#059669] group-hover:bg-[#047857]"
                      }`}
                    />

                    <div className="space-y-3 pl-1.5">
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

                          {/* Semantic Similarity Match Badge */}
                          {hasScore && (
                            <span className="text-[11px] font-mono text-[#3B0764] bg-[#F5F3FF] border border-[#DDD6FE] px-2.5 py-0.5 rounded-full flex items-center gap-1 font-semibold">
                              <Sparkles className="w-3 h-3 text-[#4C1D95]" />
                              {(item.similarity_score! * 100).toFixed(1)}% Match
                            </span>
                          )}

                          {meta.source && (
                            <Badge variant="outline" size="sm" className="font-mono text-[#475569]">
                              {meta.source}
                            </Badge>
                          )}

                          {isPaper && typeof meta.citationCount === "number" && (
                            <span className="text-[11px] font-mono text-[#1D4ED8] bg-[#EFF6FF] border border-[#BFDBFE] px-2 py-0.5 rounded-full flex items-center gap-1 font-medium">
                              <Quote className="w-3 h-3 text-[#2563EB]" />
                              {meta.citationCount} Citations
                            </span>
                          )}

                          {!isPaper && item.doi_or_id && (
                            <span className="text-[11px] font-mono text-[#047857] bg-[#ECFDF5] border border-[#A7F3D0] px-2 py-0.5 rounded-full font-medium">
                              ID: {item.doi_or_id}
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-3 text-xs text-[#64748B] font-mono">
                          {item.published_date && (
                            <span className="flex items-center gap-1">
                              <Calendar className="w-3 h-3 text-[#94A3B8]" />
                              {item.published_date}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Title */}
                      <h4 className="text-base font-bold text-[#0F172A] group-hover:text-[#4C1D95] transition-colors leading-snug">
                        {item.title}
                      </h4>

                      {/* Authors / Inventors */}
                      <div className="flex items-center gap-1.5 text-xs text-[#475569]">
                        <Users className="w-3.5 h-3.5 text-[#94A3B8] flex-shrink-0" />
                        <span className="truncate">{formatAuthors(item.authors)}</span>
                      </div>

                      {/* Abstract / Summary */}
                      {item.abstract && (
                        <div className="space-y-1.5 pt-1">
                          <p
                            className={`text-xs text-[#334155] leading-relaxed ${
                              !isExpanded ? "line-clamp-2" : ""
                            }`}
                          >
                            {item.abstract}
                          </p>
                          {item.abstract.length > 150 && (
                            <button
                              onClick={() => toggleExpandAbstract(item.id)}
                              className="text-[11px] font-mono text-[#4C1D95] hover:text-[#3B0764] flex items-center gap-1 focus:outline-none transition-colors font-semibold"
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
                      <div className="flex items-center justify-between pt-2 border-t border-[#F1F5F9] text-xs">
                        <span className="text-[11px] text-[#64748B] font-mono">
                          {item.doi_or_id ? `Ref: ${item.doi_or_id}` : `Query: ${meta.query || "Domain Search"}`}
                        </span>

                        {item.source_url && (
                          <a
                            href={item.source_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs font-bold text-[#4C1D95] hover:text-[#3B0764] hover:underline transition-colors"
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
