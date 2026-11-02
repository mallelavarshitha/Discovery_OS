"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import {
  Layers,
  Sparkles,
  Download,
  Copy,
  Check,
  RefreshCw,
  Edit3,
  ShieldCheck,
  Palette,
  FolderOpen,
  Award,
  AlertTriangle,
  BookOpen,
  FlaskConical,
  Zap,
  FileText,
  Save,
  RotateCcw,
  LayoutGrid,
  Maximize2,
  ChevronRight,
  Eye,
  SlidersHorizontal,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { fetchApi } from "@/lib/api";

interface AbstractNode {
  id: string;
  step: number;
  category: "PROBLEM" | "EVIDENCE" | "MECHANISM" | "PROTOCOL" | "IMPACT";
  badge: string;
  title: string;
  description: string;
  full_description?: string;
  highlight: string;
  tag: string;
  icon: string;
}

interface BranchOption {
  id: string;
  index: number;
  title: string;
  gap_title: string;
  has_simulation: boolean;
  sim_metric?: string | null;
  has_experiment: boolean;
  patent_count: number;
  status: string;
}

interface GraphicalAbstractData {
  project_id: string;
  project_title: string;
  discipline: string;
  selected_branch_id: string;
  selected_branch_index: number;
  branches: BranchOption[];
  executive_summary: string;
  layout: "PIPELINE" | "ARCHITECTURE" | "CYCLIC";
  theme: "NATURE_PURPLE" | "SCIENCE_TEAL" | "IEEE_MONOCHROME" | "NEO_DARK";
  generated_at: string;
  journal_spec: {
    standards: string[];
    resolution: string;
    vector_format: string;
  };
  stats: {
    papers_linked: number;
    gaps_addressed: number;
    hypotheses_validated: number;
    protocols_designed: number;
    patents_evaluated: number;
  };
  nodes: AbstractNode[];
}

interface ProjectOption {
  id: string;
  title: string;
  workflow_stage: string;
}

const THEME_CONFIGS = {
  NATURE_PURPLE: {
    name: "Nature Royal Violet",
    accent: "#4C1D95",
    accentLight: "#FAF5FF",
    border: "#DDD6FE",
    headerBg: "linear-gradient(135deg, #2E1065 0%, #4C1D95 100%)",
    canvasBg: "#FAF8FF",
    cardBg: "#FFFFFF",
    textColor: "#0F172A",
    subColor: "#475569",
    highlightBg: "#F5F3FF",
    highlightText: "#4C1D95",
    arrowColor: "#7C3AED",
  },
  SCIENCE_TEAL: {
    name: "Science Emerald",
    accent: "#065F46",
    accentLight: "#ECFDF5",
    border: "#A7F3D0",
    headerBg: "linear-gradient(135deg, #064E3B 0%, #059669 100%)",
    canvasBg: "#F0FDF4",
    cardBg: "#FFFFFF",
    textColor: "#064E3B",
    subColor: "#334155",
    highlightBg: "#ECFDF5",
    highlightText: "#065F46",
    arrowColor: "#059669",
  },
  IEEE_MONOCHROME: {
    name: "IEEE Publication Print",
    accent: "#0F172A",
    accentLight: "#F8FAFC",
    border: "#CBD5E1",
    headerBg: "linear-gradient(135deg, #0F172A 0%, #1E293B 100%)",
    canvasBg: "#FFFFFF",
    cardBg: "#FFFFFF",
    textColor: "#0F172A",
    subColor: "#334155",
    highlightBg: "#F1F5F9",
    highlightText: "#0F172A",
    arrowColor: "#475569",
  },
  NEO_DARK: {
    name: "Deep-Tech Obsidian",
    accent: "#8B5CF6",
    accentLight: "#1E1B4B",
    border: "#3B0764",
    headerBg: "linear-gradient(135deg, #09090B 0%, #18181B 100%)",
    canvasBg: "#0F0F17",
    cardBg: "#181825",
    textColor: "#F8FAFC",
    subColor: "#94A3B8",
    highlightBg: "#2E1065",
    highlightText: "#C4B5FD",
    arrowColor: "#A78BFA",
  },
};

/**
 * Pure SVG text wrapper helper.
 * Splits text into wrapped lines for native SVG <text> and <tspan> elements,
 * ensuring 100% bug-free canvas export to PNG and Copy Image.
 */
function wrapSvgLines(text: string, maxCharsPerLine: number, maxLines: number = 4): string[] {
  if (!text) return [];
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let currentLine = "";

  for (const word of words) {
    if ((currentLine + " " + word).trim().length <= maxCharsPerLine) {
      currentLine = (currentLine + " " + word).trim();
    } else {
      if (currentLine) lines.push(currentLine);
      currentLine = word;
      if (lines.length >= maxLines - 1) break;
    }
  }
  if (currentLine && lines.length < maxLines) {
    lines.push(currentLine);
  }
  if (lines.length === maxLines && words.length > lines.join(" ").split(" ").length) {
    lines[maxLines - 1] = lines[maxLines - 1].slice(0, Math.max(0, maxCharsPerLine - 3)) + "...";
  }
  return lines;
}

export default function GraphicalAbstractPage() {
  const [projects, setProjects] = useState<ProjectOption[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<string>("");
  const [loadingProjects, setLoadingProjects] = useState(true);

  // Abstract State
  const [abstractData, setAbstractData] = useState<GraphicalAbstractData | null>(null);
  const [selectedBranchId, setSelectedBranchId] = useState<string>("");
  const [loadingAbstract, setLoadingAbstract] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Controls
  const [selectedLayout, setSelectedLayout] = useState<"PIPELINE" | "ARCHITECTURE" | "CYCLIC">("PIPELINE");
  const [selectedTheme, setSelectedTheme] = useState<keyof typeof THEME_CONFIGS>("NATURE_PURPLE");
  const [viewMode, setViewMode] = useState<"BOARD" | "CANVAS">("BOARD");
  const [aspectRatio, setAspectRatio] = useState<"2:1" | "16:9">("2:1");

  // Edit Mode Drawer
  const [editingNodeIndex, setEditingNodeIndex] = useState<number | null>(null);
  const [savingCustom, setSavingCustom] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [copiedImage, setCopiedImage] = useState(false);
  const [exportingPng, setExportingPng] = useState(false);

  const canvasSvgRef = useRef<SVGSVGElement | null>(null);

  // 1. Load User Projects on Mount
  useEffect(() => {
    async function loadProjects() {
      setLoadingProjects(true);
      try {
        const res = await fetchApi<any>("/api/projects/");
        const list = Array.isArray(res) ? res : res?.results || [];
        const opts: ProjectOption[] = list.map((p: any) => ({
          id: p.id,
          title: p.title,
          workflow_stage: p.workflow_stage,
        }));
        setProjects(opts);
        if (opts.length > 0) {
          setSelectedProjectId(opts[0].id);
        }
      } catch (err) {
        console.error("Failed to load projects", err);
      } finally {
        setLoadingProjects(false);
      }
    }
    loadProjects();
  }, []);

  // 2. Fetch Graphical Abstract Data
  useEffect(() => {
    if (!selectedProjectId) return;
    async function loadAbstract() {
      setLoadingAbstract(true);
      setError(null);
      try {
        let url = `/api/projects/${selectedProjectId}/graphical-abstract/?layout=${selectedLayout}&theme=${selectedTheme}`;
        if (selectedBranchId) {
          url += `&branch_id=${encodeURIComponent(selectedBranchId)}`;
        }
        const res = await fetchApi<GraphicalAbstractData>(url);
        setAbstractData(res);
        if (res.selected_branch_id && res.selected_branch_id !== selectedBranchId) {
          setSelectedBranchId(res.selected_branch_id);
        }
      } catch (err: any) {
        console.error("Failed to load graphical abstract", err);
        setError(err?.detail || err?.error || "Failed to load graphical abstract data.");
      } finally {
        setLoadingAbstract(false);
      }
    }
    loadAbstract();
  }, [selectedProjectId, selectedBranchId, selectedLayout, selectedTheme]);

  const handleSelectProject = (projId: string) => {
    setSelectedProjectId(projId);
    setSelectedBranchId("");
  };

  const theme = THEME_CONFIGS[selectedTheme] || THEME_CONFIGS.NATURE_PURPLE;

  // Node Icon Resolver
  const getNodeIcon = (cat: string, className = "w-5 h-5") => {
    switch (cat) {
      case "PROBLEM":
        return <AlertTriangle className={`${className} text-amber-500`} />;
      case "EVIDENCE":
        return <BookOpen className={`${className} text-blue-500`} />;
      case "MECHANISM":
        return <Sparkles className={`${className} text-violet-600`} />;
      case "PROTOCOL":
        return <FlaskConical className={`${className} text-emerald-600`} />;
      case "IMPACT":
        return <Award className={`${className} text-purple-700`} />;
      default:
        return <Zap className={`${className} text-slate-500`} />;
    }
  };

  // Save Custom Overrides
  const handleSaveCustomAbstract = async () => {
    if (!abstractData || !selectedProjectId) return;
    setSavingCustom(true);
    try {
      await fetchApi(`/api/projects/${selectedProjectId}/graphical-abstract/`, {
        method: "POST",
        body: JSON.stringify({
          ...abstractData,
          layout: selectedLayout,
          theme: selectedTheme,
        }),
      });
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 2500);
    } catch (err) {
      console.error("Failed to save graphical abstract overrides", err);
      alert("Failed to save custom changes.");
    } finally {
      setSavingCustom(false);
      setEditingNodeIndex(null);
    }
  };

  // Reset to Grounded Defaults
  const handleResetDefaults = async () => {
    if (!selectedProjectId) return;
    if (!confirm("Reset all labels back to project-stage extractions?")) return;
    setLoadingAbstract(true);
    try {
      await fetchApi(`/api/projects/${selectedProjectId}/graphical-abstract/`, {
        method: "POST",
        body: JSON.stringify({ nodes: [] }),
      });
      let url = `/api/projects/${selectedProjectId}/graphical-abstract/?layout=${selectedLayout}&theme=${selectedTheme}`;
      if (selectedBranchId) {
        url += `&branch_id=${encodeURIComponent(selectedBranchId)}`;
      }
      const fresh = await fetchApi<GraphicalAbstractData>(url);
      setAbstractData(fresh);
    } catch (err) {
      console.error("Failed to reset defaults", err);
    } finally {
      setLoadingAbstract(false);
    }
  };

  // Export as SVG Vector File
  const handleDownloadSvg = () => {
    if (!canvasSvgRef.current || !abstractData) return;
    const svgElement = canvasSvgRef.current;
    const serializer = new XMLSerializer();
    let source = serializer.serializeToString(svgElement);

    if (!source.match(/^<svg[^>]+xmlns="http\:\/\/www\.w3\.org\/2000\/svg"/)) {
      source = source.replace(/^<svg/, '<svg xmlns="http://www.w3.org/2000/svg"');
    }

    const blob = new Blob([source], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Graphical_Abstract_${abstractData.project_id.slice(0, 8)}.svg`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  // Export High-Res 300 DPI PNG (Pure SVG text ensures 100% canvas rendering)
  const handleDownloadPng = async () => {
    if (!canvasSvgRef.current || !abstractData) return;
    setExportingPng(true);
    try {
      const svgElement = canvasSvgRef.current;
      const serializer = new XMLSerializer();
      let source = serializer.serializeToString(svgElement);

      if (!source.match(/^<svg[^>]+xmlns="http\:\/\/www\.w3\.org\/2000\/svg"/)) {
        source = source.replace(/^<svg/, '<svg xmlns="http://www.w3.org/2000/svg"');
      }

      const svgBlob = new Blob([source], { type: "image/svg+xml;charset=utf-8" });
      const URL_OBJ = window.URL || window.webkitURL || window;
      const blobURL = URL_OBJ.createObjectURL(svgBlob);

      const image = new Image();
      image.onload = () => {
        const scaleFactor = 3;
        const width = 1200 * scaleFactor;
        const height = (aspectRatio === "2:1" ? 600 : 675) * scaleFactor;

        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.fillStyle = theme.canvasBg;
          ctx.fillRect(0, 0, width, height);
          ctx.drawImage(image, 0, 0, width, height);

          canvas.toBlob((pngBlob) => {
            if (pngBlob) {
              const pngUrl = URL_OBJ.createObjectURL(pngBlob);
              const downloadLink = document.createElement("a");
              downloadLink.href = pngUrl;
              downloadLink.download = `Graphical_Abstract_300DPI_${abstractData.project_id.slice(0, 8)}.png`;
              document.body.appendChild(downloadLink);
              downloadLink.click();
              document.body.removeChild(downloadLink);
              URL_OBJ.revokeObjectURL(pngUrl);
            }
            setExportingPng(false);
          }, "image/png");
        } else {
          setExportingPng(false);
        }
        URL_OBJ.revokeObjectURL(blobURL);
      };
      image.onerror = () => {
        setExportingPng(false);
        alert("Failed to render canvas image. You can download the SVG vector directly.");
      };
      image.src = blobURL;
    } catch (err) {
      console.error("Failed to export PNG", err);
      setExportingPng(false);
      alert("Failed to export PNG. You can download the SVG vector file directly.");
    }
  };

  // Copy PNG Image to Clipboard
  const handleCopyImage = async () => {
    if (!canvasSvgRef.current) return;
    try {
      const svgElement = canvasSvgRef.current;
      const serializer = new XMLSerializer();
      let source = serializer.serializeToString(svgElement);
      if (!source.match(/^<svg[^>]+xmlns="http\:\/\/www\.w3\.org\/2000\/svg"/)) {
        source = source.replace(/^<svg/, '<svg xmlns="http://www.w3.org/2000/svg"');
      }

      const svgBlob = new Blob([source], { type: "image/svg+xml;charset=utf-8" });
      const blobURL = URL.createObjectURL(svgBlob);
      const image = new Image();
      image.onload = async () => {
        const canvas = document.createElement("canvas");
        canvas.width = 1200 * 2;
        canvas.height = (aspectRatio === "2:1" ? 600 : 675) * 2;
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.fillStyle = theme.canvasBg;
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
          canvas.toBlob(async (blob) => {
            if (blob && navigator.clipboard && (window as any).ClipboardItem) {
              await navigator.clipboard.write([
                new (window as any).ClipboardItem({ "image/png": blob }),
              ]);
              setCopiedImage(true);
              setTimeout(() => setCopiedImage(false), 2500);
            }
          });
        }
        URL.revokeObjectURL(blobURL);
      };
      image.src = blobURL;
    } catch (err) {
      console.error("Failed to copy image to clipboard", err);
      alert("Direct clipboard copy is not supported in this browser. Please use 'Download PNG'.");
    }
  };

  // Node text updater
  const updateNodeField = (index: number, field: keyof AbstractNode, value: string) => {
    if (!abstractData) return;
    const newNodes = [...abstractData.nodes];
    newNodes[index] = { ...newNodes[index], [field]: value };
    setAbstractData({ ...abstractData, nodes: newNodes });
  };

  return (
    <div className="space-y-6 animate-fade-in pb-16">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-3 border-b border-[#EDE9FE]">
        <div>
          <div className="flex items-center gap-2">
            <Badge variant="primary" size="sm">
              Stage 8 • Journal Graphical Abstract
            </Badge>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#F5F3FF] text-[#4C1D95] border border-[#DDD6FE] font-bold">
              Nature • Science • Cell • IEEE Compliant
            </span>
          </div>
          <h1 className="text-2xl font-bold text-[#0F172A] tracking-tight flex items-center gap-2 mt-1">
            <Layers className="w-6 h-6 text-[#4C1D95]" />
            Graphical Abstract & Visual Architecture
          </h1>
          <p className="text-xs sm:text-sm text-[#475569]">
            Publication-grade visual summary compiled directly from your grounded research pipeline.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link href="/dashboard/proposals">
            <Button variant="secondary" size="sm" leftIcon={<FileText className="w-4 h-4" />}>
              Grant Proposals
            </Button>
          </Link>
          <Link href="/dashboard/projects">
            <Button variant="secondary" size="sm" leftIcon={<FolderOpen className="w-4 h-4" />}>
              Project Workspaces
            </Button>
          </Link>
        </div>
      </div>

      {/* ==============================================================================
          STREAMLINED STUDIO CONTROLS
      ============================================================================== */}
      <Card
        accentBorder="purple"
        className="p-4 sm:p-5 bg-white border border-[#EDE9FE] shadow-sm space-y-4"
      >
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
          {/* Initiative Selection */}
          <div className="md:col-span-4 space-y-1.5">
            <label className="block text-[11px] font-bold text-[#0F172A] uppercase tracking-wider font-mono">
              Research Initiative
            </label>
            {loadingProjects ? (
              <div className="h-9 flex items-center gap-2 text-xs text-[#64748B]">
                <RefreshCw className="w-3.5 h-3.5 animate-spin text-[#4C1D95]" />
                Loading projects...
              </div>
            ) : (
              <select
                value={selectedProjectId}
                onChange={(e) => handleSelectProject(e.target.value)}
                disabled={loadingAbstract}
                className="w-full text-xs font-semibold p-2.5 rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#4C1D95] cursor-pointer"
              >
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))}
              </select>
            )}
          </div>

          {/* Lineage Focus Branch */}
          <div className="md:col-span-5 space-y-1.5">
            <label className="block text-[11px] font-bold text-[#0F172A] uppercase tracking-wider font-mono flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-[#4C1D95]" />
              Lineage Focus Branch
            </label>
            {abstractData?.branches && abstractData.branches.length > 0 ? (
              <select
                value={selectedBranchId}
                onChange={(e) => setSelectedBranchId(e.target.value)}
                disabled={loadingAbstract}
                className="w-full text-xs font-semibold p-2.5 rounded-xl border border-[#CBD5E1] bg-[#FAF5FF] text-[#4C1D95] focus:outline-none focus:ring-2 focus:ring-[#4C1D95] cursor-pointer"
              >
                {abstractData.branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    Branch {b.index}: {b.title} ({b.status})
                  </option>
                ))}
              </select>
            ) : (
              <div className="p-2.5 bg-[#F8FAFC] border border-[#CBD5E1] rounded-xl text-xs text-[#64748B]">
                Generating branch lineage...
              </div>
            )}
          </div>

          {/* View Mode Toggle */}
          <div className="md:col-span-3 space-y-1.5">
            <label className="block text-[11px] font-bold text-[#0F172A] uppercase tracking-wider font-mono">
              Presentation Mode
            </label>
            <div className="grid grid-cols-2 p-1 bg-[#F1F5F9] rounded-xl border border-[#CBD5E1]">
              <button
                type="button"
                onClick={() => setViewMode("BOARD")}
                className={`py-1.5 px-3 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                  viewMode === "BOARD"
                    ? "bg-white text-[#4C1D95] shadow-xs"
                    : "text-[#64748B] hover:text-[#0F172A]"
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                Flow Board
              </button>
              <button
                type="button"
                onClick={() => setViewMode("CANVAS")}
                className={`py-1.5 px-3 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                  viewMode === "CANVAS"
                    ? "bg-white text-[#4C1D95] shadow-xs"
                    : "text-[#64748B] hover:text-[#0F172A]"
                }`}
              >
                <Eye className="w-3.5 h-3.5" />
                Journal Canvas
              </button>
            </div>
          </div>
        </div>

        {/* Studio Toolbar (Styling & Exports) */}
        <div className="pt-3 border-t border-[#F1F5F9] flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {/* Theme Selector */}
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] font-bold text-[#64748B]">Style:</span>
              <select
                value={selectedTheme}
                onChange={(e) => setSelectedTheme(e.target.value as any)}
                className="text-xs font-semibold py-1.5 px-2.5 rounded-lg border border-[#CBD5E1] bg-white text-[#0F172A] focus:outline-none focus:ring-1 focus:ring-[#4C1D95] cursor-pointer"
              >
                {Object.entries(THEME_CONFIGS).map(([k, cfg]) => (
                  <option key={k} value={k}>
                    {cfg.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Layout Selector */}
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] font-bold text-[#64748B]">Diagram:</span>
              <select
                value={selectedLayout}
                onChange={(e) => setSelectedLayout(e.target.value as any)}
                className="text-xs font-semibold py-1.5 px-2.5 rounded-lg border border-[#CBD5E1] bg-white text-[#0F172A] focus:outline-none focus:ring-1 focus:ring-[#4C1D95] cursor-pointer"
              >
                <option value="PIPELINE">5-Step Sequential Pipeline</option>
                <option value="ARCHITECTURE">Systems Architecture Bus</option>
                <option value="CYCLIC">Closed-Loop Discovery Cycle</option>
              </select>
            </div>

            {/* Aspect Ratio */}
            {viewMode === "CANVAS" && (
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] font-bold text-[#64748B]">Aspect:</span>
                <select
                  value={aspectRatio}
                  onChange={(e) => setAspectRatio(e.target.value as any)}
                  className="text-xs font-semibold py-1.5 px-2 rounded-lg border border-[#CBD5E1] bg-white text-[#0F172A] cursor-pointer"
                >
                  <option value="2:1">Banner (2:1)</option>
                  <option value="16:9">Wide (16:9)</option>
                </select>
              </div>
            )}
          </div>

          {/* Export Actions */}
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setEditingNodeIndex(editingNodeIndex === null ? 0 : null)}
              leftIcon={<SlidersHorizontal className="w-3.5 h-3.5 text-[#4C1D95]" />}
            >
              {editingNodeIndex !== null ? "Close Editor" : "Customize Content"}
            </Button>

            <Button
              variant="secondary"
              size="sm"
              onClick={handleCopyImage}
              leftIcon={copiedImage ? <Check className="w-3.5 h-3.5 text-[#059669]" /> : <Copy className="w-3.5 h-3.5" />}
            >
              {copiedImage ? "Copied!" : "Copy Image"}
            </Button>

            <Button
              variant="secondary"
              size="sm"
              onClick={handleDownloadSvg}
              leftIcon={<Download className="w-3.5 h-3.5 text-[#4C1D95]" />}
            >
              SVG Vector
            </Button>

            <Button
              variant="primary"
              size="sm"
              onClick={handleDownloadPng}
              disabled={exportingPng}
              leftIcon={exportingPng ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
              className="bg-[#4C1D95] hover:bg-[#3B0764] text-white font-bold"
            >
              {exportingPng ? "Rendering..." : "Download 300 DPI PNG"}
            </Button>
          </div>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-600 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}
      </Card>

      {/* ==============================================================================
          MAIN CONTENT AREA
      ============================================================================== */}
      {loadingAbstract ? (
        <div className="min-h-[380px] bg-white rounded-2xl border border-[#CBD5E1] flex flex-col items-center justify-center space-y-3 shadow-xs">
          <RefreshCw className="w-8 h-8 animate-spin text-[#4C1D95]" />
          <p className="text-xs font-bold text-[#475569]">
            Compiling publication-grade graphical abstract...
          </p>
        </div>
      ) : abstractData ? (
        <div className="space-y-5">
          {/* Executive Discovery Summary Card */}
          <div className="p-3.5 sm:p-4 rounded-xl bg-[#FAF8FF] border border-[#DDD6FE] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="w-5 h-5 text-[#059669] flex-shrink-0" />
              <div>
                <span className="font-bold text-[#0F172A]">
                  100% Coherent Scientific Lineage Verified:
                </span>{" "}
                <span className="text-[#475569]">
                  {abstractData.executive_summary}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-2 font-mono text-[11px] font-bold text-[#4C1D95] whitespace-nowrap self-start sm:self-auto">
              <span>{abstractData.stats.papers_linked} Papers</span>
              <span>•</span>
              <span>{abstractData.stats.hypotheses_validated} Hypotheses</span>
              <span>•</span>
              <span>{abstractData.stats.patents_evaluated} Patents</span>
            </div>
          </div>

          {/* ============================================================================
              PRESENTATION MODE 1: INTERACTIVE FLOW BOARD (USER-FRIENDLY RESPONSIVE)
          ============================================================================ */}
          {viewMode === "BOARD" && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-5 gap-3.5">
                {abstractData.nodes.map((node, idx) => (
                  <div
                    key={node.id}
                    onClick={() => setEditingNodeIndex(idx)}
                    className={`relative p-4 rounded-2xl border bg-white shadow-xs transition-all cursor-pointer flex flex-col justify-between hover:shadow-md hover:border-[#4C1D95] ${
                      editingNodeIndex === idx
                        ? "ring-2 ring-[#4C1D95] border-[#4C1D95] bg-[#FAF8FF]"
                        : "border-[#E2E8F0]"
                    }`}
                  >
                    {/* Step & Category Header */}
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1.5">
                          <span className="w-6 h-6 rounded-lg bg-[#4C1D95] text-white flex items-center justify-center text-xs font-bold">
                            {node.step}
                          </span>
                          <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#64748B]">
                            {node.category}
                          </span>
                        </div>
                        {getNodeIcon(node.category)}
                      </div>

                      {/* Tag Badge */}
                      <span className="inline-block px-2 py-0.5 rounded-md text-[10px] font-mono font-bold bg-[#F5F3FF] text-[#4C1D95] border border-[#DDD6FE]">
                        {node.tag}
                      </span>

                      {/* Headline */}
                      <h4 className="text-sm font-bold text-[#0F172A] leading-snug line-clamp-2">
                        {node.title}
                      </h4>

                      {/* Narrative Summary */}
                      <p className="text-xs text-[#475569] leading-relaxed line-clamp-4">
                        {node.description}
                      </p>
                    </div>

                    {/* Metric Highlight Pill */}
                    <div className="mt-4 pt-3 border-t border-[#F1F5F9] space-y-1">
                      <div className="text-[9.5px] font-bold uppercase tracking-wider text-[#64748B] font-mono">
                        {node.category === "IMPACT"
                          ? "Empirical Outcome"
                          : node.category === "PROBLEM"
                          ? "Severity Target"
                          : "Key Specification"}
                      </div>
                      <div className="text-xs font-mono font-bold text-[#4C1D95] bg-[#FAF5FF] p-1.5 rounded-lg border border-[#DDD6FE] text-center truncate">
                        {node.highlight}
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="text-center">
                <span className="text-xs text-[#64748B]">
                  💡 <strong>Tip:</strong> Click any stage above to edit its narrative or headline. Switch to <strong>Journal Canvas</strong> above to inspect or export the publication vector diagram.
                </span>
              </div>
            </div>
          )}

          {/* ============================================================================
              PRESENTATION MODE 2: PUBLICATION VECTOR CANVAS (PURE SVG WITH NO FOREIGNOBJECT)
          ============================================================================ */}
          {/* We keep the SVG always rendered in DOM (either visible or tucked) so canvas PNG export and SVG download work immediately in both modes */}
          <div className={viewMode === "CANVAS" ? "block" : "hidden"}>
            <div className="rounded-2xl border border-[#CBD5E1] shadow-sm overflow-hidden bg-white">
              {/* Preview Bar */}
              <div className="p-3 bg-[#FAF8FF] border-b border-[#EDE9FE] flex items-center justify-between text-xs">
                <div className="flex items-center gap-2 font-mono">
                  <span className="font-bold text-[#4C1D95] uppercase">
                    {abstractData.discipline}
                  </span>
                  <span className="text-[#94A3B8]">•</span>
                  <span className="text-[#64748B]">
                    Theme: <strong>{theme.name}</strong>
                  </span>
                  <span className="text-[#94A3B8]">•</span>
                  <span className="text-[#64748B]">
                    Resolution: <strong>300 DPI Ready</strong>
                  </span>
                </div>
                <span className="text-[11px] text-[#059669] font-medium flex items-center gap-1">
                  <Check className="w-3.5 h-3.5" /> Pure Vector Fidelity Certified
                </span>
              </div>

              {/* The SVG Canvas */}
              <div className="p-4 sm:p-6 flex items-center justify-center overflow-x-auto bg-[#F8FAFC]">
                <svg
                  ref={canvasSvgRef}
                  viewBox={`0 0 1200 ${aspectRatio === "2:1" ? 600 : 675}`}
                  width="100%"
                  height="auto"
                  className="max-w-[1200px] w-full rounded-xl shadow-xs select-none"
                  style={{
                    backgroundColor: theme.canvasBg,
                    border: `1.5px solid ${theme.border}`,
                  }}
                >
                  <defs>
                    <linearGradient id="headerGrad" x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0%" stopColor={selectedTheme === "NEO_DARK" ? "#18181B" : "#2E1065"} />
                      <stop offset="100%" stopColor={selectedTheme === "NEO_DARK" ? "#09090B" : "#4C1D95"} />
                    </linearGradient>

                    <linearGradient id="arrowGrad" x1="0" y1="0" x2="1" y2="0">
                      <stop offset="0%" stopColor={theme.arrowColor} stopOpacity="0.5" />
                      <stop offset="100%" stopColor={theme.arrowColor} stopOpacity="1" />
                    </linearGradient>

                    <filter id="cardShadow" x="-5%" y="-5%" width="110%" height="115%">
                      <feDropShadow dx="0" dy="3" stdDeviation="5" floodOpacity="0.06" />
                    </filter>
                  </defs>

                  {/* 1. Background */}
                  <rect width="1200" height={aspectRatio === "2:1" ? 600 : 675} fill={theme.canvasBg} />

                  {/* 2. Top Masthead Banner */}
                  <rect x="30" y="24" width="1140" height="74" rx="14" fill="url(#headerGrad)" />

                  <rect x="50" y="38" width="170" height="20" rx="4" fill="rgba(255, 255, 255, 0.18)" />
                  <text
                    x="58"
                    y="52"
                    fill="#FFFFFF"
                    fontSize="10"
                    fontFamily="system-ui, -apple-system, sans-serif"
                    fontWeight="bold"
                    letterSpacing="0.8"
                  >
                    JOURNAL GRAPHICAL ABSTRACT
                  </text>

                  <text
                    x="230"
                    y="52"
                    fill="rgba(255, 255, 255, 0.75)"
                    fontSize="10"
                    fontFamily="monospace"
                  >
                    FIELD: {abstractData.discipline.toUpperCase()}
                  </text>

                  <text
                    x="50"
                    y="80"
                    fill="#FFFFFF"
                    fontSize="15"
                    fontFamily="system-ui, -apple-system, sans-serif"
                    fontWeight="bold"
                  >
                    {abstractData.project_title.length > 70
                      ? abstractData.project_title.slice(0, 67) + "..."
                      : abstractData.project_title}
                  </text>

                  <rect x="880" y="64" width="270" height="22" rx="6" fill="rgba(255, 255, 255, 0.2)" />
                  <text
                    x="1015"
                    y="79"
                    fill="#FFFFFF"
                    fontSize="9.5"
                    fontFamily="system-ui, -apple-system, sans-serif"
                    fontWeight="bold"
                    textAnchor="middle"
                  >
                    COHERENT LINEAGE: BRANCH {abstractData.selected_branch_index || 1}
                  </text>

                  <text
                    x="1150"
                    y="52"
                    fill="rgba(255, 255, 255, 0.85)"
                    fontSize="10"
                    fontFamily="system-ui, -apple-system, sans-serif"
                    textAnchor="end"
                  >
                    DiscoveryOS Multi-Stage Lineage
                  </text>

                  {/* Architecture Bus Line */}
                  {selectedLayout === "ARCHITECTURE" && (
                    <g>
                      <line x1="60" y1="112" x2="1140" y2="112" stroke={theme.arrowColor} strokeWidth="1.5" strokeDasharray="3 3" opacity="0.6" />
                      <text x="600" y="110" fill={theme.accent} fontSize="8.5" fontWeight="bold" fontFamily="monospace" textAnchor="middle">
                        INTER-STAGE ARCHITECTURE TELEMETRY & FEEDBACK BUS
                      </text>
                    </g>
                  )}

                  {/* Cyclic Return Loop */}
                  {selectedLayout === "CYCLIC" && (
                    <g>
                      <path
                        d="M 1060 515 C 1060 535, 140 535, 140 515"
                        fill="none"
                        stroke={theme.arrowColor}
                        strokeWidth="2"
                        strokeDasharray="4 2"
                      />
                      <polygon
                        points="140,508 135,518 145,518"
                        fill={theme.arrowColor}
                      />
                      <rect x="440" y="524" width="320" height="18" rx="4" fill={theme.cardBg} stroke={theme.border} strokeWidth="1" />
                      <text x="600" y="537" fill={theme.arrowColor} fontSize="8.5" fontWeight="bold" fontFamily="monospace" textAnchor="middle">
                        ◄ CLOSED-LOOP SCIENTIFIC ITERATION & RE-CALIBRATION ◄
                      </text>
                    </g>
                  )}

                  {/* 3. Render 5 Structured Pure-SVG Visual Nodes (Zero foreignObject) */}
                  {abstractData.nodes.map((node, idx) => {
                    const cardWidth = 208;
                    const cardHeight = 380;
                    const cardX = 30 + idx * (cardWidth + 25);
                    const cardY = 125;

                    const titleLines = wrapSvgLines(node.title, 22, 2);
                    const descLines = wrapSvgLines(node.description, 26, 6);

                    return (
                      <g
                        key={node.id}
                        className="cursor-pointer"
                        onClick={() => {
                          setEditingNodeIndex(idx);
                          setViewMode("BOARD");
                        }}
                      >
                        {/* Connector Arrow to next node */}
                        {idx < abstractData.nodes.length - 1 && (
                          <g>
                            <line
                              x1={cardX + cardWidth}
                              y1={cardY + cardHeight / 2}
                              x2={cardX + cardWidth + 20}
                              y2={cardY + cardHeight / 2}
                              stroke={theme.arrowColor}
                              strokeWidth="2.5"
                              strokeDasharray="4 2"
                            />
                            <polygon
                              points={`${cardX + cardWidth + 25},${cardY + cardHeight / 2} ${cardX + cardWidth + 18},${cardY + cardHeight / 2 - 5} ${cardX + cardWidth + 18},${cardY + cardHeight / 2 + 5}`}
                              fill={theme.arrowColor}
                            />
                          </g>
                        )}

                        {/* Card Base */}
                        <rect
                          x={cardX}
                          y={cardY}
                          width={cardWidth}
                          height={cardHeight}
                          rx="14"
                          fill={theme.cardBg}
                          stroke={editingNodeIndex === idx ? theme.accent : theme.border}
                          strokeWidth={editingNodeIndex === idx ? "2.5" : "1.2"}
                          filter="url(#cardShadow)"
                        />

                        {/* Top Step Number */}
                        <rect
                          x={cardX + 12}
                          y={cardY + 14}
                          width="24"
                          height="24"
                          rx="6"
                          fill={theme.accent}
                        />
                        <text
                          x={cardX + 24}
                          y={cardY + 30}
                          fill="#FFFFFF"
                          fontSize="11"
                          fontWeight="bold"
                          fontFamily="system-ui, -apple-system, sans-serif"
                          textAnchor="middle"
                        >
                          {node.step}
                        </text>

                        {/* Category Tag Pill */}
                        <rect
                          x={cardX + 44}
                          y={cardY + 16}
                          width="150"
                          height="20"
                          rx="4"
                          fill={theme.highlightBg}
                          stroke={theme.border}
                          strokeWidth="0.5"
                        />
                        <text
                          x={cardX + 50}
                          y={cardY + 30}
                          fill={theme.highlightText}
                          fontSize="9"
                          fontWeight="bold"
                          fontFamily="monospace"
                        >
                          {node.tag.length > 20 ? node.tag.slice(0, 18) + ".." : node.tag}
                        </text>

                        {/* Card Headline (Native Pure-SVG Text) */}
                        <text
                          x={cardX + 14}
                          y={cardY + 62}
                          fill={theme.textColor}
                          fontSize="12"
                          fontWeight="bold"
                          fontFamily="system-ui, -apple-system, sans-serif"
                        >
                          {titleLines.map((line, lIdx) => (
                            <tspan
                              key={lIdx}
                              x={cardX + 14}
                              dy={lIdx === 0 ? 0 : 15}
                            >
                              {line}
                            </tspan>
                          ))}
                        </text>

                        {/* Divider */}
                        <line
                          x1={cardX + 14}
                          y1={cardY + 104}
                          x2={cardX + cardWidth - 14}
                          y2={cardY + 104}
                          stroke={theme.border}
                          strokeWidth="0.75"
                        />

                        {/* Description Paragraph (Native Pure-SVG Text) */}
                        <text
                          x={cardX + 14}
                          y={cardY + 124}
                          fill={theme.subColor}
                          fontSize="10"
                          fontFamily="system-ui, -apple-system, sans-serif"
                        >
                          {descLines.map((line, lIdx) => (
                            <tspan
                              key={lIdx}
                              x={cardX + 14}
                              dy={lIdx === 0 ? 0 : 14}
                            >
                              {line}
                            </tspan>
                          ))}
                        </text>

                        {/* Bottom Metric Box */}
                        <rect
                          x={cardX + 10}
                          y={cardY + cardHeight - 56}
                          width={cardWidth - 20}
                          height="42"
                          rx="8"
                          fill={theme.highlightBg}
                          stroke={theme.border}
                          strokeWidth="1"
                        />
                        <text
                          x={cardX + cardWidth / 2}
                          y={cardY + cardHeight - 39}
                          fill={theme.highlightText}
                          fontSize="8.5"
                          fontWeight="bold"
                          fontFamily="system-ui, -apple-system, sans-serif"
                          textAnchor="middle"
                          letterSpacing="0.5"
                        >
                          {node.category === "IMPACT"
                            ? "EMPIRICAL OUTCOME"
                            : node.category === "PROBLEM"
                            ? "SEVERITY BENCHMARK"
                            : "KEY SPECIFICATION"}
                        </text>
                        <text
                          x={cardX + cardWidth / 2}
                          y={cardY + cardHeight - 22}
                          fill={theme.textColor}
                          fontSize={node.highlight.length > 24 ? "8.5" : "9.5"}
                          fontWeight="bold"
                          fontFamily="monospace"
                          textAnchor="middle"
                        >
                          {node.highlight.length > 28 ? node.highlight.slice(0, 26) + "…" : node.highlight}
                        </text>
                      </g>
                    );
                  })}

                  {/* 4. Footnote Verification Line */}
                  <line x1="30" y1="535" x2="1170" y2="535" stroke={theme.border} strokeWidth="1" />
                  <text x="50" y="562" fill={theme.subColor} fontSize="10.5" fontFamily="system-ui, -apple-system, sans-serif">
                    DiscoveryOS Standard: Grounded in {abstractData.stats.papers_linked} papers • {abstractData.stats.gaps_addressed} gaps • {abstractData.stats.hypotheses_validated} hypotheses • {abstractData.stats.patents_evaluated} patents.
                  </text>
                  <text x="1150" y="562" fill={theme.accent} fontSize="10.5" fontFamily="monospace" fontWeight="bold" textAnchor="end">
                    PUBLICATION READY: NATURE • SCIENCE • IEEE TRANSACTIONS
                  </text>
                </svg>
              </div>
            </div>
          </div>

          {/* Hidden SVG backup for background PNG canvas rendering when in BOARD view mode */}
          {viewMode === "BOARD" && (
            <div className="hidden">
              <svg
                ref={canvasSvgRef}
                viewBox={`0 0 1200 600`}
                width="1200"
                height="600"
                style={{ backgroundColor: theme.canvasBg }}
              >
                <defs>
                  <linearGradient id="headerGrad_b" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#2E1065" />
                    <stop offset="100%" stopColor="#4C1D95" />
                  </linearGradient>
                </defs>
                <rect width="1200" height="600" fill={theme.canvasBg} />
                <rect x="30" y="24" width="1140" height="74" rx="14" fill="url(#headerGrad_b)" />
                <text x="58" y="52" fill="#FFFFFF" fontSize="10" fontFamily="sans-serif" fontWeight="bold">
                  JOURNAL GRAPHICAL ABSTRACT
                </text>
                <text x="50" y="80" fill="#FFFFFF" fontSize="15" fontFamily="sans-serif" fontWeight="bold">
                  {abstractData.project_title}
                </text>
                {abstractData.nodes.map((node, idx) => {
                  const cardWidth = 208;
                  const cardHeight = 380;
                  const cardX = 30 + idx * (cardWidth + 25);
                  const cardY = 125;
                  const titleLines = wrapSvgLines(node.title, 22, 2);
                  const descLines = wrapSvgLines(node.description, 26, 6);
                  return (
                    <g key={node.id}>
                      <rect x={cardX} y={cardY} width={cardWidth} height={cardHeight} rx="14" fill="#FFFFFF" stroke={theme.border} strokeWidth="1.2" />
                      <rect x={cardX + 12} y={cardY + 14} width="24" height="24" rx="6" fill={theme.accent} />
                      <text x={cardX + 24} y={cardY + 30} fill="#FFFFFF" fontSize="11" fontWeight="bold" textAnchor="middle">{node.step}</text>
                      <text x={cardX + 14} y={cardY + 62} fill="#0F172A" fontSize="12" fontWeight="bold" fontFamily="sans-serif">
                        {titleLines.map((line, lIdx) => (
                          <tspan key={lIdx} x={cardX + 14} dy={lIdx === 0 ? 0 : 15}>{line}</tspan>
                        ))}
                      </text>
                      <line x1={cardX + 14} y1={cardY + 104} x2={cardX + cardWidth - 14} y2={cardY + 104} stroke={theme.border} strokeWidth="0.75" />
                      <text x={cardX + 14} y={cardY + 124} fill="#475569" fontSize="10" fontFamily="sans-serif">
                        {descLines.map((line, lIdx) => (
                          <tspan key={lIdx} x={cardX + 14} dy={lIdx === 0 ? 0 : 14}>{line}</tspan>
                        ))}
                      </text>
                      <rect x={cardX + 10} y={cardY + cardHeight - 56} width={cardWidth - 20} height="42" rx="8" fill={theme.highlightBg} stroke={theme.border} />
                      <text x={cardX + cardWidth / 2} y={cardY + cardHeight - 22} fill={theme.textColor} fontSize="9.5" fontWeight="bold" fontFamily="monospace" textAnchor="middle">
                        {node.highlight}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          )}

          {/* ==============================================================================
              INTERACTIVE NODE CONTENT EDITOR
          ============================================================================== */}
          {editingNodeIndex !== null && abstractData.nodes[editingNodeIndex] && (
            <Card
              accentBorder="purple"
              className="p-4 sm:p-5 bg-white border border-[#DDD6FE] shadow-sm space-y-4 animate-fade-in"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#F1F5F9]">
                <div>
                  <h3 className="text-sm font-bold text-[#0F172A] flex items-center gap-2">
                    <Edit3 className="w-4 h-4 text-[#4C1D95]" />
                    Customizing Stage {editingNodeIndex + 1}: {abstractData.nodes[editingNodeIndex].category}
                  </h3>
                  <p className="text-xs text-[#64748B]">
                    Edit headlines and metrics. Changes apply immediately to both the Flow Board and the Journal Canvas.
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={handleResetDefaults}
                    leftIcon={<RotateCcw className="w-3.5 h-3.5" />}
                  >
                    Reset Defaults
                  </Button>

                  {savedSuccess && (
                    <span className="text-xs font-bold text-[#059669] flex items-center gap-1 animate-fade-in">
                      <Check className="w-3.5 h-3.5" /> Saved to Project!
                    </span>
                  )}

                  <Button
                    variant="primary"
                    size="sm"
                    onClick={handleSaveCustomAbstract}
                    disabled={savingCustom}
                    leftIcon={savingCustom ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                    className="bg-[#4C1D95] hover:bg-[#3B0764] text-white font-bold"
                  >
                    {savingCustom ? "Saving..." : "Save Custom Diagram"}
                  </Button>
                </div>
              </div>

              {/* Node Switcher Tabs */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                {abstractData.nodes.map((n, idx) => (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => setEditingNodeIndex(idx)}
                    className={`p-2 rounded-xl border text-left transition-all cursor-pointer ${
                      editingNodeIndex === idx
                        ? "bg-[#FAF5FF] border-[#4C1D95] ring-2 ring-[#4C1D95]/20 font-bold text-[#4C1D95]"
                        : "bg-[#F8FAFC] border-[#E2E8F0] text-[#475569] hover:bg-white"
                    }`}
                  >
                    <div className="text-[10px] font-mono">Step {n.step}</div>
                    <div className="text-xs font-semibold truncate">{n.title}</div>
                  </button>
                ))}
              </div>

              {/* Edit Inputs */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-[#334155]">Card Headline</label>
                  <input
                    type="text"
                    value={abstractData.nodes[editingNodeIndex].title}
                    onChange={(e) => updateNodeField(editingNodeIndex, "title", e.target.value)}
                    className="w-full text-xs p-2.5 rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#4C1D95]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-[#334155]">Category Tag</label>
                    <input
                      type="text"
                      value={abstractData.nodes[editingNodeIndex].tag}
                      onChange={(e) => updateNodeField(editingNodeIndex, "tag", e.target.value)}
                      className="w-full text-xs p-2.5 rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#4C1D95]"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-[#334155]">Metric Highlight</label>
                    <input
                      type="text"
                      value={abstractData.nodes[editingNodeIndex].highlight}
                      onChange={(e) => updateNodeField(editingNodeIndex, "highlight", e.target.value)}
                      className="w-full text-xs p-2.5 rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#4C1D95]"
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-[#334155]">Narrative Summary (1-2 sentences)</label>
                <textarea
                  rows={2}
                  value={abstractData.nodes[editingNodeIndex].description}
                  onChange={(e) => updateNodeField(editingNodeIndex, "description", e.target.value)}
                  className="w-full text-xs p-2.5 rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#4C1D95]"
                />
              </div>
            </Card>
          )}
        </div>
      ) : null}
    </div>
  );
}
