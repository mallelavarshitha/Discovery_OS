"use client";

import React, { useState, useEffect, useRef, useCallback, useMemo } from "react";
import {
  Terminal,
  BookOpen,
  Database,
  Brain,
  Sparkles,
  TestTube2,
  FileCheck2,
  Award,
  ChevronDown,
  ChevronUp,
  RotateCw,
  Search,
  CheckCircle2,
  Layers,
  Filter,
  Maximize2,
  Minimize2,
  Zap,
  LayoutList,
  Table2,
  ArrowRight,
  Clock,
  Activity,
  Code2,
  Copy,
  Check,
  Tag,
  AlertTriangle,
  AlertCircle,
  Info,
  Play,
  Pause,
  SkipBack,
  SkipForward,
  ChevronLeft,
  ChevronRight,
  SlidersHorizontal,
  ArrowUpDown,
  Download,
  FolderGit2,
  FileText,
  ChevronsUpDown,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { API_BASE_URL, fetchApi } from "@/lib/api";
import { getAccessToken } from "@/lib/cookies";

export interface AgentActivityEvent {
  id: string;
  project_id: string;
  agent_name: string;
  agent_display: string;
  status: string;
  status_display: string;
  message: string;
  level: "INFO" | "SUCCESS" | "WARNING" | "ERROR";
  step_number: number;
  metadata: Record<string, any>;
  created_at: string;
}

interface AgentActivityConsoleProps {
  projectId: string;
  className?: string;
  initialCollapsed?: boolean;
}

const AGENT_CONFIGS: Record<
  string,
  {
    name: string;
    role: string;
    icon: React.ElementType;
    badgeBg: string;
    textColor: string;
    borderColor: string;
    stageIndex: number;
    stageName: string;
  }
> = {
  KNOWLEDGE_COLLECTOR: {
    name: "Knowledge Collector",
    role: "Literature & Patent Harvester",
    icon: BookOpen,
    badgeBg: "bg-[#ECFDF5]",
    textColor: "text-[#047857]",
    borderColor: "border-[#A7F3D0]",
    stageIndex: 2,
    stageName: "Stage 2: Knowledge Ingestion",
  },
  CHROMA_VECTOR: {
    name: "Chroma Vector",
    role: "Dense Embeddings & Vector Index",
    icon: Database,
    badgeBg: "bg-[#F3EBD9]",
    textColor: "text-[#6E4928]",
    borderColor: "border-[#D7CEBD]",
    stageIndex: 2,
    stageName: "Stage 2: Knowledge Ingestion",
  },
  GAP_REASONING: {
    name: "Gap Reasoning",
    role: "Literature Whitespace Analyzer",
    icon: Brain,
    badgeBg: "bg-[#FFF1F2]",
    textColor: "text-[#BE123C]",
    borderColor: "border-[#FECDD3]",
    stageIndex: 3,
    stageName: "Stage 3: Research Gap Analysis",
  },
  BAYESIAN_HYPOTHESIS: {
    name: "Bayesian Hypothesis",
    role: "Falsifiable Proposition Generator",
    icon: Sparkles,
    badgeBg: "bg-[#F3EBD9]",
    textColor: "text-[#6E4928]",
    borderColor: "border-[#D7CEBD]",
    stageIndex: 4,
    stageName: "Stage 4: Hypothesis Formulation",
  },
  PROTOCOL_ARCHITECT: {
    name: "Protocol Architect",
    role: "In Silico & Assay Protocol Designer",
    icon: TestTube2,
    badgeBg: "bg-[#ECFDF5]",
    textColor: "text-[#047857]",
    borderColor: "border-[#A7F3D0]",
    stageIndex: 5,
    stageName: "Stage 5: Experiment Design",
  },
  PRIOR_ART_EXAMINER: {
    name: "Prior-Art Examiner",
    role: "Patent Claim & FTO Evaluator",
    icon: FileCheck2,
    badgeBg: "bg-[#FFFBEB]",
    textColor: "text-[#B45309]",
    borderColor: "border-[#FDE68A]",
    stageIndex: 6,
    stageName: "Stage 6: Patent & Prior Art Check",
  },
  DOSSIER_COMPILER: {
    name: "Dossier Compiler",
    role: "Executive Research Brief Synthesizer",
    icon: Award,
    badgeBg: "bg-[#F3EBD9]",
    textColor: "text-[#6E4928]",
    borderColor: "border-[#D7CEBD]",
    stageIndex: 7,
    stageName: "Stage 7: Dossier Compilation",
  },
};

interface ParsedMessage {
  prefixAction: string;
  deliverable?: string;
  handoffTarget?: string;
}

function parseAgentMessage(msg: string): ParsedMessage {
  if (!msg) return { prefixAction: "" };

  let prefixAction = msg;
  let deliverable: string | undefined;
  let handoffTarget: string | undefined;

  const handoffMatch = msg.match(/handoff to ([^.]+)/i);
  if (handoffMatch) {
    handoffTarget = handoffMatch[1].trim();
  }

  const quoteMatch = msg.match(/['"]([^'"]+)['"]/);
  if (quoteMatch) {
    deliverable = quoteMatch[1].trim();
    const colonIdx = msg.indexOf(":");
    if (colonIdx > 0) {
      prefixAction = msg.substring(0, colonIdx).trim();
    }
  }

  return { prefixAction, deliverable, handoffTarget };
}

export function AgentActivityConsole({
  projectId,
  className = "",
  initialCollapsed = false,
}: AgentActivityConsoleProps) {
  const [events, setEvents] = useState<AgentActivityEvent[]>([]);
  const [isCollapsed, setIsCollapsed] = useState(initialCollapsed);
  const [isConnected, setIsConnected] = useState(false);
  const [autoScroll, setAutoScroll] = useState(false);
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");
  const [selectedAgentFilter, setSelectedAgentFilter] = useState<string>("ALL");
  const [selectedLevelFilter, setSelectedLevelFilter] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [expandedMetadataId, setExpandedMetadataId] = useState<string | null>(null);
  const [showRawJsonId, setShowRawJsonId] = useState<string | null>(null);
  const [isExpandedHeight, setIsExpandedHeight] = useState(false);
  const [viewFormat, setViewFormat] = useState<"cards" | "stepper" | "stages" | "table" | "terminal">("cards");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copiedTerminal, setCopiedTerminal] = useState(false);

  // Time-travel / Interactive Stepper Playback State
  const [stepperIndex, setStepperIndex] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(2000); // 2s per step

  // Expanded state for stages accordion
  const [expandedStages, setExpandedStages] = useState<Record<string, boolean>>({
    "Stage 2: Knowledge Ingestion": true,
    "Stage 3: Research Gap Analysis": true,
    "Stage 4: Hypothesis Formulation": true,
    "Stage 5: Experiment Design": true,
    "Stage 6: Patent & Prior Art Check": true,
    "Stage 7: Dossier Compilation": true,
  });

  const terminalEndRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const eventSourceRef = useRef<EventSource | null>(null);
  const playbackTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Fetch all historical events
  const fetchHistoricalEvents = useCallback(async () => {
    if (!projectId) return;
    try {
      const data = await fetchApi<AgentActivityEvent[]>(
        `/api/projects/${projectId}/agent-activity/`
      );
      if (Array.isArray(data)) {
        setEvents(data);
        // Ensure stepper index is within range
        if (data.length > 0) {
          setStepperIndex((prev) => Math.min(prev, data.length - 1));
        }
      }
    } catch (err) {
      console.warn("[AgentActivity] Could not load initial agent events:", err);
    }
  }, [projectId]);

  // Connect to SSE stream
  useEffect(() => {
    if (!projectId) return;

    fetchHistoricalEvents();

    const token = getAccessToken();
    const streamUrl = `${API_BASE_URL}/api/projects/${projectId}/agent-stream/${
      token ? `?auth_token=${encodeURIComponent(token)}` : ""
    }`;

    let es: EventSource | null = null;
    let pollInterval: NodeJS.Timeout | null = null;

    try {
      es = new EventSource(streamUrl);
      eventSourceRef.current = es;

      es.onopen = () => {
        setIsConnected(true);
      };

      es.onmessage = (e) => {
        try {
          if (e.data && e.data.trim() !== ": ping") {
            const parsed: AgentActivityEvent = JSON.parse(e.data);
            setEvents((prev) => {
              if (prev.some((item) => item.id === parsed.id)) {
                return prev.map((item) => (item.id === parsed.id ? parsed : item));
              }
              return [...prev, parsed];
            });
          }
        } catch {
          // Heartbeat or malformed frame
        }
      };

      es.onerror = () => {
        setIsConnected(false);
        if (es) {
          es.close();
        }
      };
    } catch (err) {
      console.warn("[AgentActivity] SSE connection failed, falling back to polling:", err);
      setIsConnected(false);
    }

    pollInterval = setInterval(() => {
      fetchHistoricalEvents();
    }, 5000);

    return () => {
      if (eventSourceRef.current) {
        eventSourceRef.current.close();
      }
      if (pollInterval) {
        clearInterval(pollInterval);
      }
    };
  }, [projectId, fetchHistoricalEvents]);

  // Auto-scroll logic
  useEffect(() => {
    if (autoScroll && containerRef.current) {
      containerRef.current.scrollTop = containerRef.current.scrollHeight;
    }
  }, [events, autoScroll, isCollapsed, viewFormat]);

  // Playback timer for interactive stepper
  useEffect(() => {
    if (isPlaying && events.length > 0) {
      playbackTimerRef.current = setInterval(() => {
        setStepperIndex((prev) => {
          if (prev >= events.length - 1) {
            setIsPlaying(false);
            return prev;
          }
          return prev + 1;
        });
      }, playbackSpeed);
    } else {
      if (playbackTimerRef.current) {
        clearInterval(playbackTimerRef.current);
      }
    }
    return () => {
      if (playbackTimerRef.current) {
        clearInterval(playbackTimerRef.current);
      }
    };
  }, [isPlaying, events.length, playbackSpeed]);

  // Scroll to Step 1 smoothly
  const scrollToStep1 = () => {
    if (containerRef.current) {
      containerRef.current.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  // Scroll to Latest Step
  const scrollToLatest = () => {
    if (containerRef.current) {
      containerRef.current.scrollTo({
        top: containerRef.current.scrollHeight,
        behavior: "smooth",
      });
    }
  };

  // Copy JSON metadata
  const handleCopyMetadata = (id: string, metadata: any) => {
    navigator.clipboard.writeText(JSON.stringify(metadata, null, 2));
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  // Copy all raw terminal logs
  const handleCopyTerminal = () => {
    if (events.length === 0) return;
    const text = events
      .map(
        (e, i) =>
          `[${String(i + 1).padStart(2, "0")}] [${new Date(e.created_at).toLocaleTimeString()}] [${e.agent_name}] [${e.level}] ${e.message}`
      )
      .join("\n");
    navigator.clipboard.writeText(text);
    setCopiedTerminal(true);
    setTimeout(() => setCopiedTerminal(false), 2000);
  };

  // Export structured activity log as Markdown
  const handleExportMarkdown = () => {
    if (events.length === 0) return;
    const lines = [
      `# DiscoveryOS Autonomous Agent Activity Audit Log`,
      `Project ID: ${projectId}`,
      `Export Date: ${new Date().toLocaleString()}`,
      `Total Executed Steps: ${events.length}`,
      `\n---\n`,
    ];

    events.forEach((e, idx) => {
      lines.push(`### Step ${idx + 1}: ${e.agent_name} [${e.level}]`);
      lines.push(`- **Time**: ${new Date(e.created_at).toLocaleTimeString()}`);
      lines.push(`- **Status**: ${e.status}`);
      lines.push(`- **Action**: ${e.message}`);
      if (e.metadata && Object.keys(e.metadata).length > 0) {
        lines.push(`- **Payload**: \`\`\`json\n${JSON.stringify(e.metadata, null, 2)}\n\`\`\``);
      }
      lines.push(`\n`);
    });

    const blob = new Blob([lines.join("\n")], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `DiscoveryOS_Agent_Audit_Log_Project_${projectId.slice(0, 8)}.md`;
    document.body.appendChild(a);
    a.click();
    URL.revokeObjectURL(url);
    document.body.removeChild(a);
  };

  // Listen to Global Automation Keyboard events
  useEffect(() => {
    function handleAutomation(e: Event) {
      const customEvent = e as CustomEvent<{ action: string; payload: any }>;
      if (!customEvent.detail) return;
      const { action } = customEvent.detail;

      if (action === "console:step1") {
        setIsCollapsed(false);
        scrollToStep1();
        setStepperIndex(0);
        setIsPlaying(false);
      } else if (action === "console:prev") {
        setIsCollapsed(false);
        setStepperIndex((prev) => Math.max(0, prev - 1));
        setIsPlaying(false);
      } else if (action === "console:next") {
        setIsCollapsed(false);
        setStepperIndex((prev) => Math.min(events.length - 1, prev + 1));
        setIsPlaying(false);
      } else if (action === "console:playpause") {
        setIsCollapsed(false);
        if (viewFormat !== "stepper") {
          setViewFormat("stepper");
        }
        setIsPlaying((prev) => !prev);
      } else if (action === "console:view_cards") {
        setIsCollapsed(false);
        setViewFormat("cards");
      } else if (action === "console:view_stepper") {
        setIsCollapsed(false);
        setViewFormat("stepper");
      } else if (action === "console:view_stages") {
        setIsCollapsed(false);
        setViewFormat("stages");
      } else if (action === "console:view_table") {
        setIsCollapsed(false);
        setViewFormat("table");
      } else if (action === "console:export_log") {
        handleExportMarkdown();
      }
    }

    window.addEventListener("discoveryos:automation", handleAutomation);
    return () => window.removeEventListener("discoveryos:automation", handleAutomation);
  }, [events.length, viewFormat, handleExportMarkdown]);

  // Filter & Sort events
  const filteredEvents = useMemo(() => {
    const list = events.filter((evt) => {
      const matchesAgent =
        selectedAgentFilter === "ALL" || evt.agent_name === selectedAgentFilter;
      const matchesLevel =
        selectedLevelFilter === "ALL" ||
        (selectedLevelFilter === "SUCCESS" && evt.level === "SUCCESS") ||
        (selectedLevelFilter === "INFO" && evt.level === "INFO") ||
        (selectedLevelFilter === "ALERT" && (evt.level === "WARNING" || evt.level === "ERROR"));
      const matchesQuery =
        searchQuery === "" ||
        evt.message.toLowerCase().includes(searchQuery.toLowerCase()) ||
        evt.agent_name.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesAgent && matchesLevel && matchesQuery;
    });

    if (sortOrder === "desc") {
      return [...list].reverse();
    }
    return list;
  }, [events, selectedAgentFilter, selectedLevelFilter, searchQuery, sortOrder]);

  // Group events by pipeline stage
  const stageGroupedEvents = useMemo(() => {
    const groups: Record<string, { stageName: string; stageIndex: number; events: AgentActivityEvent[] }> = {};

    events.forEach((evt) => {
      const config = AGENT_CONFIGS[evt.agent_name];
      const stageName = config?.stageName || "General Pipeline Activity";
      const stageIndex = config?.stageIndex || 1;

      if (!groups[stageName]) {
        groups[stageName] = { stageName, stageIndex, events: [] };
      }
      groups[stageName].events.push(evt);
    });

    return Object.values(groups).sort((a, b) => a.stageIndex - b.stageIndex);
  }, [events]);

  // Status per agent
  const agentStatuses = useMemo(() => {
    return Object.keys(AGENT_CONFIGS).reduce((acc, agentKey) => {
      const agentEvents = events.filter((e) => e.agent_name === agentKey);
      if (agentEvents.length === 0) {
        acc[agentKey] = { status: "IDLE", lastMessage: "Awaiting task dispatch", count: 0 };
      } else {
        const last = agentEvents[agentEvents.length - 1];
        acc[agentKey] = {
          status: last.status,
          lastMessage: last.message,
          level: last.level,
          count: agentEvents.length,
        };
      }
      return acc;
    }, {} as Record<string, { status: string; lastMessage: string; level?: string; count: number }>);
  }, [events]);

  const toggleStage = (stageName: string) => {
    setExpandedStages((prev) => ({
      ...prev,
      [stageName]: !prev[stageName],
    }));
  };

  const toggleAllStages = () => {
    const allExpanded = Object.values(expandedStages).every(Boolean);
    const updated: Record<string, boolean> = {};
    stageGroupedEvents.forEach((s) => {
      updated[s.stageName] = !allExpanded;
    });
    setExpandedStages(updated);
  };

  const activeStepperEvent = events[stepperIndex] || events[0];

  return (
    <div
      className={`rounded-2xl border border-[#E5D6BD] bg-[#FFFFFF] shadow-sm overflow-hidden transition-all duration-300 ${className}`}
    >
      {/* Header Bar */}
      <div className="px-5 py-4 bg-[#FDF9F0] border-b border-[#E5D6BD] flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="p-2.5 rounded-xl bg-[#F3EBD9] border border-[#D7CEBD] text-[#6E4928] shadow-xs">
            <Activity className="w-5 h-5 text-[#6E4928]" />
          </div>
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h3 className="text-base font-bold text-[#2B1607] tracking-tight">
                Autonomous Multi-Agent Orchestration Mesh
              </h3>
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold border ${
                  isConnected
                    ? "bg-[#ECFDF5] text-[#10B981] border-[#A7F3D0]"
                    : "bg-[#F3EBD9] text-[#6E4928] border-[#D7CEBD]"
                }`}
              >
                <span
                  className={`w-2 h-2 rounded-full ${
                    isConnected ? "bg-[#10B981] animate-pulse" : "bg-[#A07850]"
                  }`}
                />
                {isConnected ? "LIVE STREAM ACTIVE" : "REST SYNC"}
              </span>
            </div>
            <p className="text-xs text-[#8A6440] mt-0.5">
              Real-time reasoning timeline, stage progression, and execution telemetry across 7 cognitive agents
            </p>
          </div>
        </div>

        {/* Console Controls & View Format Toggle */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Format Switcher: Flow | Player | Stages | Table | Terminal */}
          <div className="inline-flex items-center p-1 bg-white border border-[#D7CEBD] rounded-xl shadow-xs">
            {[
              { id: "cards", label: "Flow", icon: LayoutList, desc: "Step-by-step reasoning cards" },
              { id: "stepper", label: "Player", icon: Play, desc: "Interactive time-travel stepper" },
              { id: "stages", label: "Stages", icon: FolderGit2, desc: "Grouped by DiscoveryOS pipeline stages" },
              { id: "table", label: "Table", icon: Table2, desc: "Tabular audit trail" },
              { id: "terminal", label: "Terminal", icon: Terminal, desc: "Raw monospace log stream" },
            ].map((tab) => {
              const Icon = tab.icon;
              const isActive = viewFormat === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setViewFormat(tab.id as any);
                    if (tab.id === "stepper") setIsPlaying(false);
                  }}
                  className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer select-none ${
                    isActive
                      ? "bg-[#381E0B] text-white font-bold shadow-xs"
                      : "text-[#6E4928] hover:text-[#2B1607] hover:bg-[#F3EBD9]"
                  }`}
                  title={tab.desc}
                >
                  <Icon className={`w-3.5 h-3.5 ${isActive ? "text-white" : "text-[#8A6440]"}`} />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Secondary Action Buttons */}
          <Button
            variant="outline"
            size="sm"
            onClick={handleExportMarkdown}
            className="h-8 px-2.5 text-xs text-[#381E0B] border-[#D7CEBD] bg-white hover:bg-[#F3EBD9] flex items-center gap-1.5 font-medium shadow-2xs"
            title="Download Full Markdown Audit Log"
          >
            <Download className="w-3.5 h-3.5 text-[#6E4928]" />
            <span className="hidden md:inline">Export</span>
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={fetchHistoricalEvents}
            className="h-8 w-8 p-0 text-[#6E4928] hover:text-[#2B1607] bg-white hover:bg-[#F3EBD9] border-[#D7CEBD] shadow-2xs"
            title="Refresh logs"
          >
            <RotateCw className="w-3.5 h-3.5" />
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsExpandedHeight((prev) => !prev)}
            className="h-8 w-8 p-0 text-[#6E4928] hover:text-[#2B1607] bg-white hover:bg-[#F3EBD9] border-[#D7CEBD] shadow-2xs hidden sm:flex"
            title={isExpandedHeight ? "Compact height" : "Expand console height"}
          >
            {isExpandedHeight ? (
              <Minimize2 className="w-3.5 h-3.5" />
            ) : (
              <Maximize2 className="w-3.5 h-3.5" />
            )}
          </Button>

          <Button
            variant="secondary"
            size="sm"
            onClick={() => setIsCollapsed((prev) => !prev)}
            className="h-8 px-3 text-xs text-[#381E0B] border-[#D7CEBD] bg-white hover:bg-[#F3EBD9] flex items-center gap-1.5 font-medium shadow-2xs"
          >
            <span>{isCollapsed ? "Expand Console" : "Collapse"}</span>
            {isCollapsed ? (
              <ChevronDown className="w-3.5 h-3.5 text-[#6E4928]" />
            ) : (
              <ChevronUp className="w-3.5 h-3.5 text-[#6E4928]" />
            )}
          </Button>
        </div>
      </div>

      {!isCollapsed && (
        <div className="divide-y divide-[#E5D6BD] animate-fade-in">
          {/* Executive Multi-Agent Intelligence Metrics Strip */}
          <div className="px-5 py-3 bg-[#FDF9F0] border-b border-[#E5D6BD] flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white border border-[#D7CEBD] shadow-2xs">
                <Sparkles className="w-3.5 h-3.5 text-[#6E4928]" />
                <span className="text-xs text-[#8A6440]">Total Steps:</span>
                <span className="text-xs font-bold font-mono text-[#2B1607]">{events.length}</span>
              </div>
              
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] shadow-2xs">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#10B981]" />
                <span className="text-xs text-[#047857] font-medium">Milestones:</span>
                <span className="text-xs font-bold font-mono text-[#047857]">
                  {events.filter((e) => e.level === "SUCCESS").length}
                </span>
              </div>

              <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white border border-[#D7CEBD] shadow-2xs">
                <Layers className="w-3.5 h-3.5 text-[#6E4928]" />
                <span className="text-xs text-[#8A6440]">Active Fleet:</span>
                <span className="text-xs font-bold font-mono text-[#6E4928]">
                  {Object.values(agentStatuses).filter((s) => s.count > 0).length} / 7
                </span>
              </div>
            </div>

            {/* Quick Navigation Stepper Jumpers */}
            <div className="flex items-center gap-2 font-mono text-xs">
              <button
                type="button"
                onClick={scrollToStep1}
                className="px-3 py-1.5 rounded-xl bg-white hover:bg-[#F3EBD9] text-[#6E4928] font-bold border border-[#D7CEBD] transition-colors flex items-center gap-1.5 shadow-2xs cursor-pointer"
                title="Scroll immediately to Step 1"
              >
                <SkipBack className="w-3.5 h-3.5 text-[#6E4928]" />
                <span>Jump to Step 1</span>
              </button>

              <button
                type="button"
                onClick={scrollToLatest}
                className="px-3 py-1.5 rounded-xl bg-white hover:bg-[#F3EBD9] text-[#381E0B] font-semibold border border-[#D7CEBD] transition-colors flex items-center gap-1.5 shadow-2xs cursor-pointer"
                title="Scroll to the latest step"
              >
                <span>Latest (Step {events.length})</span>
                <SkipForward className="w-3.5 h-3.5 text-[#6E4928]" />
              </button>
            </div>
          </div>

          {/* Agent Fleet Interactive Status Strip */}
          <div className="p-4 bg-[#FAF6ED] border-b border-[#E5D6BD]">
            <div className="flex items-center justify-between mb-3 font-mono text-xs">
              <div className="flex items-center gap-2 text-xs font-bold text-[#2B1607]">
                <Layers className="w-4 h-4 text-[#6E4928]" />
                <span>Specialized Autonomous Agent Fleet</span>
              </div>
              <span className="text-[11px] text-[#8A6440]">Click any agent card to filter timeline</span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-7 gap-3">
              {Object.entries(AGENT_CONFIGS).map(([key, config]) => {
                const info = agentStatuses[key];
                const IconComp = config.icon;
                const isSelected = selectedAgentFilter === key;
                const isComplete = info.status === "COMPLETED";
                const isWorking = ["HARVESTING", "REASONING", "SYNTHESIZING", "EVALUATING"].includes(
                  info.status
                );

                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() =>
                      setSelectedAgentFilter((prev) => (prev === key ? "ALL" : key))
                    }
                    className={`p-3 rounded-xl border text-left transition-all duration-200 cursor-pointer flex flex-col justify-between ${
                      isSelected
                        ? "bg-[#F3EBD9] border-[#6E4928] shadow-sm ring-2 ring-[#6E4928]/30"
                        : "bg-white border-[#D7CEBD] hover:border-[#6E4928] hover:shadow-xs"
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-1 mb-2">
                        <div
                          className={`p-1.5 rounded-lg border ${config.badgeBg} ${config.borderColor} ${config.textColor}`}
                        >
                          <IconComp className="w-3.5 h-3.5" />
                        </div>
                        <span
                          className={`text-[9px] font-mono font-bold px-1.5 py-0.5 rounded-full ${
                            isComplete
                              ? "bg-[#ECFDF5] text-[#10B981] border border-[#A7F3D0]"
                              : isWorking
                              ? "bg-[#F3EBD9] text-[#6E4928] border border-[#D7CEBD] animate-pulse"
                              : "bg-[#FAF6ED] text-[#8A6440] border border-[#E5D6BD]"
                          }`}
                        >
                          {isComplete ? "DONE" : isWorking ? "ACTIVE" : "READY"}
                        </span>
                      </div>

                      <div className="text-xs font-bold text-[#2B1607] truncate" title={config.name}>
                        {config.name}
                      </div>
                      <div className="text-[10px] text-[#8A6440] line-clamp-1 mt-0.5" title={config.role}>
                        {config.role}
                      </div>
                    </div>

                    <div className="text-[10px] font-mono text-[#8A6440] mt-2.5 pt-2 border-t border-[#E5D6BD] flex items-center justify-between">
                      <span className="font-semibold text-[#6E4928]">{info.count} logs</span>
                      {info.count > 0 && <CheckCircle2 className="w-3 h-3 text-[#10B981]" />}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Filter, Search & Sorting Controls Bar */}
          <div className="px-5 py-3 bg-[#FDF9F0] flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#E5D6BD]">
            {/* Left: Agent & Level Filters */}
            <div className="flex items-center gap-2 flex-wrap">
              <div className="flex items-center gap-1.5 text-xs text-[#8A6440] font-semibold mr-1 font-mono">
                <Filter className="w-3.5 h-3.5 text-[#6E4928]" />
                <span>Filter:</span>
              </div>

              {/* Agent Filter Pill */}
              <button
                type="button"
                onClick={() => setSelectedAgentFilter("ALL")}
                className={`px-3 py-1 rounded-lg text-xs font-mono font-medium transition-all cursor-pointer ${
                  selectedAgentFilter === "ALL"
                    ? "bg-[#6E4928] text-white font-semibold shadow-xs"
                    : "bg-white text-[#381E0B] hover:bg-[#F3EBD9] border border-[#D7CEBD]"
                }`}
              >
                All Agents ({events.length})
              </button>

              {selectedAgentFilter !== "ALL" && (
                <span className="inline-flex items-center gap-1.5 text-xs font-mono text-[#381E0B] bg-[#F3EBD9] px-3 py-1 rounded-lg border border-[#6E4928] font-bold">
                  <span>{AGENT_CONFIGS[selectedAgentFilter]?.name || selectedAgentFilter}</span>
                  <button
                    onClick={() => setSelectedAgentFilter("ALL")}
                    className="hover:text-[#BE123C] ml-0.5 font-bold cursor-pointer"
                  >
                    ×
                  </button>
                </span>
              )}

              <div className="w-[1px] h-4 bg-[#D7CEBD] mx-1 hidden sm:block" />

              {/* Level Filter Switcher */}
              <div className="flex items-center p-0.5 bg-white border border-[#D7CEBD] rounded-lg text-xs font-mono">
                {[
                  { key: "ALL", label: "All Events" },
                  { key: "SUCCESS", label: "Milestones" },
                  { key: "INFO", label: "Execution" },
                  { key: "ALERT", label: "Alerts" },
                ].map((lvl) => (
                  <button
                    key={lvl.key}
                    type="button"
                    onClick={() => setSelectedLevelFilter(lvl.key)}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-all cursor-pointer ${
                      selectedLevelFilter === lvl.key
                        ? "bg-[#6E4928] text-white font-bold shadow-2xs"
                        : "text-[#6E4928] hover:text-[#2B1607] hover:bg-[#F3EBD9]"
                    }`}
                  >
                    {lvl.label}
                  </button>
                ))}
              </div>

              <div className="w-[1px] h-4 bg-[#D7CEBD] mx-1 hidden sm:block" />

              {/* Chronological Sorting Switcher */}
              <button
                type="button"
                onClick={() => setSortOrder((prev) => (prev === "asc" ? "desc" : "asc"))}
                className="px-2.5 py-1 rounded-lg text-xs font-mono bg-white hover:bg-[#F3EBD9] text-[#381E0B] border border-[#D7CEBD] flex items-center gap-1.5 transition-colors cursor-pointer"
                title="Toggle Chronological Order"
              >
                <ArrowUpDown className="w-3.5 h-3.5 text-[#6E4928]" />
                <span>{sortOrder === "asc" ? "Step 1 → N" : "Latest → Step 1"}</span>
              </button>
            </div>

            {/* Right: Search & Auto-Scroll Toggle */}
            <div className="flex items-center gap-2.5">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[#8A6440] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search logs & reasoning..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-8 pr-3 py-1 bg-white border border-[#D7CEBD] focus:border-[#6E4928] rounded-xl text-xs text-[#2B1607] placeholder-[#A07850]/60 focus:outline-none w-48 sm:w-60 shadow-2xs"
                />
              </div>

              <button
                type="button"
                onClick={() => setAutoScroll((prev) => !prev)}
                className={`px-2.5 py-1 rounded-lg text-xs font-mono border transition-colors cursor-pointer ${
                  autoScroll
                    ? "bg-[#ECFDF5] text-[#10B981] border-[#A7F3D0] font-semibold"
                    : "bg-white text-[#8A6440] border-[#D7CEBD] hover:bg-[#F3EBD9]"
                }`}
                title="Auto-scroll to the bottom on new incoming events"
              >
                Auto-scroll: {autoScroll ? "ON" : "OFF"}
              </button>
            </div>
          </div>

          {/* Main Content Area */}
          <div
            ref={containerRef}
            className={`p-4 bg-[#FAF6ED] overflow-y-auto select-text transition-all duration-300 ${
              isExpandedHeight ? "max-h-[620px] min-h-[460px]" : "max-h-[400px] min-h-[280px]"
            }`}
          >
            {filteredEvents.length === 0 ? (
              <div className="py-12 text-center text-[#8A6440] space-y-3 bg-white rounded-2xl border border-[#E5D6BD] p-8 max-w-lg mx-auto shadow-sm">
                <div className="w-12 h-12 rounded-2xl bg-[#F3EBD9] border border-[#D7CEBD] flex items-center justify-center mx-auto text-[#6E4928]">
                  <Activity className="w-6 h-6" />
                </div>
                <h4 className="text-sm font-bold text-[#2B1607]">
                  {events.length === 0 ? "No Agent Telemetry Recorded Yet" : "No Matching Agent Events"}
                </h4>
                <p className="text-xs text-[#8A6440] max-w-sm mx-auto leading-relaxed">
                  {events.length === 0
                    ? "When you advance pipeline stages or run autonomous AI agents, their multi-agent telemetry and step-by-step reasoning will appear here live."
                    : "No telemetry events match your current filter criteria. Try resetting the filters."}
                </p>
                {(selectedAgentFilter !== "ALL" || selectedLevelFilter !== "ALL" || searchQuery) && (
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      setSelectedAgentFilter("ALL");
                      setSelectedLevelFilter("ALL");
                      setSearchQuery("");
                    }}
                    className="text-xs mt-2"
                  >
                    Reset Filters
                  </Button>
                )}
              </div>
            ) : viewFormat === "stepper" ? (
              /* ================= MODE 0: INTERACTIVE TIME-TRAVEL REPLAY STEPPER (Player) ================= */
              <div className="space-y-4 max-w-3xl mx-auto">
                {/* Stepper Controls Bar */}
                <div className="p-5 rounded-2xl bg-white border border-[#E5D6BD] shadow-sm space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-mono font-bold text-[#6E4928] uppercase tracking-wider">
                          Time-Travel Step Inspector
                        </span>
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-mono font-bold bg-[#F3EBD9] text-[#381E0B] border border-[#D7CEBD]">
                          Step {stepperIndex + 1} of {events.length}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#8A6440]">
                        Inspect each individual decision, deliverable, and agent handoff at your own pace.
                      </p>
                    </div>

                    {/* Stepper Playback Controls */}
                    <div className="flex items-center gap-1.5 bg-[#FDF9F0] p-1.5 rounded-xl border border-[#D7CEBD]">
                      <button
                        type="button"
                        onClick={() => {
                          setStepperIndex(0);
                          setIsPlaying(false);
                        }}
                        className="p-1.5 rounded-lg hover:bg-[#F3EBD9] text-[#6E4928] hover:text-[#2B1607] transition-colors cursor-pointer"
                        title="Jump to Step 1"
                      >
                        <SkipBack className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        disabled={stepperIndex <= 0}
                        onClick={() => {
                          setStepperIndex((prev) => Math.max(0, prev - 1));
                          setIsPlaying(false);
                        }}
                        className="p-1.5 rounded-lg hover:bg-[#F3EBD9] text-[#6E4928] hover:text-[#2B1607] disabled:opacity-30 transition-colors cursor-pointer"
                        title="Previous Step"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setIsPlaying((prev) => !prev)}
                        className="px-3.5 py-1.5 rounded-lg bg-[#381E0B] hover:bg-[#2B1607] text-white font-bold text-xs flex items-center gap-1.5 transition-colors shadow-xs cursor-pointer"
                      >
                        {isPlaying ? (
                          <>
                            <Pause className="w-3.5 h-3.5" /> Pause
                          </>
                        ) : (
                          <>
                            <Play className="w-3.5 h-3.5" /> Auto-Play
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        disabled={stepperIndex >= events.length - 1}
                        onClick={() => {
                          setStepperIndex((prev) => Math.min(events.length - 1, prev + 1));
                          setIsPlaying(false);
                        }}
                        className="p-1.5 rounded-lg hover:bg-[#F3EBD9] text-[#6E4928] hover:text-[#2B1607] disabled:opacity-30 transition-colors cursor-pointer"
                        title="Next Step"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setStepperIndex(events.length - 1);
                          setIsPlaying(false);
                        }}
                        className="p-1.5 rounded-lg hover:bg-[#F3EBD9] text-[#6E4928] hover:text-[#2B1607] transition-colors cursor-pointer"
                        title="Jump to Final Step"
                      >
                        <SkipForward className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Step Slider scrubber */}
                  <div className="space-y-1.5 pt-1">
                    <input
                      type="range"
                      min={0}
                      max={Math.max(0, events.length - 1)}
                      value={stepperIndex}
                      onChange={(e) => {
                        setStepperIndex(Number(e.target.value));
                        setIsPlaying(false);
                      }}
                      className="w-full accent-[#6E4928] cursor-pointer h-2 bg-[#E5D6BD] rounded-lg"
                    />
                    <div className="flex justify-between text-[11px] font-mono text-[#8A6440]">
                      <span>Step 1 (Start)</span>
                      <span>
                        Speed:{" "}
                        <button
                          onClick={() =>
                            setPlaybackSpeed((prev) => (prev === 2000 ? 1000 : prev === 1000 ? 3000 : 2000))
                          }
                          className="font-bold underline text-[#6E4928] cursor-pointer"
                        >
                          {playbackSpeed === 1000 ? "Fast (1s)" : playbackSpeed === 2000 ? "Normal (2s)" : "Slow (3s)"}
                        </button>
                      </span>
                      <span>Step {events.length} (Latest)</span>
                    </div>
                  </div>

                  {/* Quick Step Pill Selector Track */}
                  {events.length > 0 && events.length <= 40 && (
                    <div className="flex flex-wrap items-center gap-1 pt-2 border-t border-[#E5D6BD]">
                      <span className="text-[10px] font-mono text-[#8A6440] mr-1">Steps:</span>
                      {events.map((evt, idx) => {
                        const isCurrent = idx === stepperIndex;
                        const isSuccess = evt.level === "SUCCESS";
                        return (
                          <button
                            key={evt.id || idx}
                            type="button"
                            onClick={() => {
                              setStepperIndex(idx);
                              setIsPlaying(false);
                            }}
                            className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold transition-all cursor-pointer ${
                              isCurrent
                                ? "bg-[#381E0B] text-white shadow-xs scale-105"
                                : isSuccess
                                ? "bg-[#ECFDF5] text-[#047857] border border-[#A7F3D0] hover:bg-[#D1FAE5]"
                                : "bg-[#FAF6ED] text-[#8A6440] border border-[#E5D6BD] hover:bg-[#F3EBD9]"
                            }`}
                            title={`Step ${idx + 1}: ${evt.agent_name}`}
                          >
                            {idx + 1}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Focused Single Step Card */}
                {activeStepperEvent && (() => {
                  const config = AGENT_CONFIGS[activeStepperEvent.agent_name] || {
                    name: activeStepperEvent.agent_display || activeStepperEvent.agent_name,
                    role: "Cognitive Agent",
                    badgeBg: "bg-[#F3EBD9]",
                    textColor: "text-[#6E4928]",
                    borderColor: "border-[#D7CEBD]",
                    icon: Terminal,
                    stageName: "Pipeline Execution",
                  };
                  const Icon = config.icon;
                  const isSuccess = activeStepperEvent.level === "SUCCESS";
                  const isWarning = activeStepperEvent.level === "WARNING";
                  const isError = activeStepperEvent.level === "ERROR";
                  const hasMetadata = activeStepperEvent.metadata && Object.keys(activeStepperEvent.metadata).length > 0;
                  const parsed = parseAgentMessage(activeStepperEvent.message);

                  return (
                    <div className="p-6 rounded-2xl bg-white border-2 border-[#6E4928] shadow-md space-y-4 animate-fade-in">
                      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5D6BD] pb-3.5">
                        <div className="flex items-center gap-3">
                          <div className={`p-2.5 rounded-xl border ${config.badgeBg} ${config.borderColor} ${config.textColor}`}>
                            <Icon className="w-5 h-5" />
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <h4 className="font-bold text-base text-[#2B1607]">{config.name}</h4>
                              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-[#381E0B] text-white font-bold">
                                Step {stepperIndex + 1}
                              </span>
                            </div>
                            <span className="text-xs text-[#8A6440]">{config.role} • {config.stageName}</span>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <span
                            className={`text-xs font-bold px-2.5 py-1 rounded-full font-mono flex items-center gap-1 ${
                              isSuccess
                                ? "bg-[#ECFDF5] text-[#10B981] border border-[#A7F3D0]"
                                : isError
                                ? "bg-[#FFF1F2] text-[#BE123C] border border-[#FECDD3]"
                                : isWarning
                                ? "bg-[#FFFBEB] text-[#B45309] border border-[#FDE68A]"
                                : "bg-[#F3EBD9] text-[#6E4928] border border-[#D7CEBD]"
                            }`}
                          >
                            {isSuccess ? (
                              <>
                                <CheckCircle2 className="w-3.5 h-3.5 text-[#10B981]" />
                                <span>MILESTONE COMPLETED</span>
                              </>
                            ) : isError ? (
                              <>
                                <AlertCircle className="w-3.5 h-3.5 text-[#BE123C]" />
                                <span>ERROR</span>
                              </>
                            ) : (
                              <>
                                <Info className="w-3.5 h-3.5 text-[#6E4928]" />
                                <span>IN PROGRESS</span>
                              </>
                            )}
                          </span>

                          <span className="text-xs font-mono text-[#8A6440] flex items-center gap-1 bg-[#FDF9F0] px-2.5 py-1 rounded-lg border border-[#D7CEBD]">
                            <Clock className="w-3.5 h-3.5 text-[#6E4928]" />
                            <span>{new Date(activeStepperEvent.created_at).toLocaleTimeString()}</span>
                          </span>
                        </div>
                      </div>

                      {/* Main Message Content */}
                      <div className="space-y-1.5">
                        <span className="text-xs font-mono font-bold text-[#8A6440] uppercase tracking-wider block">
                          Agent Action & Reasoning:
                        </span>
                        <p className="text-sm font-semibold text-[#2B1607] leading-relaxed">
                          {parsed.prefixAction || activeStepperEvent.message}
                        </p>
                      </div>

                      {/* Deliverable Box */}
                      {parsed.deliverable && (
                        <div className="p-4 rounded-xl bg-[#FDF9F0] border-l-4 border-l-[#6E4928] border border-[#E5D6BD] space-y-1.5 shadow-xs">
                          <span className="text-[11px] font-mono text-[#6E4928] font-bold uppercase tracking-wider flex items-center gap-1.5">
                            <Sparkles className="w-4 h-4 text-[#6E4928]" />
                            Generated Artifact / Deliverable
                          </span>
                          <p className="text-sm font-bold text-[#2B1607] italic">
                            "{parsed.deliverable}"
                          </p>
                        </div>
                      )}

                      {/* Handoff Target */}
                      {parsed.handoffTarget && (
                        <div className="flex items-center gap-2 text-xs font-mono text-[#047857] font-bold bg-[#ECFDF5] px-3.5 py-2 rounded-xl border border-[#A7F3D0]">
                          <ArrowRight className="w-4 h-4 text-[#047857]" />
                          <span>Handoff to: {parsed.handoffTarget}</span>
                        </div>
                      )}

                      {/* Key-Value Payload Attributes */}
                      {hasMetadata && (
                        <div className="space-y-2 pt-3 border-t border-[#E5D6BD]">
                          <span className="text-xs font-mono font-bold text-[#8A6440] uppercase tracking-wider block">
                            Structured Payload Attributes ({Object.keys(activeStepperEvent.metadata).length} keys):
                          </span>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            {Object.entries(activeStepperEvent.metadata).map(([k, v]) => (
                              <div key={k} className="p-3 rounded-xl bg-[#FAF6ED] border border-[#E5D6BD] space-y-1">
                                <span className="text-[10px] font-mono font-bold text-[#6E4928] block uppercase tracking-wider">
                                  {k.replace(/_/g, " ")}
                                </span>
                                <span className="text-xs text-[#2B1607] font-mono font-semibold break-all">
                                  {typeof v === "object" ? JSON.stringify(v) : String(v)}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })()}
              </div>
            ) : viewFormat === "stages" ? (
              /* ================= MODE 1: STAGE-GROUPED ACCORDION VIEW (Stages) ================= */
              <div className="space-y-4">
                <div className="flex items-center justify-between pb-1">
                  <span className="text-xs font-mono text-[#8A6440]">
                    Grouped into {stageGroupedEvents.length} pipeline lifecycle stages
                  </span>
                  <button
                    type="button"
                    onClick={toggleAllStages}
                    className="text-xs font-mono font-bold text-[#6E4928] hover:text-[#2B1607] flex items-center gap-1 cursor-pointer"
                  >
                    <ChevronsUpDown className="w-3.5 h-3.5" />
                    <span>Expand / Collapse All</span>
                  </button>
                </div>

                {stageGroupedEvents.map((stage) => {
                  const isExpanded = !!expandedStages[stage.stageName];
                  const successCount = stage.events.filter((e) => e.level === "SUCCESS").length;

                  return (
                    <div
                      key={stage.stageName}
                      className="rounded-2xl border border-[#E5D6BD] bg-white overflow-hidden shadow-xs"
                    >
                      {/* Stage Header Accordion Toggle */}
                      <button
                        type="button"
                        onClick={() => toggleStage(stage.stageName)}
                        className="w-full px-5 py-3.5 bg-[#FDF9F0] hover:bg-[#F3EBD9] transition-colors flex items-center justify-between text-left cursor-pointer"
                      >
                        <div className="flex items-center gap-3">
                          <span className="w-7 h-7 rounded-full bg-[#6E4928] text-white font-mono text-xs font-bold flex items-center justify-center shadow-xs">
                            {stage.stageIndex}
                          </span>
                          <div>
                            <h4 className="text-sm font-bold text-[#2B1607]">{stage.stageName}</h4>
                            <span className="text-[11px] text-[#8A6440] font-mono">
                              {stage.events.length} Steps • {successCount} Milestones Completed
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-2.5">
                          <span className="text-[10px] font-mono bg-[#F3EBD9] text-[#381E0B] px-2.5 py-0.5 rounded-full border border-[#D7CEBD] font-bold">
                            {stage.events.length} Steps
                          </span>
                          {isExpanded ? (
                            <ChevronUp className="w-4 h-4 text-[#6E4928]" />
                          ) : (
                            <ChevronDown className="w-4 h-4 text-[#8A6440]" />
                          )}
                        </div>
                      </button>

                      {/* Stage Events List */}
                      {isExpanded && (
                        <div className="p-4 bg-[#FAF6ED] border-t border-[#E5D6BD] space-y-3">
                          {stage.events.map((evt, idx) => {
                            const config = AGENT_CONFIGS[evt.agent_name] || {
                              name: evt.agent_display || evt.agent_name,
                              role: "Cognitive Agent",
                              badgeBg: "bg-[#F3EBD9]",
                              textColor: "text-[#6E4928]",
                              borderColor: "border-[#D7CEBD]",
                              icon: Terminal,
                            };
                            const Icon = config.icon;
                            const isSuccess = evt.level === "SUCCESS";
                            const formattedTime = new Date(evt.created_at).toLocaleTimeString();
                            const parsed = parseAgentMessage(evt.message);
                            const globalStepIdx = events.findIndex((e) => e.id === evt.id);

                            return (
                              <div
                                key={evt.id || idx}
                                className={`p-4 rounded-xl border bg-white transition-all ${
                                  isSuccess
                                    ? "border-[#A7F3D0] hover:border-[#10B981] shadow-2xs"
                                    : "border-[#E5D6BD] hover:border-[#6E4928] shadow-2xs"
                                }`}
                              >
                                <div className="space-y-2">
                                  <div className="flex flex-wrap items-center justify-between gap-2">
                                    <div className="flex items-center gap-2">
                                      <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-[#F3EBD9] border border-[#D7CEBD] text-[#381E0B]">
                                        Step {globalStepIdx >= 0 ? globalStepIdx + 1 : idx + 1}
                                      </span>
                                      <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold border ${config.badgeBg} ${config.textColor} ${config.borderColor}`}>
                                        <Icon className="w-3 h-3" />
                                        <span>{config.name}</span>
                                      </span>
                                      {isSuccess && (
                                        <span className="text-[9px] font-bold px-2 py-0.5 rounded-full bg-[#ECFDF5] text-[#10B981] border border-[#A7F3D0] font-mono">
                                          MILESTONE
                                        </span>
                                      )}
                                    </div>
                                    <span className="text-[10px] font-mono text-[#8A6440]">{formattedTime}</span>
                                  </div>

                                  <p className="text-xs text-[#2B1607] font-medium leading-relaxed">
                                    {parsed.prefixAction || evt.message}
                                  </p>

                                  {parsed.deliverable && (
                                    <div className="p-2.5 rounded-lg bg-[#FDF9F0] border-l-3 border-l-[#6E4928] border border-[#E5D6BD] text-xs font-semibold text-[#2B1607] italic">
                                      "{parsed.deliverable}"
                                    </div>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : viewFormat === "cards" ? (
              /* ================= MODE 2: TIMELINE FLOW CARDS (Flow) ================= */
              <div className="space-y-3.5">
                {filteredEvents.map((evt, idx) => {
                  const config = AGENT_CONFIGS[evt.agent_name] || {
                    name: evt.agent_display || evt.agent_name,
                    role: "Cognitive Agent",
                    badgeBg: "bg-[#F3EBD9]",
                    textColor: "text-[#6E4928]",
                    borderColor: "border-[#D7CEBD]",
                    icon: Terminal,
                  };
                  const Icon = config.icon;
                  const isSuccess = evt.level === "SUCCESS";
                  const isWarning = evt.level === "WARNING";
                  const isError = evt.level === "ERROR";
                  const hasMetadata = evt.metadata && Object.keys(evt.metadata).length > 0;
                  const isExpanded = expandedMetadataId === evt.id;
                  const isRawJson = showRawJsonId === evt.id;
                  const formattedTime = new Date(evt.created_at).toLocaleTimeString();
                  const parsed = parseAgentMessage(evt.message);

                  const originalIndex = events.findIndex((e) => e.id === evt.id);
                  const displayStepNumber = originalIndex >= 0 ? originalIndex + 1 : idx + 1;

                  return (
                    <div
                      key={evt.id || idx}
                      className={`p-4 rounded-2xl border transition-all duration-200 bg-white ${
                        isSuccess
                          ? "border-[#A7F3D0] hover:border-[#10B981] shadow-xs"
                          : isError || isWarning
                          ? "border-[#FECDD3] hover:border-[#BE123C] shadow-xs"
                          : "border-[#E5D6BD] hover:border-[#6E4928] shadow-xs"
                      }`}
                    >
                      <div className="space-y-2.5">
                        {/* Top Metadata Row: Step # + Agent + Status Pill + Timestamp */}
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            {/* Step Counter Badge */}
                            <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-[#F3EBD9] border border-[#D7CEBD] text-[#381E0B] font-bold">
                              Step {displayStepNumber}
                            </span>

                            {/* Agent Badge with Icon */}
                            <span
                              className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold border ${config.badgeBg} ${config.textColor} ${config.borderColor}`}
                            >
                              <Icon className="w-3 h-3" />
                              <span>{config.name}</span>
                            </span>

                            {/* Event Level Tag */}
                            <span
                              className={`text-[10px] font-bold px-2 py-0.5 rounded-full font-mono flex items-center gap-1 ${
                                isSuccess
                                  ? "bg-[#ECFDF5] text-[#10B981] border border-[#A7F3D0]"
                                  : isError
                                  ? "bg-[#FFF1F2] text-[#BE123C] border border-[#FECDD3]"
                                  : isWarning
                                  ? "bg-[#FFFBEB] text-[#B45309] border border-[#FDE68A]"
                                  : "bg-[#F3EBD9] text-[#6E4928] border border-[#D7CEBD]"
                              }`}
                            >
                              {isSuccess ? (
                                <>
                                  <CheckCircle2 className="w-3 h-3 text-[#10B981]" />
                                  <span>MILESTONE COMPLETED</span>
                                </>
                              ) : isError ? (
                                <>
                                  <AlertCircle className="w-3 h-3 text-[#BE123C]" />
                                  <span>ERROR</span>
                                </>
                              ) : isWarning ? (
                                <>
                                  <AlertTriangle className="w-3 h-3 text-[#B45309]" />
                                  <span>WARNING</span>
                                </>
                              ) : (
                                <>
                                  <Info className="w-3 h-3 text-[#6E4928]" />
                                  <span>IN PROGRESS</span>
                                </>
                              )}
                            </span>
                          </div>

                          <span className="text-[11px] font-mono text-[#8A6440] flex items-center gap-1">
                            <Clock className="w-3 h-3 text-[#8A6440]" />
                            <span>{formattedTime}</span>
                          </span>
                        </div>

                        {/* Structured Message / Action Title */}
                        <div className="text-xs text-[#2B1607] leading-relaxed font-sans font-medium">
                          {parsed.prefixAction || evt.message}
                        </div>

                        {/* Highlighted Deliverable Card if present */}
                        {parsed.deliverable && (
                          <div className="p-3 rounded-xl bg-[#FDF9F0] border-l-3 border-l-[#6E4928] border border-[#E5D6BD] space-y-1">
                            <span className="text-[10px] font-mono text-[#6E4928] font-bold uppercase tracking-wider flex items-center gap-1">
                              <Sparkles className="w-3 h-3 text-[#6E4928]" />
                              Generated Artifact / Deliverable
                            </span>
                            <p className="text-xs font-semibold text-[#2B1607] italic">
                              "{parsed.deliverable}"
                            </p>
                          </div>
                        )}

                        {/* Handoff Target */}
                        {parsed.handoffTarget && (
                          <div className="flex items-center gap-1.5 text-[11px] font-mono text-[#047857] font-semibold bg-[#ECFDF5] px-2.5 py-1 rounded-lg border border-[#A7F3D0] w-fit">
                            <ArrowRight className="w-3.5 h-3.5 text-[#047857]" />
                            <span>Handoff to: {parsed.handoffTarget}</span>
                          </div>
                        )}

                        {/* Metadata Payload Accordion */}
                        {hasMetadata && (
                          <div className="pt-1">
                            <div className="flex items-center justify-between">
                              <button
                                type="button"
                                onClick={() =>
                                  setExpandedMetadataId(isExpanded ? null : evt.id)
                                }
                                className="text-[11px] font-mono text-[#6E4928] hover:text-[#381E0B] hover:underline font-bold flex items-center gap-1 cursor-pointer focus:outline-none"
                              >
                                {isExpanded ? (
                                  <>
                                    <ChevronUp className="w-3 h-3 text-[#6E4928]" /> Hide Structured Payload
                                  </>
                                ) : (
                                  <>
                                    <ChevronDown className="w-3 h-3 text-[#6E4928]" /> Inspect Structured Payload (
                                    {Object.keys(evt.metadata).length} attributes)
                                  </>
                                )}
                              </button>

                              {isExpanded && (
                                <div className="flex items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setShowRawJsonId(isRawJson ? null : evt.id)
                                    }
                                    className="text-[10px] font-mono text-[#8A6440] hover:text-[#2B1607] flex items-center gap-1 cursor-pointer"
                                  >
                                    <Code2 className="w-3 h-3" />
                                    <span>{isRawJson ? "Key-Value View" : "Raw JSON"}</span>
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => handleCopyMetadata(evt.id, evt.metadata)}
                                    className="text-[10px] font-mono text-[#8A6440] hover:text-[#6E4928] flex items-center gap-1 cursor-pointer"
                                    title="Copy JSON to clipboard"
                                  >
                                    {copiedId === evt.id ? (
                                      <>
                                        <Check className="w-3 h-3 text-[#10B981]" />
                                        <span className="text-[#10B981]">Copied</span>
                                      </>
                                    ) : (
                                      <>
                                        <Copy className="w-3 h-3" />
                                        <span>Copy</span>
                                      </>
                                    )}
                                  </button>
                                </div>
                              )}
                            </div>

                            {isExpanded && (
                              <div className="mt-2.5 rounded-xl bg-[#FDF9F0] border border-[#E5D6BD] p-3 text-xs">
                                {isRawJson ? (
                                  <pre className="text-[11px] font-mono text-[#F5E8D3] bg-[#2B1607] p-3 rounded-lg overflow-x-auto whitespace-pre-wrap leading-relaxed">
                                    {JSON.stringify(evt.metadata, null, 2)}
                                  </pre>
                                ) : (
                                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                                    {Object.entries(evt.metadata).map(([k, v]) => (
                                      <div
                                        key={k}
                                        className="p-2.5 rounded-lg bg-white border border-[#D7CEBD] space-y-0.5 shadow-2xs"
                                      >
                                        <span className="text-[10px] font-mono font-bold text-[#6E4928] block uppercase tracking-wider">
                                          {k.replace(/_/g, " ")}
                                        </span>
                                        <span className="text-xs text-[#2B1607] font-mono break-all font-semibold">
                                          {typeof v === "object"
                                            ? JSON.stringify(v)
                                            : String(v)}
                                        </span>
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : viewFormat === "table" ? (
              /* ================= MODE 3: STRUCTURED TABLE VIEW (Table) ================= */
              <div className="rounded-2xl border border-[#E5D6BD] bg-white overflow-hidden shadow-xs">
                {/* Table Context Banner */}
                <div className="px-5 py-3 bg-[#FDF9F0] border-b border-[#E5D6BD] flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 font-mono">
                    <Table2 className="w-4 h-4 text-[#6E4928]" />
                    <span className="font-bold text-[#2B1607] text-xs uppercase tracking-wider">
                      Structured Multi-Agent Telemetry Grid
                    </span>
                    <span className="text-[10px] bg-[#F3EBD9] text-[#381E0B] font-bold px-2.5 py-0.5 rounded-full border border-[#D7CEBD]">
                      {filteredEvents.length} {filteredEvents.length === 1 ? "Record" : "Records"}
                    </span>
                  </div>
                  <span className="text-[11px] font-mono text-[#8A6440]">
                    Click on any payload badge to inspect full parameter dictionary
                  </span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-[#E5D6BD] bg-[#F3EBD9] text-[#381E0B] text-[10px] font-mono uppercase tracking-wider font-bold">
                        <th className="p-3 text-center w-16 border-r border-[#E5D6BD]">Step</th>
                        <th className="p-3 w-28 border-r border-[#E5D6BD]">Time</th>
                        <th className="p-3 w-48 border-r border-[#E5D6BD]">Agent Persona</th>
                        <th className="p-3 w-32 border-r border-[#E5D6BD]">Status</th>
                        <th className="p-3 border-r border-[#E5D6BD]">Action & Deliverable Details</th>
                        <th className="p-3 text-center w-28">Payload</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E5D6BD]">
                      {filteredEvents.map((evt, idx) => {
                        const config = AGENT_CONFIGS[evt.agent_name] || {
                          name: evt.agent_display || evt.agent_name,
                          role: "Cognitive Agent",
                          badgeBg: "bg-[#F3EBD9]",
                          textColor: "text-[#6E4928]",
                          borderColor: "border-[#D7CEBD]",
                          icon: Terminal,
                        };
                        const Icon = config.icon;
                        const isSuccess = evt.level === "SUCCESS";
                        const isWarning = evt.level === "WARNING";
                        const isError = evt.level === "ERROR";
                        const hasMetadata = evt.metadata && Object.keys(evt.metadata).length > 0;
                        const isExpanded = expandedMetadataId === evt.id;
                        const isRawJson = showRawJsonId === evt.id;
                        const formattedTime = new Date(evt.created_at).toLocaleTimeString();
                        const parsed = parseAgentMessage(evt.message);

                        const originalIndex = events.findIndex((e) => e.id === evt.id);
                        const displayStepNumber = originalIndex >= 0 ? originalIndex + 1 : idx + 1;
                        const isEven = idx % 2 === 0;

                        return (
                          <React.Fragment key={evt.id || idx}>
                            <tr
                              className={`transition-colors border-b border-[#E5D6BD] ${
                                isExpanded
                                  ? "bg-[#FDF9F0]"
                                  : isEven
                                  ? "bg-white hover:bg-[#FDF9F0]"
                                  : "bg-[#FAF6ED] hover:bg-[#FDF9F0]"
                              }`}
                            >
                              {/* Step Number Column */}
                              <td className="p-3 text-center border-r border-[#E5D6BD] align-top">
                                <span className="inline-flex items-center justify-center px-2 py-0.5 rounded-md font-mono text-[11px] font-bold bg-[#F3EBD9] border border-[#D7CEBD] text-[#381E0B] shadow-2xs">
                                  #{String(displayStepNumber).padStart(2, "0")}
                                </span>
                              </td>

                              {/* Timestamp Column */}
                              <td className="p-3 border-r border-[#E5D6BD] align-top">
                                <div className="flex items-center gap-1.5 text-[11px] font-mono text-[#8A6440] whitespace-nowrap">
                                  <Clock className="w-3 h-3 text-[#8A6440]/70 shrink-0" />
                                  <span>{formattedTime}</span>
                                </div>
                              </td>

                              {/* Agent Persona Column */}
                              <td className="p-3 border-r border-[#E5D6BD] align-top">
                                <span
                                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold border shadow-2xs ${config.badgeBg} ${config.textColor} ${config.borderColor}`}
                                >
                                  <Icon className="w-3.5 h-3.5 shrink-0" />
                                  <span className="truncate max-w-[140px]">{config.name}</span>
                                </span>
                              </td>

                              {/* Status Level Column */}
                              <td className="p-3 border-r border-[#E5D6BD] align-top">
                                <span
                                  className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold font-mono border shadow-2xs whitespace-nowrap ${
                                    isSuccess
                                      ? "bg-[#ECFDF5] text-[#10B981] border-[#A7F3D0]"
                                      : isError || isWarning
                                      ? "bg-[#FFF1F2] text-[#BE123C] border-[#FECDD3]"
                                      : "bg-[#F3EBD9] text-[#6E4928] border-[#D7CEBD]"
                                  }`}
                                >
                                  {isSuccess ? (
                                    <>
                                      <CheckCircle2 className="w-3 h-3 text-[#10B981]" />
                                      <span>Milestone</span>
                                    </>
                                  ) : isError ? (
                                    <>
                                      <AlertCircle className="w-3 h-3 text-[#BE123C]" />
                                      <span>Error</span>
                                    </>
                                  ) : isWarning ? (
                                    <>
                                      <AlertTriangle className="w-3 h-3 text-[#B45309]" />
                                      <span>Warning</span>
                                    </>
                                  ) : (
                                    <>
                                      <Activity className="w-3 h-3 text-[#6E4928]" />
                                      <span>Executing</span>
                                    </>
                                  )}
                                </span>
                              </td>

                              {/* Action & Deliverable Details Column */}
                              <td className="p-3 border-r border-[#E5D6BD] space-y-2 align-top">
                                <div className="text-xs text-[#2B1607] font-medium leading-relaxed font-sans">
                                  {parsed.prefixAction || evt.message}
                                </div>

                                {parsed.deliverable && (
                                  <div className="p-2.5 rounded-xl bg-[#FDF9F0] border-l-3 border-l-[#6E4928] border border-[#E5D6BD] space-y-0.5 shadow-2xs">
                                    <span className="text-[10px] font-mono text-[#6E4928] font-bold uppercase tracking-wider flex items-center gap-1">
                                      <Sparkles className="w-3 h-3 text-[#6E4928]" />
                                      Deliverable Artifact
                                    </span>
                                    <p className="text-xs font-semibold text-[#2B1607] italic">
                                      "{parsed.deliverable}"
                                    </p>
                                  </div>
                                )}

                                {parsed.handoffTarget && (
                                  <div className="inline-flex items-center gap-1.5 text-[10px] font-mono text-[#047857] font-bold bg-[#ECFDF5] px-2.5 py-0.5 rounded-md border border-[#A7F3D0]">
                                    <ArrowRight className="w-3 h-3 text-[#047857]" />
                                    <span>Handoff to: {parsed.handoffTarget}</span>
                                  </div>
                                )}
                              </td>

                              {/* Payload Inspector Trigger Column */}
                              <td className="p-3 text-center align-top">
                                {hasMetadata ? (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setExpandedMetadataId(isExpanded ? null : evt.id)
                                    }
                                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-mono font-bold border transition-all cursor-pointer ${
                                      isExpanded
                                        ? "bg-[#381E0B] text-white border-[#381E0B] shadow-xs"
                                        : "bg-white hover:bg-[#F3EBD9] text-[#6E4928] border-[#D7CEBD] shadow-2xs hover:border-[#6E4928]"
                                    }`}
                                    title="Inspect structured key-value parameters"
                                  >
                                    <Code2 className="w-3 h-3" />
                                    <span>
                                      {Object.keys(evt.metadata).length}{" "}
                                      {Object.keys(evt.metadata).length === 1 ? "key" : "keys"}
                                    </span>
                                    {isExpanded ? (
                                      <ChevronUp className="w-3 h-3" />
                                    ) : (
                                      <ChevronDown className="w-3 h-3" />
                                    )}
                                  </button>
                                ) : (
                                  <span className="text-[11px] text-[#8A6440]/40 font-mono italic">
                                    None
                                  </span>
                                )}
                              </td>
                            </tr>

                            {/* Expandable Structured Payload Drawer */}
                            {isExpanded && hasMetadata && (
                              <tr className="bg-[#FDF9F0]">
                                <td colSpan={6} className="p-4 border-t border-b border-[#E5D6BD]">
                                  <div className="rounded-xl border border-[#D7CEBD] bg-white p-4 space-y-3 shadow-xs">
                                    <div className="flex items-center justify-between border-b border-[#E5D6BD] pb-2.5">
                                      <div className="flex items-center gap-2">
                                        <span className="text-xs font-mono font-bold text-[#6E4928] uppercase tracking-wider flex items-center gap-1.5">
                                          <Code2 className="w-3.5 h-3.5 text-[#6E4928]" />
                                          Structured Parameters & Metadata (Step {displayStepNumber})
                                        </span>
                                        <span className="text-[10px] font-mono bg-[#F3EBD9] text-[#381E0B] px-2 py-0.5 rounded-full font-bold border border-[#D7CEBD]">
                                          {Object.keys(evt.metadata).length} attributes
                                        </span>
                                      </div>
                                      <div className="flex items-center gap-2">
                                        <button
                                          type="button"
                                          onClick={() =>
                                            setShowRawJsonId(isRawJson ? null : evt.id)
                                          }
                                          className="text-[11px] font-mono text-[#8A6440] hover:text-[#2B1607] flex items-center gap-1 px-2.5 py-1 rounded bg-[#FDF9F0] border border-[#D7CEBD] cursor-pointer"
                                        >
                                          <Code2 className="w-3 h-3" />
                                          <span>{isRawJson ? "Key-Value View" : "Raw JSON"}</span>
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => handleCopyMetadata(evt.id, evt.metadata)}
                                          className="text-[11px] font-mono text-[#8A6440] hover:text-[#6E4928] flex items-center gap-1 px-2.5 py-1 rounded bg-[#FDF9F0] border border-[#D7CEBD] cursor-pointer"
                                        >
                                          {copiedId === evt.id ? (
                                            <>
                                              <Check className="w-3 h-3 text-[#10B981]" />
                                              <span className="text-[#10B981]">Copied</span>
                                            </>
                                          ) : (
                                            <>
                                              <Copy className="w-3 h-3" />
                                              <span>Copy JSON</span>
                                            </>
                                          )}
                                        </button>
                                      </div>
                                    </div>

                                    {isRawJson ? (
                                      <pre className="text-[11px] font-mono text-[#F5E8D3] overflow-x-auto whitespace-pre-wrap leading-relaxed bg-[#2B1607] p-3 rounded-lg border border-[#381E0B]">
                                        {JSON.stringify(evt.metadata, null, 2)}
                                      </pre>
                                    ) : (
                                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs">
                                        {Object.entries(evt.metadata).map(([k, v]) => (
                                          <div
                                            key={k}
                                            className="p-3 rounded-lg bg-[#FAF6ED] border border-[#E5D6BD] space-y-1 shadow-2xs"
                                          >
                                            <span className="text-[10px] font-mono font-bold text-[#6E4928] block uppercase tracking-wider">
                                              {k.replace(/_/g, " ")}
                                            </span>
                                            <span className="text-xs text-[#2B1607] font-mono break-all font-semibold">
                                              {typeof v === "object" ? JSON.stringify(v) : String(v)}
                                            </span>
                                          </div>
                                        ))}
                                      </div>
                                    )}
                                  </div>
                                </td>
                              </tr>
                            )}
                          </React.Fragment>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : (
              /* ================= MODE 4: RAW TERMINAL STREAM (Terminal) ================= */
              <div className="space-y-2 font-mono text-xs">
                {/* Terminal Toolbar */}
                <div className="flex items-center justify-between p-2.5 bg-[#23170E] rounded-xl border border-[#381E0B] text-[#CCA882]">
                  <div className="flex items-center gap-2">
                    <Terminal className="w-4 h-4 text-[#E5D6BD]" />
                    <span className="font-bold text-[#F5E8D3]">Live Agent Kernel Stream</span>
                    <span className="text-[10px] bg-[#381E0B] text-[#E5D6BD] px-2 py-0.5 rounded border border-[#543D2B]">
                      {filteredEvents.length} frames
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleCopyTerminal}
                      className="px-2.5 py-1 rounded bg-[#381E0B] hover:bg-[#543D2B] text-[#F5E8D3] text-[11px] flex items-center gap-1.5 transition-colors cursor-pointer border border-[#543D2B]"
                    >
                      {copiedTerminal ? (
                        <>
                          <Check className="w-3 h-3 text-[#10B981]" />
                          <span className="text-[#10B981]">Copied Stream</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          <span>Copy Log Stream</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* Monospace Log Lines */}
                <div className="p-4 bg-[#1E130B] rounded-2xl border border-[#381E0B] space-y-1.5 shadow-inner">
                  {filteredEvents.map((evt, idx) => {
                    const config = AGENT_CONFIGS[evt.agent_name] || {
                      name: evt.agent_display || evt.agent_name,
                      role: "Cognitive Agent",
                      badgeBg: "bg-[#381E0B]",
                      textColor: "text-[#E5D6BD]",
                      borderColor: "border-[#543D2B]",
                      icon: Terminal,
                    };
                    const isSuccess = evt.level === "SUCCESS";
                    const isWarning = evt.level === "WARNING";
                    const isError = evt.level === "ERROR";
                    const formattedTime = new Date(evt.created_at).toLocaleTimeString();
                    const originalIndex = events.findIndex((e) => e.id === evt.id);
                    const displayStepNumber = originalIndex >= 0 ? originalIndex + 1 : idx + 1;

                    return (
                      <div
                        key={evt.id || idx}
                        className="group rounded-lg p-2 hover:bg-[#2A1B10] border border-transparent hover:border-[#381E0B] transition-colors"
                      >
                        <div className="flex items-start gap-2.5">
                          <span className="text-[10px] text-[#8A6440] select-none w-7 text-right pt-0.5 font-bold">
                            #{displayStepNumber}
                          </span>
                          <span className="text-[10px] text-[#CCA882] select-none pt-0.5 whitespace-nowrap">
                            {formattedTime}
                          </span>
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-[#381E0B] text-[#E5D6BD] border border-[#543D2B] shrink-0">
                            <span>{config.name}</span>
                          </span>
                          <span
                            className={`text-[9px] font-bold px-1.5 py-0.5 rounded shrink-0 ${
                              isSuccess
                                ? "bg-[#064E3B] text-[#34D399] border border-[#059669]"
                                : isError || isWarning
                                ? "bg-[#881337] text-[#FDA4AF] border border-[#BE123C]"
                                : "bg-[#2E1E12] text-[#CCA882] border border-[#452D1C]"
                            }`}
                          >
                            {evt.level}
                          </span>
                          <div className="flex-1 text-[#FAF6ED] leading-relaxed text-[11px] break-words">
                            <span>{evt.message}</span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
            <div ref={terminalEndRef} />
          </div>

          {/* Console Footer */}
          <div className="px-5 py-3 bg-[#FDF9F0] border-t border-[#E5D6BD] flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono text-[#8A6440]">
            <div className="flex items-center gap-3">
              <span className="flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-[#10B981]" />
                <span>Knowledge</span>
              </span>
              <span className="flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-[#BE123C]" />
                <span>Gaps</span>
              </span>
              <span className="flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-[#6E4928]" />
                <span>Hypotheses</span>
              </span>
              <span className="flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-[#10B981]" />
                <span>Protocols</span>
              </span>
              <span className="flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-[#B45309]" />
                <span>Patents</span>
              </span>
            </div>

            <div className="flex items-center gap-2">
              <Zap className="w-3 h-3 text-[#6E4928]" />
              <span>DiscoveryOS Event Mesh Protocol v2.4 • Non-blocking Reactive Streaming</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
