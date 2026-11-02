"use client";

import React, { useState, useEffect, useRef, useCallback, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Search,
  BookOpen,
  GitPullRequestDraft,
  FlaskConical,
  TestTube2,
  Layers,
  ArrowUpRight,
  Sparkles,
  X,
  RefreshCw,
  Zap,
  Tag,
  CornerDownLeft,
  ArrowRight,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { fetchApi } from "@/lib/api";

interface SearchResults {
  projects: Array<{
    id: string;
    title: string;
    description: string;
    workflow_stage: string;
    workflow_stage_display: string;
  }>;
  literature: Array<{
    id: string;
    title: string;
    item_type: string;
    project_id: string;
    project_title: string;
    year: number;
    source: string;
    url: string;
  }>;
  gaps: Array<{
    id: string;
    gap_title: string;
    description: string;
    confidence: string;
    impact_score: number;
    project_id: string;
    project_title: string;
  }>;
  hypotheses: Array<{
    id: string;
    hypothesis_text: string;
    rationale: string;
    testability: string;
    confidence_score: number;
    project_id: string;
    project_title: string;
  }>;
  experiments: Array<{
    id: string;
    methodology: string;
    estimated_risk: string;
    duration_weeks: number;
    project_id: string | null;
    project_title: string;
  }>;
}

// Built-in Scientific, Technological, and DiscoveryOS Domain Concepts Vocabulary
const DOMAIN_CONCEPTS_VOCABULARY = [
  "Physics-Guided Transfer Architecture",
  "Physical Layer Optimization",
  "Photosynthesis Quantum Efficiency",
  "Photolithography Sub-10nm Kinetics",
  "Physicochemical Drug Solubility",
  "Hyperlocal Peer-to-Peer Rental Marketplace",
  "Peer-to-Peer Distributed Consensus",
  "Theoretical Optimization Deficit",
  "Scalability and Low-Power Resource Allocation",
  "Bayesian Falsifiable Hypothesis Generation",
  "In Silico Assay Validation Protocol",
  "ChromaDB Dense Vector Embeddings",
  "Patent Prior-Art FTO Novelty Screening",
  "CRISPR-Cas9 Targeted Base Editing",
  "Solid-State Battery Electrolyte Interface",
  "Reinforcement Learning for Autonomous Robotics",
  "Soil Moisture Distributed Sensor Mesh",
  "Graphene Oxide Nanomaterial Conductance",
  "Epigenetic Methylation Profiling",
  "Microbial Fuel Cell Power Density",
  "OpenAlex Semantic Scholar Citation Graph",
  "Automated Research Dossier Synthesis",
];

// Substring Highlighting Component
function HighlightMatch({ text, query }: { text: string; query: string }) {
  if (!query || !text) return <span>{text}</span>;
  const escaped = query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const parts = text.split(new RegExp(`(${escaped})`, "gi"));
  return (
    <span>
      {parts.map((part, i) =>
        part.toLowerCase() === query.toLowerCase() ? (
          <mark
            key={i}
            className="bg-[#87A96B]/30 text-[#7C3F00] font-bold px-0.5 rounded-sm"
          >
            {part}
          </mark>
        ) : (
          part
        )
      )}
    </span>
  );
}

export function GlobalSearch() {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState<
    "all" | "projects" | "literature" | "gaps" | "hypotheses" | "experiments"
  >("all");
  const [results, setResults] = useState<SearchResults>({
    projects: [],
    literature: [],
    gaps: [],
    hypotheses: [],
    experiments: [],
  });
  const [backendSuggestedTerms, setBackendSuggestedTerms] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isAutoTyping, setIsAutoTyping] = useState(false);
  const [totalMatches, setTotalMatches] = useState(0);

  const inputRef = useRef<HTMLInputElement>(null);
  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);
  const autoTypeTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Search API execution with debounce
  const performSearch = useCallback(async (searchQuery: string) => {
    if (!searchQuery || searchQuery.trim().length < 1) {
      setResults({
        projects: [],
        literature: [],
        gaps: [],
        hypotheses: [],
        experiments: [],
      });
      setBackendSuggestedTerms([]);
      setTotalMatches(0);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    try {
      const res = await fetchApi<{
        query: string;
        total_matches: number;
        suggested_terms?: string[];
        results: SearchResults;
      }>(`/api/search/?q=${encodeURIComponent(searchQuery)}`);

      if (res && res.results) {
        setResults(res.results);
        setTotalMatches(res.total_matches);
        if (res.suggested_terms) {
          setBackendSuggestedTerms(res.suggested_terms);
        }
      }
    } catch (err) {
      console.error("Search failed:", err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Auto-Typing Method: Types out any query character-by-character with smooth typewriter effect
  const autoTypeQuery = useCallback(
    (targetText: string, speedMs: number = 26) => {
      if (autoTypeTimerRef.current) clearInterval(autoTypeTimerRef.current);
      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);

      setIsAutoTyping(true);
      setQuery("");
      let charIndex = 0;

      autoTypeTimerRef.current = setInterval(() => {
        charIndex += 1;
        const currentSlice = targetText.slice(0, charIndex);
        setQuery(currentSlice);

        if (charIndex >= targetText.length) {
          if (autoTypeTimerRef.current) clearInterval(autoTypeTimerRef.current);
          setIsAutoTyping(false);
          performSearch(targetText);
          inputRef.current?.focus();
        }
      }, speedMs);
    },
    [performSearch]
  );

  // Cycle through sample concepts for auto-typing
  const sampleConceptIndexRef = useRef(0);
  const handleTriggerAutoTypeSample = () => {
    const samples = [
      "Physics-Guided Transfer Architecture",
      "Hyperlocal Peer-to-Peer Rental Marketplace",
      "Theoretical Optimization Deficit",
      "Bayesian Falsifiable Hypothesis Generation",
      "Solid-State Battery Electrolyte Interface",
      "Soil Moisture Distributed Sensor Mesh",
      "CRISPR-Cas9 Targeted Base Editing",
    ];
    const picked = samples[sampleConceptIndexRef.current % samples.length];
    sampleConceptIndexRef.current += 1;
    autoTypeQuery(picked);
  };

  // Cleanup auto-typing timer on unmount
  useEffect(() => {
    return () => {
      if (autoTypeTimerRef.current) clearInterval(autoTypeTimerRef.current);
    };
  }, []);

  // Global Ctrl+K / Cmd+K listener
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setIsOpen((prev) => !prev);
      }
      if (e.key === "Escape" && isOpen) {
        setIsOpen(false);
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen]);

  // Focus input on open
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 100);
    } else {
      if (autoTypeTimerRef.current) clearInterval(autoTypeTimerRef.current);
      setIsAutoTyping(false);
      setQuery("");
      setResults({
        projects: [],
        literature: [],
        gaps: [],
        hypotheses: [],
        experiments: [],
      });
      setBackendSuggestedTerms([]);
      setTotalMatches(0);
    }
  }, [isOpen]);

  // Compute related keywords and predictive suggestions
  const relatedSuggestions = useMemo(() => {
    if (!query || query.trim().length === 0) {
      return DOMAIN_CONCEPTS_VOCABULARY.slice(0, 6);
    }

    const qLower = query.toLowerCase().trim();
    const matches: string[] = [];

    // 1. Add backend suggested terms
    backendSuggestedTerms.forEach((t) => {
      if (!matches.some((m) => m.toLowerCase() === t.toLowerCase())) {
        matches.push(t);
      }
    });

    // 2. Add domain concepts matching query
    DOMAIN_CONCEPTS_VOCABULARY.forEach((concept) => {
      if (
        concept.toLowerCase().includes(qLower) &&
        !matches.some((m) => m.toLowerCase() === concept.toLowerCase())
      ) {
        matches.push(concept);
      }
    });

    // 3. Extract phrases from existing results
    results.hypotheses.forEach((h) => {
      const phrases = h.hypothesis_text.replace(/["']/g, "").split(/,|addressing/);
      phrases.forEach((p) => {
        const clean = p.trim();
        if (
          clean.toLowerCase().includes(qLower) &&
          clean.length > 5 &&
          clean.length < 65 &&
          !matches.some((m) => m.toLowerCase() === clean.toLowerCase())
        ) {
          matches.push(clean);
        }
      });
    });

    results.gaps.forEach((g) => {
      if (
        g.gap_title.toLowerCase().includes(qLower) &&
        !matches.some((m) => m.toLowerCase() === g.gap_title.toLowerCase())
      ) {
        matches.push(g.gap_title);
      }
    });

    return matches.slice(0, 6);
  }, [query, backendSuggestedTerms, results]);

  // Top predictive completion candidate
  const topCompletion = useMemo(() => {
    if (!query || query.trim().length < 2) return null;
    const qLower = query.toLowerCase();
    const candidate = relatedSuggestions.find((s) =>
      s.toLowerCase().startsWith(qLower)
    );
    return candidate || null;
  }, [query, relatedSuggestions]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setQuery(val);

    if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
    debounceTimerRef.current = setTimeout(() => {
      performSearch(val);
    }, 180);
  };

  const handleSelectSuggestion = (suggestion: string) => {
    autoTypeQuery(suggestion);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Tab" && topCompletion) {
      e.preventDefault();
      autoTypeQuery(topCompletion);
    }
  };

  const handleSelectResult = (url: string) => {
    setIsOpen(false);
    router.push(url);
  };

  const hasAnyResults = totalMatches > 0;

  // Quick Action Navigator based on user intent
  const quickNavigationAction = useMemo(() => {
    const q = query.toLowerCase().trim();
    if (q.includes("hyp") || q.includes("bayesian")) {
      return {
        label: "Jump to Hypotheses Studio (Stage 4)",
        url: "/dashboard/hypotheses",
        icon: FlaskConical,
      };
    }
    if (q.includes("gap") || q.includes("whitespace")) {
      return {
        label: "Jump to Research Gap Explorer (Stage 3)",
        url: "/dashboard/gaps",
        icon: GitPullRequestDraft,
      };
    }
    if (q.includes("know") || q.includes("paper") || q.includes("graph")) {
      return {
        label: "Jump to Knowledge Base & Citation Graph (Stage 2)",
        url: "/dashboard/knowledge",
        icon: BookOpen,
      };
    }
    if (q.includes("exp") || q.includes("protoc") || q.includes("assay")) {
      return {
        label: "Jump to Experiment Protocol Designer (Stage 5)",
        url: "/dashboard/experiments",
        icon: TestTube2,
      };
    }
    if (q.includes("pat") || q.includes("prior") || q.includes("claim")) {
      return {
        label: "Jump to Patent & FTO Screening (Stage 6)",
        url: "/dashboard/patents",
        icon: Sparkles,
      };
    }
    if (q.includes("idea") || q.includes("incept")) {
      return {
        label: "Jump to Idea Generator (Stage 1)",
        url: "/dashboard/ideas",
        icon: Sparkles,
      };
    }
    if (q.includes("adm") || q.includes("governance") || q.includes("backup")) {
      return {
        label: "Jump to Admin Governance Center",
        url: "/dashboard/admin",
        icon: Layers,
      };
    }
    return null;
  }, [query]);

  return (
    <>
      {/* Header Search Trigger Button */}
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="flex items-center justify-between w-64 md:w-80 bg-[#FAF7F2] hover:bg-[#F0EAE0] border border-[#E5DDD0] hover:border-[#D5CABD] rounded-xl px-3.5 py-1.5 text-xs text-[#705742] hover:text-[#3E2C1C] transition-all group shadow-sm cursor-pointer"
        aria-label="Open global search command palette"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <Search className="w-3.5 h-3.5 text-[#8A7360] group-hover:text-[#7C3F00] transition-colors shrink-0" />
          <span className="truncate text-[#705742] group-hover:text-[#3E2C1C]">
            Search keywords, concepts, papers...
          </span>
        </div>
        <kbd className="hidden sm:inline-flex items-center gap-0.5 px-1.5 py-0.5 text-[10px] font-mono font-semibold text-[#705742] bg-[#F0EAE0] border border-[#E5DDD0] rounded shadow-xs">
          ⌘K
        </kbd>
      </button>

      {/* Search Modal Backdrop & Dialog */}
      {isOpen && (
        <div className="fixed inset-0 z-50 bg-[#3E2C1C]/40 backdrop-blur-xs flex items-start justify-center pt-14 sm:pt-20 px-4 animate-fade-in">
          <div className="bg-[#FAF7F2] border border-[#D8CEBF] rounded-3xl w-full max-w-3xl shadow-2xl overflow-hidden animate-scale-in flex flex-col max-h-[85vh]">
            {/* Search Input Bar with Predictive Autocomplete & Auto-Typing Method */}
            <div className="p-4 border-b border-[#E5DDD0] bg-[#F0EAE0] flex items-center gap-3 relative">
              <Search className="w-5 h-5 text-[#7C3F00] shrink-0" />
              <div className="relative flex-1">
                {/* Ghost text inline prediction behind user text */}
                {topCompletion && query && topCompletion.toLowerCase().startsWith(query.toLowerCase()) && (
                  <div className="absolute inset-0 flex items-center text-sm font-medium pointer-events-none select-none z-0">
                    <span className="opacity-0">{query}</span>
                    <span className="text-[#705742]/40 italic font-normal">
                      {topCompletion.slice(query.length)}
                    </span>
                  </div>
                )}

                <input
                  ref={inputRef}
                  type="text"
                  value={query}
                  onChange={handleInputChange}
                  onKeyDown={handleKeyDown}
                  placeholder="Type a prefix or concept (e.g. 'phy', 'peer', 'soil', 'crispr')..."
                  className="w-full bg-transparent text-sm text-[#3E2C1C] placeholder:text-[#8A7360] focus:outline-none font-medium z-10 relative"
                />
              </div>

              {/* Auto-Type Sample Concept Trigger */}
              <button
                type="button"
                onClick={handleTriggerAutoTypeSample}
                className={`hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-mono font-bold border transition-all cursor-pointer ${
                  isAutoTyping
                    ? "bg-[#7C3F00] text-white border-[#7C3F00] animate-pulse shadow-xs"
                    : "bg-[#FAF7F2] hover:bg-[#E5DDD0] text-[#7C3F00] border-[#D8CEBF] shadow-2xs"
                }`}
                title="Automatically type out a discovery research concept with realistic typewriter animation"
              >
                <Zap className="w-3.5 h-3.5" />
                <span>{isAutoTyping ? "Auto-Typing..." : "Auto-Type"}</span>
              </button>

              {isLoading && (
                <RefreshCw className="w-4 h-4 text-[#7C3F00] animate-spin shrink-0" />
              )}

              {query && (
                <button
                  type="button"
                  onClick={() => {
                    if (autoTypeTimerRef.current) clearInterval(autoTypeTimerRef.current);
                    setIsAutoTyping(false);
                    setQuery("");
                    setResults({
                      projects: [],
                      literature: [],
                      gaps: [],
                      hypotheses: [],
                      experiments: [],
                    });
                    setBackendSuggestedTerms([]);
                  }}
                  className="p-1 rounded-lg text-[#705742] hover:text-[#3E2C1C]"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
              <kbd
                onClick={() => setIsOpen(false)}
                className="px-2 py-0.5 text-[10px] font-mono text-[#705742] bg-[#FAF7F2] border border-[#E5DDD0] rounded cursor-pointer hover:text-[#3E2C1C]"
              >
                ESC
              </kbd>
            </div>

            {/* Predictive Related Words & Concepts Strip */}
            {relatedSuggestions.length > 0 && (
              <div className="px-4 py-2.5 bg-[#EAE2D5] border-b border-[#D8CEBF] flex flex-wrap items-center gap-2 text-xs">
                <div className="flex items-center gap-1.5 font-mono text-[11px] font-bold text-[#7C3F00] shrink-0">
                  <Sparkles className="w-3.5 h-3.5 text-[#7C3F00]" />
                  <span>Related Concepts:</span>
                </div>
                <div className="flex flex-wrap items-center gap-1.5 overflow-x-auto">
                  {relatedSuggestions.map((suggestion, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleSelectSuggestion(suggestion)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#FAF7F2] hover:bg-[#F0EAE0] text-[#3E2C1C] hover:text-[#7C3F00] border border-[#D8CEBF] text-[11px] font-medium transition-all shadow-2xs cursor-pointer group"
                      title={`Auto-type and search for "${suggestion}"`}
                    >
                      <Zap className="w-2.5 h-2.5 text-[#7C3F00]/70 group-hover:text-[#7C3F00]" />
                      <HighlightMatch text={suggestion} query={query} />
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Quick Navigation Action Trigger Banner */}
            {quickNavigationAction && (
              <div
                onClick={() => handleSelectResult(quickNavigationAction.url)}
                className="px-4 py-2 bg-[#EAF2E4] hover:bg-[#DCEBD4] border-b border-[#C5DCB8] flex items-center justify-between cursor-pointer transition-colors"
              >
                <div className="flex items-center gap-2 text-xs font-semibold text-[#435934]">
                  <Zap className="w-3.5 h-3.5 text-[#6B8E4E]" />
                  <span>Quick Action:</span>
                  <span className="font-bold text-[#3E2C1C]">
                    {quickNavigationAction.label}
                  </span>
                </div>
                <div className="flex items-center gap-1 text-[11px] font-mono text-[#6B8E4E] font-bold">
                  <span>Press to Jump</span>
                  <ArrowRight className="w-3 h-3" />
                </div>
              </div>
            )}

            {/* Category Filter Pills */}
            <div className="flex items-center gap-1.5 px-4 py-2 border-b border-[#E5DDD0] bg-[#F0EAE0]/60 overflow-x-auto text-xs">
              {[
                { id: "all", label: `All (${totalMatches})` },
                { id: "projects", label: `Projects (${results.projects.length})` },
                { id: "literature", label: `Literature (${results.literature.length})` },
                { id: "gaps", label: `Gaps (${results.gaps.length})` },
                { id: "hypotheses", label: `Hypotheses (${results.hypotheses.length})` },
                { id: "experiments", label: `Protocols (${results.experiments.length})` },
              ].map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setActiveCategory(cat.id as any)}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                    activeCategory === cat.id
                      ? "bg-[#7C3F00] text-[#FAF7F2] shadow-sm"
                      : "text-[#705742] hover:text-[#3E2C1C] hover:bg-[#E5DDD0]"
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            {/* Search Results List with Highlighting */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-[#FAF7F2]">
              {!query ? (
                <div className="py-10 text-center text-[#8A7360] space-y-3">
                  <Sparkles className="w-8 h-8 text-[#7C3F00] mx-auto opacity-70" />
                  <div className="space-y-1">
                    <p className="text-xs font-bold text-[#3E2C1C]">
                      Intelligent Predictive Search & Auto-Typing Method Active
                    </p>
                    <p className="text-[11px] text-[#705742]">
                      Click any topic below to watch the system auto-type and explore scientific hypotheses:
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center justify-center gap-2 max-w-lg mx-auto pt-2">
                    {[
                      "Physics-Guided Transfer Architecture",
                      "Hyperlocal Peer-to-Peer Rental Marketplace",
                      "Solid-State Battery Electrolyte",
                      "CRISPR-Cas9 Base Editing",
                      "Soil Moisture Distributed Mesh",
                    ].map((term) => (
                      <button
                        key={term}
                        type="button"
                        onClick={() => autoTypeQuery(term)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#F0EAE0] hover:bg-[#E5DDD0] text-xs font-medium text-[#7C3F00] border border-[#D8CEBF] transition-all shadow-2xs hover:scale-[1.02] cursor-pointer"
                        title="Click to trigger smooth auto-typing"
                      >
                        <Zap className="w-3 h-3 text-[#7C3F00]" />
                        <span>{term}</span>
                      </button>
                    ))}
                  </div>
                </div>
              ) : isLoading ? (
                <div className="py-12 text-center space-y-2">
                  <RefreshCw className="w-6 h-6 text-[#7C3F00] animate-spin mx-auto" />
                  <p className="text-xs text-[#705742]">
                    Querying DiscoveryOS knowledge mesh and related concepts...
                  </p>
                </div>
              ) : !hasAnyResults ? (
                <div className="py-12 text-center text-[#8A7360] space-y-3">
                  <p className="text-xs font-semibold text-[#705742]">
                    No database records found matching &ldquo;{query}&rdquo;
                  </p>
                  {relatedSuggestions.length > 0 && (
                    <div className="space-y-1.5">
                      <p className="text-[11px] text-[#705742]">
                        Try exploring one of these related research concepts:
                      </p>
                      <div className="flex flex-wrap items-center justify-center gap-1.5 pt-1">
                        {relatedSuggestions.map((s, i) => (
                          <button
                            key={i}
                            type="button"
                            onClick={() => autoTypeQuery(s)}
                            className="px-2.5 py-1 rounded-lg bg-[#F0EAE0] hover:bg-[#E5DDD0] text-xs font-medium text-[#7C3F00] border border-[#D8CEBF] cursor-pointer"
                          >
                            {s}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-4">
                  {/* 1. Projects */}
                  {(activeCategory === "all" || activeCategory === "projects") &&
                    results.projects.length > 0 && (
                      <div className="space-y-2">
                        <h4 className="text-[10px] font-bold uppercase tracking-wider text-[#7C3F00] font-mono flex items-center gap-1.5">
                          <Layers className="w-3.5 h-3.5 text-[#7C3F00]" />
                          <span>Research Dossiers ({results.projects.length})</span>
                        </h4>
                        <div className="space-y-1.5">
                          {results.projects.map((p) => (
                            <div
                              key={p.id}
                              onClick={() =>
                                handleSelectResult(`/dashboard/projects/${p.id}`)
                              }
                              className="p-3 rounded-2xl bg-[#F0EAE0] hover:bg-[#E8E0D2] border border-[#E5DDD0] hover:border-[#7C3F00]/40 transition-colors flex items-center justify-between group cursor-pointer shadow-2xs"
                            >
                              <div className="space-y-1 min-w-0 pr-2">
                                <div className="flex items-center gap-2">
                                  <h5 className="text-xs font-bold text-[#3E2C1C] group-hover:text-[#7C3F00] transition-colors truncate">
                                    <HighlightMatch text={p.title} query={query} />
                                  </h5>
                                  <Badge variant="secondary" size="sm">
                                    {p.workflow_stage_display}
                                  </Badge>
                                </div>
                                {p.description && (
                                  <p className="text-[11px] text-[#705742] truncate">
                                    <HighlightMatch text={p.description} query={query} />
                                  </p>
                                )}
                              </div>
                              <ArrowUpRight className="w-4 h-4 text-[#8A7360] group-hover:text-[#7C3F00] shrink-0" />
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                  {/* 2. Literature */}
                  {(activeCategory === "all" || activeCategory === "literature") &&
                    results.literature.length > 0 && (
                      <div className="space-y-2">
                        <h4 className="text-[10px] font-bold uppercase tracking-wider text-[#87A96B] font-mono flex items-center gap-1.5">
                          <BookOpen className="w-3.5 h-3.5 text-[#87A96B]" />
                          <span>Knowledge Items & Papers ({results.literature.length})</span>
                        </h4>
                        <div className="space-y-1.5">
                          {results.literature.map((it) => (
                            <div
                              key={it.id}
                              onClick={() =>
                                handleSelectResult(`/dashboard/projects/${it.project_id}`)
                              }
                              className="p-3 rounded-2xl bg-[#F0EAE0] hover:bg-[#E8E0D2] border border-[#E5DDD0] hover:border-[#87A96B]/40 transition-colors flex items-center justify-between group cursor-pointer shadow-2xs"
                            >
                              <div className="space-y-1 min-w-0 pr-2">
                                <div className="flex items-center gap-2">
                                  <h5 className="text-xs font-semibold text-[#3E2C1C] group-hover:text-[#7C3F00] transition-colors truncate">
                                    <HighlightMatch text={it.title} query={query} />
                                  </h5>
                                  <span className="px-1.5 py-0.2 rounded text-[9px] font-mono bg-[#EBF3E7] text-[#435934] border border-[#87A96B]/50">
                                    {it.item_type}
                                  </span>
                                </div>
                                <p className="text-[10px] text-[#705742] font-mono truncate">
                                  Project: {it.project_title} • {it.source} (
                                  {it.year || "Recent"})
                                </p>
                              </div>
                              <ArrowUpRight className="w-4 h-4 text-[#8A7360] group-hover:text-[#87A96B] shrink-0" />
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                  {/* 3. Research Gaps */}
                  {(activeCategory === "all" || activeCategory === "gaps") &&
                    results.gaps.length > 0 && (
                      <div className="space-y-2">
                        <h4 className="text-[10px] font-bold uppercase tracking-wider text-[#B3541E] font-mono flex items-center gap-1.5">
                          <GitPullRequestDraft className="w-3.5 h-3.5 text-[#B3541E]" />
                          <span>Identified Research Gaps ({results.gaps.length})</span>
                        </h4>
                        <div className="space-y-1.5">
                          {results.gaps.map((g) => (
                            <div
                              key={g.id}
                              onClick={() =>
                                handleSelectResult(`/dashboard/projects/${g.project_id}`)
                              }
                              className="p-3 rounded-2xl bg-[#F0EAE0] hover:bg-[#E8E0D2] border border-[#E5DDD0] hover:border-[#B3541E]/40 transition-colors flex items-center justify-between group cursor-pointer shadow-2xs"
                            >
                              <div className="space-y-1 min-w-0 pr-2">
                                <div className="flex items-center gap-2">
                                  <h5 className="text-xs font-semibold text-[#3E2C1C] group-hover:text-[#B3541E] transition-colors truncate">
                                    <HighlightMatch text={g.gap_title} query={query} />
                                  </h5>
                                  <span className="px-1.5 py-0.2 rounded text-[9px] font-mono bg-[#FAFEF9] text-[#78330C] border border-[#B3541E]/40">
                                    Impact: {g.impact_score}/10
                                  </span>
                                </div>
                                <p className="text-[11px] text-[#705742] truncate">
                                  <HighlightMatch text={g.description} query={query} />
                                </p>
                              </div>
                              <ArrowUpRight className="w-4 h-4 text-[#8A7360] group-hover:text-[#B3541E] shrink-0" />
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                  {/* 4. Hypotheses */}
                  {(activeCategory === "all" || activeCategory === "hypotheses") &&
                    results.hypotheses.length > 0 && (
                      <div className="space-y-2">
                        <h4 className="text-[10px] font-bold uppercase tracking-wider text-[#7C3F00] font-mono flex items-center gap-1.5">
                          <FlaskConical className="w-3.5 h-3.5 text-[#7C3F00]" />
                          <span>Bayesian Hypotheses ({results.hypotheses.length})</span>
                        </h4>
                        <div className="space-y-1.5">
                          {results.hypotheses.map((h) => (
                            <div
                              key={h.id}
                              onClick={() =>
                                handleSelectResult(`/dashboard/projects/${h.project_id}`)
                              }
                              className="p-3.5 rounded-2xl bg-[#F0EAE0] hover:bg-[#E8E0D2] border border-[#E5DDD0] hover:border-[#7C3F00]/40 transition-colors flex items-center justify-between group cursor-pointer shadow-2xs"
                            >
                              <div className="space-y-1 min-w-0 pr-2">
                                <h5 className="text-xs font-semibold text-[#3E2C1C] group-hover:text-[#7C3F00] transition-colors line-clamp-2">
                                  &ldquo;
                                  <HighlightMatch
                                    text={h.hypothesis_text}
                                    query={query}
                                  />
                                  &rdquo;
                                </h5>
                                <p className="text-[10px] text-[#705742] font-mono truncate">
                                  Testability: {h.testability} • Confidence:{" "}
                                  {h.confidence_score}/10 • Project: {h.project_title}
                                </p>
                              </div>
                              <ArrowUpRight className="w-4 h-4 text-[#8A7360] group-hover:text-[#7C3F00] shrink-0" />
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                  {/* 5. Experiments */}
                  {(activeCategory === "all" || activeCategory === "experiments") &&
                    results.experiments.length > 0 && (
                      <div className="space-y-2">
                        <h4 className="text-[10px] font-bold uppercase tracking-wider text-[#6B8E4E] font-mono flex items-center gap-1.5">
                          <TestTube2 className="w-3.5 h-3.5 text-[#6B8E4E]" />
                          <span>Experiment Protocols ({results.experiments.length})</span>
                        </h4>
                        <div className="space-y-1.5">
                          {results.experiments.map((e) => (
                            <div
                              key={e.id}
                              onClick={() =>
                                e.project_id &&
                                handleSelectResult(
                                  `/dashboard/projects/${e.project_id}`
                                )
                              }
                              className="p-3 rounded-2xl bg-[#F0EAE0] hover:bg-[#E8E0D2] border border-[#E5DDD0] hover:border-[#6B8E4E]/40 transition-colors flex items-center justify-between group cursor-pointer shadow-2xs"
                            >
                              <div className="space-y-1 min-w-0 pr-2">
                                <h5 className="text-xs font-semibold text-[#3E2C1C] group-hover:text-[#6B8E4E] transition-colors line-clamp-1">
                                  <HighlightMatch
                                    text={e.methodology || "Protocol Design"}
                                    query={query}
                                  />
                                </h5>
                                <p className="text-[10px] text-[#705742] font-mono truncate">
                                  Duration: {e.duration_weeks} wks • Risk:{" "}
                                  {e.estimated_risk} • {e.project_title}
                                </p>
                              </div>
                              <ArrowUpRight className="w-4 h-4 text-[#8A7360] group-hover:text-[#6B8E4E] shrink-0" />
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="p-3 border-t border-[#E5DDD0] bg-[#F0EAE0] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#705742] font-mono">
              <div className="flex items-center gap-2">
                <span>
                  Press <kbd className="px-1.5 py-0.5 bg-[#FAF7F2] border border-[#E5DDD0] rounded text-[#3E2C1C]">ESC</kbd> to close
                </span>
                {topCompletion && (
                  <span className="hidden sm:inline text-[#7C3F00]">
                    • Press <kbd className="px-1.5 py-0.5 bg-[#FAF7F2] border border-[#D8CEBF] rounded font-bold">Tab</kbd> to auto-type
                  </span>
                )}
              </div>
              <span>
                Total hits: <strong className="text-[#3E2C1C]">{totalMatches}</strong>
              </span>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
