"use client";

import React, { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  MessageSquare,
  X,
  Send,
  Sparkles,
  Bot,
  User,
  Brain,
  FlaskConical,
  FileCheck2,
  TestTube2,
  Zap,
  Minimize2,
  Maximize2,
  RotateCcw,
  Copy,
  Check,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  HelpCircle,
  Compass,
  Layers,
  FileText,
  Keyboard,
  Database,
  CheckCircle2,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { fetchApi } from "@/lib/api";
import { StructuredChatMessage } from "./ChatMessageRenderer";

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  persona?: "general" | "hypothesis" | "patent" | "protocol";
  suggested_actions?: Array<{ label: string; action: string }>;
  timestamp: string;
}

export interface AutomatedQuestionItem {
  id: string;
  title: string;
  prompt: string;
  description: string;
  category: "platform" | "science" | "patents";
  categoryLabel: string;
}

export interface AutomatedQuestionCategory {
  id: "all" | "platform" | "science" | "patents";
  title: string;
  icon: any;
  items: AutomatedQuestionItem[];
}

export const ALL_AUTOMATED_QUESTIONS: AutomatedQuestionItem[] = [
  {
    id: "q-overview",
    title: "What is DiscoveryOS and how does the multi-agent mesh operate?",
    prompt: "What is DiscoveryOS and what can Raja do across the 7 autonomous agents?",
    description: "Multi-agent architecture, Bayesian reasoning engine, citation graph, and telemetry",
    category: "platform",
    categoryLabel: "Platform",
  },
  {
    id: "q-pipeline",
    title: "Can you explain the 7-stage research pipeline and deliverables?",
    prompt: "Can you explain the 7-stage research pipeline and the deliverable of each stage?",
    description: "Idea Inception → Knowledge Mesh → Gaps → Bayesian Hypotheses → Protocols → Patent Check → Dossier",
    category: "platform",
    categoryLabel: "Platform",
  },
  {
    id: "q-shortcuts",
    title: "What keyboard shortcuts and automation hotkeys are available?",
    prompt: "What keyboard shortcuts and automation hotkeys are available in DiscoveryOS?",
    description: "Alt+C (Raja AI), Alt+R (Run Pipeline), Ctrl+K (Global Search), ?, and G sequences",
    category: "platform",
    categoryLabel: "Platform",
  },
  {
    id: "q-database",
    title: "Is my database server currently connected and functioning?",
    prompt: "Is my database server currently connected and working?",
    description: "Live connectivity check, SQLite zero-password engine, and MySQL/Postgres options",
    category: "platform",
    categoryLabel: "Platform",
  },
  {
    id: "q-hypo",
    title: "How are novel research hypotheses generated and scored?",
    prompt: "How are novel research hypotheses generated and scored with Bayesian confidence?",
    description: "Formulation of P(H|E) prior odds, testability bounds, and refutation criteria",
    category: "science",
    categoryLabel: "Hypotheses",
  },
  {
    id: "q-graph",
    title: "How do I interpret the Citation & Knowledge Graph in 2D and 3D?",
    prompt: "How do I interpret the Citation & Knowledge Graph in 2D and 3D modes?",
    description: "Node-edge relationships, co-citation clustering, sub-domain colors, and density metrics",
    category: "science",
    categoryLabel: "Knowledge",
  },
  {
    id: "q-gaps",
    title: "How does Raja identify high-impact scientific whitespace and gaps?",
    prompt: "How do I identify high-impact scientific research gaps from ingested literature?",
    description: "Literature whitespace reasoning, conflicting evidence discovery, and impact ranking",
    category: "science",
    categoryLabel: "Gaps",
  },
  {
    id: "q-patent",
    title: "How does Raja screen patents and evaluate Freedom-to-Operate?",
    prompt: "How does Raja screen patents and check novelty against USPTO prior-art?",
    description: "USPTO, EPO, and WIPO classification screening, independent claims, and FTO risk scoring",
    category: "patents",
    categoryLabel: "Patents",
  },
  {
    id: "q-protocol",
    title: "How do I create and simulate laboratory experiment protocols?",
    prompt: "How do I create and simulate laboratory validation protocols with statistical controls?",
    description: "4-phase validation timelines, negative/positive controls, and reagent checklists",
    category: "patents",
    categoryLabel: "Protocols",
  },
  {
    id: "q-dossier",
    title: "How do I export a complete, publication-grade Research Dossier to PDF?",
    prompt: "How do I export a research dossier to PDF with full execution audit logs?",
    description: "1-Click PDF export containing executive summary, gaps, hypotheses, protocols, and claims",
    category: "patents",
    categoryLabel: "Exports",
  },
];

const PERSONAS = [
  {
    id: "general",
    name: "Raja (General)",
    role: "Lead Research Advisor",
    icon: Bot,
    badgeBg: "bg-[#F5F3FF]",
    textColor: "text-[#4C1D95]",
    borderColor: "border-[#DDD6FE]",
    promptExamples: [
      "What is DiscoveryOS and what can Raja do?",
      "Can you explain the 7-stage research pipeline?",
      "What keyboard shortcuts are available?",
    ],
  },
  {
    id: "hypothesis",
    name: "Hypothesis Critic",
    role: "Bayesian Falsification Architect",
    icon: FlaskConical,
    badgeBg: "bg-[#ECFDF5]",
    textColor: "text-[#065F46]",
    borderColor: "border-[#A7F3D0]",
    promptExamples: [
      "How are novel research hypotheses generated and scored?",
      "How do I interpret the Citation & Knowledge Graph?",
      "How do I identify high-impact scientific research gaps?",
    ],
  },
  {
    id: "patent",
    name: "Patent Screener",
    role: "Prior-Art & FTO Examiner",
    icon: FileCheck2,
    badgeBg: "bg-[#F0F9FF]",
    textColor: "text-[#0284C7]",
    borderColor: "border-[#BAE6FD]",
    promptExamples: [
      "How does Raja screen patents and check novelty?",
      "Evaluate Freedom-to-Operate (FTO) risks",
      "Structure independent claims for this technology",
    ],
  },
  {
    id: "protocol",
    name: "Protocol Architect",
    role: "In Silico & Assay Designer",
    icon: TestTube2,
    badgeBg: "bg-[#FFFBEB]",
    textColor: "text-[#D97706]",
    borderColor: "border-[#FDE68A]",
    promptExamples: [
      "How do I create and simulate laboratory protocols?",
      "Design a 4-week validation experiment protocol",
      "Specify required lab equipment and reagent list",
    ],
  },
];

export function ChatbotDrawer() {
  const router = useRouter();
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [isQuestionsTrayOpen, setIsQuestionsTrayOpen] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<"all" | "platform" | "science" | "patents">("all");
  const [activePersona, setActivePersona] = useState<string>("general");
  const [inputMessage, setInputMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isAutoTyping, setIsAutoTyping] = useState(false);
  const [copiedMessageId, setCopiedMessageId] = useState<string | null>(null);
  const [askedPromptIds, setAskedPromptIds] = useState<string[]>([]);

  // Project discovery so Raja always has live project grounding across any page
  const [projects, setProjects] = useState<Array<{ id: string; title: string; workflow_stage: string }>>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<string>("");

  useEffect(() => {
    async function loadProjects() {
      try {
        const res = await fetchApi<any>("/api/projects/");
        const list = Array.isArray(res) ? res : res?.results || [];
        setProjects(list);
        if (list.length > 0 && !selectedProjectId) {
          setSelectedProjectId(list[0].id);
        }
      } catch (e) {
        // Silently catch
      }
    }
    loadProjects();
  }, []);

  // Extract project_id if user is currently inside a project detail page (/dashboard/projects/[id])
  const activeProjectId = useMemo(() => {
    const match = pathname.match(/\/dashboard\/projects\/([a-zA-Z0-9-]+)/);
    return match ? match[1] : undefined;
  }, [pathname]);

  const currentProjectId = activeProjectId || selectedProjectId;
  const currentProject = projects.find((p) => p.id === currentProjectId);

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome-1",
      role: "assistant",
      content:
        "### 🤖 Welcome to Raja, your AI Research Co-Pilot!\n\nI am **Raja**, your autonomous multi-agent co-pilot. I evaluate scientific literature, stress-test Bayesian hypotheses, screen patent prior-art, and design experimental protocols.\n\n*All automated questions are displayed below and in the Questions Tray — choose **⚡ Ask** to run instantly or **✍️ Auto-Type** to preview:*",
      persona: "general",
      suggested_actions: [
        { label: "Explore Knowledge Base", action: "nav:/dashboard/knowledge" },
        { label: "Formulate Hypotheses", action: "nav:/dashboard/hypotheses" },
      ],
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    },
  ]);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const autoTypeTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Filtered automated questions based on active category tab
  const filteredQuestions = useMemo(() => {
    if (selectedCategory === "all") return ALL_AUTOMATED_QUESTIONS;
    return ALL_AUTOMATED_QUESTIONS.filter((q) => q.category === selectedCategory);
  }, [selectedCategory]);

  // Count unasked questions
  const remainingCount = useMemo(() => {
    return ALL_AUTOMATED_QUESTIONS.filter((q) => !askedPromptIds.includes(q.id)).length;
  }, [askedPromptIds]);

  // Auto-scroll messages to bottom
  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, isOpen]);

  // Global keyboard shortcut to toggle chatbot (Alt+C)
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.altKey && (e.key === "c" || e.key === "C")) {
        e.preventDefault();
        setIsOpen((prev) => !prev);
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  // Auto-Typing Method for Prompts: types out sample prompts into chat input character-by-character
  const autoTypePrompt = useCallback((promptText: string, speedMs: number = 16) => {
    if (autoTypeTimerRef.current) clearInterval(autoTypeTimerRef.current);
    setIsAutoTyping(true);
    setInputMessage("");
    let charIndex = 0;

    autoTypeTimerRef.current = setInterval(() => {
      charIndex += 1;
      setInputMessage(promptText.slice(0, charIndex));

      if (charIndex >= promptText.length) {
        if (autoTypeTimerRef.current) clearInterval(autoTypeTimerRef.current);
        setIsAutoTyping(false);
        inputRef.current?.focus();
      }
    }, speedMs);
  }, []);

  // Send message to backend (Persistent tray remains open and updates asked list!)
  const handleSendMessage = async (textToSend?: string, questionId?: string) => {
    const text = (textToSend || inputMessage).trim();
    if (!text || isLoading) return;

    if (autoTypeTimerRef.current) clearInterval(autoTypeTimerRef.current);
    setIsAutoTyping(false);

    if (questionId && !askedPromptIds.includes(questionId)) {
      setAskedPromptIds((prev) => [...prev, questionId]);
    } else {
      // Find matching question by prompt text
      const matched = ALL_AUTOMATED_QUESTIONS.find(
        (q) => q.prompt.toLowerCase() === text.toLowerCase() || text.toLowerCase().includes(q.title.toLowerCase())
      );
      if (matched && !askedPromptIds.includes(matched.id)) {
        setAskedPromptIds((prev) => [...prev, matched.id]);
      }
    }

    const userMessage: ChatMessage = {
      id: `user-${Date.now()}`,
      role: "user",
      content: text,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInputMessage("");
    setIsLoading(true);

    try {
      const res = await fetchApi<{
        response: string;
        persona: string;
        suggested_actions?: Array<{ label: string; action: string }>;
        timestamp: string;
      }>("/api/chat/", {
        method: "POST",
        body: JSON.stringify({
          message: text,
          project_id: currentProjectId,
          persona: activePersona,
          history: messages.slice(-6).map((m) => ({
            role: m.role,
            content: m.content,
          })),
        }),
      });

      const assistantMessage: ChatMessage = {
        id: `assistant-${Date.now()}`,
        role: "assistant",
        content: res.response,
        persona: activePersona as any,
        suggested_actions: res.suggested_actions || [],
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      };

      setMessages((prev) => [...prev, assistantMessage]);
    } catch (err) {
      const errorMessage: ChatMessage = {
        id: `err-${Date.now()}`,
        role: "assistant",
        content:
          "⚠️ **Connection Notice**: Unable to reach backend AI reasoning gateway. Please check your network or login session.",
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      };
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleActionClick = (action: string) => {
    if (action.startsWith("nav:")) {
      const route = action.replace("nav:", "");
      router.push(route);
    } else if (action === "sys:shortcuts_modal") {
      window.dispatchEvent(
        new CustomEvent("discoveryos:automation", {
          detail: { action: "sys:shortcuts_modal", timestamp: Date.now() },
        })
      );
    }
  };

  const handleCopyMessage = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedMessageId(id);
    setTimeout(() => setCopiedMessageId(null), 2000);
  };

  const handleResetChat = () => {
    setMessages([
      {
        id: "welcome-reset",
        role: "assistant",
        content:
          "### 🔄 Session Refreshed\n\nI am **Raja**, ready to assist with your next discovery question, literature search, or hypothesis formulation!",
        persona: "general",
        suggested_actions: [
          { label: "Explore Knowledge Base", action: "nav:/dashboard/knowledge" },
          { label: "Formulate Hypotheses", action: "nav:/dashboard/hypotheses" },
        ],
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      },
    ]);
    setAskedPromptIds([]);
  };

  const currentPersonaConfig =
    PERSONAS.find((p) => p.id === activePersona) || PERSONAS[0];
  const PersonaIcon = currentPersonaConfig.icon;

  return (
    <>
      {/* Floating Chat Trigger Button */}
      {!isOpen && (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className="fixed bottom-6 right-6 z-40 flex items-center gap-2.5 px-4 py-3 rounded-full bg-[#4C1D95] hover:bg-[#3B0764] text-white shadow-2xl transition-all hover:scale-105 group border border-white/20 cursor-pointer animate-fade-in"
          aria-label="Open Raja AI Research Co-Pilot Chatbot"
        >
          <div className="relative">
            <Bot className="w-5 h-5 text-white group-hover:rotate-12 transition-transform" />
            <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-[#10B981] animate-pulse ring-2 ring-white" />
          </div>
          <span className="text-xs font-bold tracking-wide hidden sm:inline">
            Raja AI Co-Pilot
          </span>
          <kbd className="hidden md:inline text-[9px] font-mono px-1.5 py-0.5 rounded bg-black/30 text-white/90 border border-white/20">
            Alt+C
          </kbd>
        </button>
      )}

      {/* Floating Chat Drawer Window */}
      {isOpen && (
        <div
          className={`fixed z-50 transition-all duration-300 flex flex-col bg-white rounded-3xl border border-[#CBD5E1] shadow-2xl text-[#0F172A] overflow-hidden ${
            isExpanded
              ? "inset-3 sm:inset-8"
              : "bottom-5 right-5 w-[94vw] sm:w-[490px] md:w-[540px] h-[660px] max-h-[90vh]"
          }`}
        >
          {/* Drawer Header */}
          <div className="p-3 bg-[#FAF8FF] border-b border-[#EDE9FE] flex items-center justify-between gap-2 select-none">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="p-2 rounded-xl bg-[#4C1D95] text-white shadow-xs shrink-0">
                <PersonaIcon className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <h3 className="text-xs font-bold text-[#0F172A] truncate">
                    Raja - AI Research Co-Pilot
                  </h3>
                  <Badge variant="primary" size="sm" dot>
                    Active
                  </Badge>
                </div>
                {/* Active Project Grounding Indicator */}
                <div className="flex items-center gap-1 text-[10px] text-[#64748B] truncate mt-0.5">
                  <span className="font-semibold text-[#4C1D95]">Project:</span>
                  {projects.length > 1 && !activeProjectId ? (
                    <select
                      value={currentProjectId}
                      onChange={(e) => setSelectedProjectId(e.target.value)}
                      className="bg-transparent font-medium text-[#0F172A] underline cursor-pointer outline-none max-w-[160px] truncate"
                    >
                      {projects.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.title}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <span className="truncate max-w-[170px]" title={currentProject?.title}>
                      {currentProject?.title || "Global Scientific Co-Pilot"}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1">
              {/* Questions Tray Toggle */}
              <button
                type="button"
                onClick={() => setIsQuestionsTrayOpen((prev) => !prev)}
                className={`px-2 py-1 rounded-lg transition-colors flex items-center gap-1.5 text-[11px] font-mono font-bold cursor-pointer ${
                  isQuestionsTrayOpen
                    ? "bg-[#4C1D95] text-white shadow-xs"
                    : "bg-[#F5F3FF] text-[#4C1D95] hover:bg-[#EDE9FE] border border-[#DDD6FE]"
                }`}
                title="Toggle Automated Questions Shelf"
              >
                <HelpCircle className="w-3.5 h-3.5" />
                <span>Questions</span>
                <span className="px-1 py-0.2 rounded-full bg-white/20 text-[9px]">
                  {remainingCount}
                </span>
                {isQuestionsTrayOpen ? (
                  <ChevronUp className="w-3 h-3" />
                ) : (
                  <ChevronDown className="w-3 h-3" />
                )}
              </button>

              <button
                type="button"
                onClick={handleResetChat}
                className="p-1.5 rounded-lg text-[#64748B] hover:text-[#0F172A] hover:bg-[#F1F5F9] transition-colors cursor-pointer"
                title="Reset conversation"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={() => setIsExpanded((prev) => !prev)}
                className="p-1.5 rounded-lg text-[#64748B] hover:text-[#0F172A] hover:bg-[#F1F5F9] transition-colors hidden sm:inline-flex cursor-pointer"
                title={isExpanded ? "Restore compact size" : "Expand window"}
              >
                {isExpanded ? (
                  <Minimize2 className="w-3.5 h-3.5" />
                ) : (
                  <Maximize2 className="w-3.5 h-3.5" />
                )}
              </button>

              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="p-1.5 rounded-lg text-[#64748B] hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                title="Close chat"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Persona Switcher Strip */}
          <div className="px-3 py-1.5 bg-[#FAF8FF] border-b border-[#EDE9FE] flex items-center gap-1.5 overflow-x-auto text-[11px] font-mono">
            {PERSONAS.map((p) => {
              const Icon = p.icon;
              const isActive = activePersona === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setActivePersona(p.id)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-semibold whitespace-nowrap transition-all cursor-pointer ${
                    isActive
                      ? "bg-[#4C1D95] text-white shadow-xs"
                      : "bg-white text-[#475569] hover:text-[#0F172A] border border-[#CBD5E1]"
                  }`}
                >
                  <Icon className="w-3 h-3" />
                  <span>{p.name}</span>
                </button>
              );
            })}
          </div>

          {/* Persistent Automated Questions Shelf with Category Filters */}
          {isQuestionsTrayOpen && (
            <div className="p-3 bg-[#F8FAFC] border-b border-[#EDE9FE] max-h-64 overflow-y-auto space-y-2.5 animate-fade-in shadow-inner text-xs">
              {/* Category Tabs & Status */}
              <div className="flex items-center justify-between gap-1 flex-wrap">
                <div className="flex items-center gap-1 overflow-x-auto text-[10px] font-mono">
                  {(
                    [
                      { id: "all", label: "All Questions", count: ALL_AUTOMATED_QUESTIONS.length },
                      { id: "platform", label: "🧭 Platform", count: 4 },
                      { id: "science", label: "🔬 Hypotheses", count: 3 },
                      { id: "patents", label: "📜 Patents & Lab", count: 3 },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setSelectedCategory(tab.id)}
                      className={`px-2 py-0.5 rounded-md font-bold transition-all cursor-pointer ${
                        selectedCategory === tab.id
                          ? "bg-[#4C1D95] text-white shadow-2xs"
                          : "bg-white text-[#475569] hover:text-[#0F172A] border border-[#CBD5E1]"
                      }`}
                    >
                      {tab.label} ({tab.count})
                    </button>
                  ))}
                </div>

                <div className="text-[10px] font-mono text-[#64748B] flex items-center gap-1">
                  <span>Remaining:</span>
                  <span className="font-bold text-[#4C1D95]">{remainingCount}</span>
                </div>
              </div>

              {/* Full Question Cards Grid */}
              <div className="grid grid-cols-1 gap-2">
                {filteredQuestions.map((q) => {
                  const isAsked = askedPromptIds.includes(q.id);
                  return (
                    <div
                      key={q.id}
                      className={`p-2.5 rounded-xl border transition-all flex flex-col gap-1.5 shadow-2xs group ${
                        isAsked
                          ? "bg-[#F1F5F9]/60 border-[#CBD5E1] opacity-80"
                          : "bg-white border-[#EDE9FE] hover:border-[#4C1D95]"
                      }`}
                    >
                      {/* Category Tag & Header */}
                      <div className="flex items-center justify-between gap-2">
                        <span className="px-1.5 py-0.2 rounded text-[9px] font-mono font-bold bg-[#F5F3FF] text-[#4C1D95] border border-[#DDD6FE]">
                          {q.categoryLabel}
                        </span>
                        {isAsked && (
                          <span className="inline-flex items-center gap-0.5 text-[9px] font-mono font-bold text-[#059669]">
                            <CheckCircle2 className="w-3 h-3 text-[#059669]" />
                            <span>Asked</span>
                          </span>
                        )}
                      </div>

                      {/* Full Untruncated Question Text */}
                      <div className="font-bold text-[#0F172A] text-xs leading-snug break-words group-hover:text-[#4C1D95] transition-colors">
                        {q.title}
                      </div>

                      {/* Full Question Prompt & Scope */}
                      <p className="text-[10px] text-[#64748B] leading-relaxed break-words">
                        {q.description}
                      </p>

                      {/* Dual Action Buttons */}
                      <div className="flex items-center justify-end gap-1.5 pt-1.5 border-t border-[#F1F5F9] mt-0.5">
                        <button
                          type="button"
                          onClick={() => autoTypePrompt(q.prompt)}
                          className="px-2 py-1 rounded-md text-[10px] font-mono text-[#64748B] hover:text-[#4C1D95] hover:bg-[#F5F3FF] transition-colors cursor-pointer border border-[#CBD5E1] flex items-center gap-1"
                          title="Auto-type character by character into the input"
                        >
                          <span>✍️ Auto-Type</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSendMessage(q.prompt, q.id)}
                          className="px-2.5 py-1 rounded-md bg-[#4C1D95] hover:bg-[#3B0764] text-white text-[10px] font-mono font-bold transition-all shadow-2xs cursor-pointer flex items-center gap-1 hover:scale-102"
                          title="Ask question immediately"
                        >
                          <Zap className="w-3 h-3 text-amber-300" />
                          <span>⚡ Ask Instantly</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Messages Feed Area */}
          <div className="flex-1 p-4 overflow-y-auto space-y-3.5 bg-[#F8FAFC] text-xs">
            {messages.map((msg) => {
              const isUser = msg.role === "user";
              return (
                <div key={msg.id} className="space-y-2">
                  <div
                    className={`flex gap-2.5 ${isUser ? "justify-end" : "justify-start"}`}
                  >
                    {!isUser && (
                      <div className="w-6 h-6 rounded-full bg-[#4C1D95] text-white flex items-center justify-center text-[10px] font-bold shrink-0 mt-1 shadow-2xs">
                        <Bot className="w-3.5 h-3.5" />
                      </div>
                    )}

                    <div className="space-y-1.5 max-w-[88%]">
                      <div
                        className={`p-3 rounded-2xl border transition-all ${
                          isUser
                            ? "bg-[#4C1D95] text-white border-[#4C1D95] rounded-br-xs shadow-xs"
                            : "bg-white text-[#0F172A] border-[#EDE9FE] rounded-bl-xs shadow-2xs"
                        }`}
                      >
                        {/* Rich Structured Content Formatting */}
                        <div className="leading-relaxed whitespace-pre-wrap font-sans text-xs space-y-2 break-words">
                          <StructuredChatMessage
                            content={msg.content}
                            isUser={isUser}
                            onActionClick={handleActionClick}
                          />
                        </div>

                        {/* Suggested Action Buttons if any */}
                        {msg.suggested_actions && msg.suggested_actions.length > 0 && (
                          <div className="pt-2 mt-2 border-t border-[#EDE9FE] flex flex-wrap gap-1.5">
                            {msg.suggested_actions.map((act, i) => (
                              <button
                                key={i}
                                type="button"
                                onClick={() => handleActionClick(act.action)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#FAF5FF] hover:bg-[#EDE9FE] text-[#4C1D95] border border-[#DDD6FE] text-[10px] font-mono font-bold transition-all shadow-2xs cursor-pointer hover:scale-105"
                              >
                                <span>{act.label}</span>
                                <ArrowRight className="w-2.5 h-2.5 text-[#4C1D95]" />
                              </button>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Metadata & Copy action */}
                      <div
                        className={`flex items-center gap-2 text-[10px] font-mono text-[#64748B] ${
                          isUser ? "justify-end" : "justify-start"
                        }`}
                      >
                        <span>{msg.timestamp}</span>
                        {!isUser && (
                          <button
                            type="button"
                            onClick={() => handleCopyMessage(msg.id, msg.content)}
                            className="hover:text-[#4C1D95] flex items-center gap-0.5 cursor-pointer"
                            title="Copy message"
                          >
                            {copiedMessageId === msg.id ? (
                              <Check className="w-2.5 h-2.5 text-[#059669]" />
                            ) : (
                              <Copy className="w-2.5 h-2.5" />
                            )}
                          </button>
                        )}
                      </div>
                    </div>

                    {isUser && (
                      <div className="w-6 h-6 rounded-full bg-[#6D28D9] text-white flex items-center justify-center text-[10px] font-bold shrink-0 mt-1 shadow-2xs">
                        <User className="w-3.5 h-3.5" />
                      </div>
                    )}
                  </div>
                </div>
              );
            })}

            {isLoading && (
              <div className="flex items-center gap-2 text-xs text-[#4C1D95] font-mono p-2.5 bg-[#FAF5FF] rounded-xl border border-[#EDE9FE] w-fit animate-pulse">
                <Sparkles className="w-3.5 h-3.5 text-[#4C1D95] animate-spin" />
                <span>Raja is formulating scientific reasoning...</span>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Quick Questions & Unasked Queries Strip */}
          <div className="px-3 py-2 bg-[#FAF8FF] border-t border-[#EDE9FE] space-y-1.5">
            <div className="flex items-center justify-between text-[10px] font-mono">
              <span className="font-bold text-[#4C1D95] flex items-center gap-1">
                <Sparkles className="w-3 h-3 text-[#4C1D95]" />
                <span>Quick Research Queries ({remainingCount} remaining):</span>
              </span>
              <button
                type="button"
                onClick={() => setIsQuestionsTrayOpen((prev) => !prev)}
                className="text-[#4C1D95] hover:underline font-bold cursor-pointer"
              >
                {isQuestionsTrayOpen ? "▲ Hide Catalog" : "▼ View All Queries"}
              </button>
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-[10px] font-mono">
              {ALL_AUTOMATED_QUESTIONS.filter((q) => !askedPromptIds.includes(q.id))
                .slice(0, 6)
                .map((q) => (
                  <div
                    key={q.id}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white hover:bg-[#F5F3FF] text-[#0F172A] border border-[#CBD5E1] whitespace-nowrap transition-all shadow-2xs group"
                  >
                    <button
                      type="button"
                      onClick={() => handleSendMessage(q.prompt, q.id)}
                      className="font-bold text-[#4C1D95] hover:underline cursor-pointer flex items-center gap-1"
                      title={`⚡ Ask: ${q.title}`}
                    >
                      <Zap className="w-2.5 h-2.5 text-amber-500" />
                      <span>{q.title}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => autoTypePrompt(q.prompt)}
                      className="text-[#64748B] hover:text-[#4C1D95] ml-1 pl-1 border-l border-[#CBD5E1] cursor-pointer"
                      title="✍️ Auto-Type into input"
                    >
                      ✍️
                    </button>
                  </div>
                ))}
              {remainingCount === 0 && (
                <div className="text-[10px] font-mono text-[#059669] italic py-0.5">
                  ✓ All automated research questions explored!
                </div>
              )}
            </div>
          </div>

          {/* Input Area */}
          <div className="p-3 bg-[#FAF8FF] border-t border-[#EDE9FE] flex items-center gap-2">
            <div className="relative flex-1">
              <input
                ref={inputRef}
                type="text"
                value={inputMessage}
                onChange={(e) => setInputMessage(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={`Ask ${currentPersonaConfig.name}... (or click any question above)`}
                disabled={isLoading}
                className="w-full bg-white border border-[#CBD5E1] focus:border-[#4C1D95] rounded-xl px-3.5 py-2 text-xs text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:ring-1 focus:ring-[#4C1D95]/30 font-medium"
              />
              {isAutoTyping && (
                <span className="absolute right-3 top-1/2 -translate-y-1/2 w-1.5 h-3.5 bg-[#4C1D95] animate-pulse rounded-xs" />
              )}
            </div>

            <Button
              variant="primary"
              size="sm"
              onClick={() => handleSendMessage()}
              disabled={!inputMessage.trim() || isLoading}
              className="h-8 w-8 p-0 rounded-xl flex items-center justify-center shrink-0 bg-[#4C1D95] hover:bg-[#3B0764] text-white"
              title="Send message"
            >
              <Send className="w-3.5 h-3.5" />
            </Button>
          </div>
        </div>
      )}
    </>
  );
}
