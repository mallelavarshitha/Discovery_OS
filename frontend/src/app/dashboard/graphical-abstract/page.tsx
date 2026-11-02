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
  Sliders,
  ShieldCheck,
  Palette,
  FolderOpen,
  Award,
  AlertTriangle,
  BookOpen,
  FlaskConical,
  Zap,
  Maximize2,
  FileText,
  Save,
  RotateCcw,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { fetchApi, API_BASE_URL } from "@/lib/api";
import { getAccessToken } from "@/lib/cookies";

interface AbstractNode {
  id: string;
  step: number;
  category: "PROBLEM" | "EVIDENCE" | "MECHANISM" | "PROTOCOL" | "IMPACT";
  badge: string;
  title: string;
  description: string;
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
    name: "Science Emerald / Teal",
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
  const [aspectRatio, setAspectRatio] = useState<"2:1" | "16:9" | "1:1">("2:1");

  // Edit Mode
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

  // 2. Fetch Graphical Abstract Data whenever project, branch, layout, or theme changes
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
    setSelectedBranchId(""); // Reset branch to allow backend to pick optimal default for new project
  };

  // Current Theme Config
  const theme = THEME_CONFIGS[selectedTheme] || THEME_CONFIGS.NATURE_PURPLE;

  // 3. Node Icon Resolver
  const getNodeIcon = (cat: string) => {
    switch (cat) {
      case "PROBLEM":
        return <AlertTriangle className="w-4 h-4 text-amber-500" />;
      case "EVIDENCE":
        return <BookOpen className="w-4 h-4 text-blue-500" />;
      case "MECHANISM":
        return <Sparkles className="w-4 h-4 text-violet-500" />;
      case "PROTOCOL":
        return <FlaskConical className="w-4 h-4 text-emerald-500" />;
      case "IMPACT":
        return <Award className="w-4 h-4 text-purple-600" />;
      default:
        return <Zap className="w-4 h-4 text-slate-500" />;
    }
  };

  // 4. Save Custom Overrides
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

  // 5. Reset to Grounded Defaults
  const handleResetDefaults = async () => {
    if (!selectedProjectId) return;
    if (!confirm("Reset all customized labels back to grounded project defaults?")) return;
    setLoadingAbstract(true);
    try {
      // Clear custom metadata on backend by sending empty nodes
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

  // 6. Export as SVG Vector File
  const handleDownloadSvg = () => {
    if (!canvasSvgRef.current || !abstractData) return;
    const svgElement = canvasSvgRef.current;
    const serializer = new XMLSerializer();
    let source = serializer.serializeToString(svgElement);

    // Ensure proper XML namespaces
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

  // 7. Export High-Res 300 DPI PNG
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
        // High-resolution canvas (scale 3x for 300 DPI journal print quality)
        const scaleFactor = 3;
        const width = 1200 * scaleFactor;
        const height = (aspectRatio === "2:1" ? 600 : aspectRatio === "16:9" ? 675 : 1200) * scaleFactor;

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
      image.src = blobURL;
    } catch (err) {
      console.error("Failed to export PNG", err);
      setExportingPng(false);
      alert("Failed to export PNG. You can download the SVG vector file directly.");
    }
  };

  // 8. Copy PNG Image to Clipboard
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
        canvas.height = (aspectRatio === "2:1" ? 600 : aspectRatio === "16:9" ? 675 : 1200) * 2;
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
      alert("Direct clipboard image copy is not supported in this browser. Please use 'Download PNG'.");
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
              Stage 8 • Journal-Ready Visual Diagram Generator
            </Badge>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#F5F3FF] text-[#4C1D95] border border-[#DDD6FE] font-bold">
              Nature • Science • Cell • IEEE Compliant
            </span>
          </div>
          <h1 className="text-2xl font-bold text-[#0F172A] tracking-tight flex items-center gap-2 mt-1">
            <Layers className="w-6 h-6 text-[#4C1D95]" />
            Scientific Graphical Abstract & Architecture Generator
          </h1>
          <p className="text-xs sm:text-sm text-[#475569]">
            Automatically transform your multi-stage discovery lineage into publication-grade vector abstracts and systems diagrams.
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
          STUDIO CONTROLS CARD
      ============================================================================== */}
      <Card
        accentBorder="purple"
        className="p-5 sm:p-6 bg-white border border-[#EDE9FE] shadow-sm space-y-5"
      >
        <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
          {/* Step 1: Project Selection */}
          <div className="md:col-span-4 space-y-2">
            <label className="block text-xs font-bold text-[#0F172A] uppercase tracking-wider font-mono">
              Research Initiative
            </label>
            {loadingProjects ? (
              <div className="h-10 flex items-center gap-2 text-xs text-[#64748B]">
                <RefreshCw className="w-3.5 h-3.5 animate-spin text-[#4C1D95]" />
                Loading your active projects...
              </div>
            ) : projects.length === 0 ? (
              <div className="p-3 bg-[#F8FAFC] border border-[#CBD5E1] rounded-xl text-xs text-[#64748B]">
                No projects found. Create one in New Idea first.
              </div>
            ) : (
              <select
                value={selectedProjectId}
                onChange={(e) => handleSelectProject(e.target.value)}
                disabled={loadingAbstract}
                className="w-full text-xs font-semibold p-2.5 rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#4C1D95] transition-all cursor-pointer"
              >
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))}
              </select>
            )}
            <p className="text-[11px] text-[#64748B]">
              Compiles problem gaps, core hypotheses, experiment protocols, and patent checks.
            </p>
          </div>

          {/* Layout Presets */}
          <div className="md:col-span-4 space-y-2">
            <label className="block text-xs font-bold text-[#0F172A] uppercase tracking-wider font-mono">
              Layout Style
            </label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: "PIPELINE", name: "Pipeline", desc: "Nature 5-Step" },
                { id: "ARCHITECTURE", name: "Architecture", desc: "IEEE Dataflow" },
                { id: "CYCLIC", name: "Cyclic Loop", desc: "Discovery Cycle" },
              ].map((l) => (
                <button
                  key={l.id}
                  type="button"
                  onClick={() => setSelectedLayout(l.id as any)}
                  className={`p-2 rounded-xl border text-center transition-all cursor-pointer ${
                    selectedLayout === l.id
                      ? "bg-[#FAF5FF] border-[#4C1D95] ring-2 ring-[#4C1D95]/20 font-bold text-[#4C1D95]"
                      : "bg-[#F8FAFC] border-[#CBD5E1] text-[#475569] hover:bg-white"
                  }`}
                >
                  <div className="text-xs">{l.name}</div>
                  <div className="text-[10px] text-[#64748B] font-mono">{l.desc}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Color Themes */}
          <div className="md:col-span-4 space-y-2">
            <label className="block text-xs font-bold text-[#0F172A] uppercase tracking-wider font-mono">
              Journal Palette & Aspect Ratio
            </label>
            <div className="flex items-center gap-2">
              <select
                value={selectedTheme}
                onChange={(e) => setSelectedTheme(e.target.value as any)}
                className="flex-1 text-xs font-semibold p-2.5 rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#4C1D95] cursor-pointer"
              >
                {Object.entries(THEME_CONFIGS).map(([k, cfg]) => (
                  <option key={k} value={k}>
                    {cfg.name}
                  </option>
                ))}
              </select>

              <select
                value={aspectRatio}
                onChange={(e) => setAspectRatio(e.target.value as any)}
                className="w-28 text-xs font-semibold p-2.5 rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#4C1D95] cursor-pointer"
              >
                <option value="2:1">Banner 2:1</option>
                <option value="16:9">Wide 16:9</option>
                <option value="1:1">Square 1:1</option>
              </select>
            </div>
          </div>
        </div>

        {/* Scientific Discovery Branch Selection (Coherent Lineage) */}
        {abstractData?.branches && abstractData.branches.length > 0 && (
          <div className="pt-4 border-t border-[#F1F5F9] space-y-2.5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <label className="block text-xs font-bold text-[#0F172A] uppercase tracking-wider font-mono flex items-center gap-2">
                  <Sparkles className="w-3.5 h-3.5 text-[#4C1D95]" />
                  Research Focus Branch (100% Coherent Scientific Lineage)
                </label>
                <p className="text-[11px] text-[#64748B]">
                  Choose which discovery branch to visualize. Every card below (Gap → Prior Art → Mechanism → Protocol → Outcome) is strictly bound to this branch.
                </p>
              </div>
              <div className="text-[11px] font-mono text-[#4C1D95] bg-[#F5F3FF] border border-[#DDD6FE] px-2.5 py-1 rounded-lg self-start sm:self-auto font-bold">
                Active Lineage: Branch {abstractData.selected_branch_index || 1} of {abstractData.branches.length}
              </div>
            </div>

            {/* Branch Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              {abstractData.branches.map((b) => {
                const isSelected = selectedBranchId ? b.id === selectedBranchId : b.id === abstractData.selected_branch_id;
                return (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => setSelectedBranchId(b.id)}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between gap-2 ${
                      isSelected
                        ? "bg-[#FAF5FF] border-[#4C1D95] ring-2 ring-[#4C1D95]/30 shadow-xs"
                        : "bg-[#F8FAFC] border-[#CBD5E1] hover:bg-white hover:border-[#94A3B8]"
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-1 mb-1.5">
                        <span className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded ${
                          isSelected ? "bg-[#4C1D95] text-white" : "bg-[#E2E8F0] text-[#475569]"
                        }`}>
                          Branch {b.index}
                        </span>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1 ${
                          b.has_simulation
                            ? "bg-[#ECFDF5] text-[#065F46] border border-[#A7F3D0]"
                            : "bg-[#F1F5F9] text-[#475569] border border-[#CBD5E1]"
                        }`}>
                          {b.has_simulation && <Check className="w-2.5 h-2.5 text-[#059669]" />}
                          {b.status}
                        </span>
                      </div>
                      <div className="text-xs font-bold text-[#0F172A] line-clamp-2 leading-snug">
                        {b.title}
                      </div>
                    </div>

                    <div className="text-[10px] text-[#64748B] border-t border-[#E2E8F0]/70 pt-1.5 truncate">
                      <span className="font-semibold text-[#475569]">Gap:</span> {b.gap_title}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Toolbar Bar */}
        <div className="pt-3 border-t border-[#F1F5F9] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-[#64748B]">
            <ShieldCheck className="w-4 h-4 text-[#059669]" />
            <span>High-resolution vector rendering • 300 DPI publication export certified.</span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={handleResetDefaults}
              leftIcon={<RotateCcw className="w-3.5 h-3.5" />}
              title="Re-sync labels with original project stages"
            >
              Reset to Project Data
            </Button>

            <Button
              variant="secondary"
              size="sm"
              onClick={handleCopyImage}
              leftIcon={copiedImage ? <Check className="w-3.5 h-3.5 text-[#059669]" /> : <Copy className="w-3.5 h-3.5" />}
            >
              {copiedImage ? "Image Copied!" : "Copy Image"}
            </Button>

            <Button
              variant="secondary"
              size="sm"
              onClick={handleDownloadSvg}
              leftIcon={<Download className="w-3.5 h-3.5 text-[#4C1D95]" />}
            >
              Download SVG Vector
            </Button>

            <Button
              variant="primary"
              size="sm"
              onClick={handleDownloadPng}
              disabled={exportingPng}
              leftIcon={exportingPng ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
              className="bg-[#4C1D95] hover:bg-[#3B0764] text-white font-bold"
            >
              {exportingPng ? "Rendering 300 DPI..." : "Download 300 DPI PNG"}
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
          THE GRAPHICAL ABSTRACT CANVAS (SCALABLE VECTOR GRAPHICS)
      ============================================================================== */}
      {loadingAbstract ? (
        <div className="min-h-[420px] bg-white rounded-2xl border border-[#CBD5E1] flex flex-col items-center justify-center space-y-3">
          <RefreshCw className="w-8 h-8 animate-spin text-[#4C1D95]" />
          <p className="text-xs font-bold text-[#475569]">
            Synthesizing publication-grade graphical abstract...
          </p>
        </div>
      ) : abstractData ? (
        <div className="space-y-4">
          {/* Main Visual Canvas Container */}
          <div className="rounded-2xl border border-[#CBD5E1] shadow-sm overflow-hidden bg-white">
            {/* Top Toolbar in Preview Card */}
            <div className="p-3.5 bg-[#FAF8FF] border-b border-[#EDE9FE] flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2 font-mono">
                <span className="font-bold text-[#4C1D95] uppercase">
                  {abstractData.discipline}
                </span>
                <span className="text-[#94A3B8]">•</span>
                <span className="text-[#64748B]">
                  Aspect: <strong>{aspectRatio}</strong>
                </span>
                <span className="text-[#94A3B8]">•</span>
                <span className="text-[#64748B]">
                  Theme: <strong>{theme.name}</strong>
                </span>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-[11px] text-[#059669] font-medium flex items-center gap-1">
                  <Check className="w-3.5 h-3.5" /> High-DPI Vector Active
                </span>
              </div>
            </div>

            {/* SVG Visual Canvas */}
            <div className="p-4 sm:p-6 flex items-center justify-center overflow-x-auto bg-[#F8FAFC]">
              <svg
                ref={canvasSvgRef}
                viewBox="0 0 1200 600"
                width="100%"
                height="auto"
                className="max-w-[1200px] w-full rounded-xl shadow-xs transition-all select-none"
                style={{
                  backgroundColor: theme.canvasBg,
                  border: `1.5px solid ${theme.border}`,
                }}
              >
                <defs>
                  {/* Linear Gradient for Title Bar */}
                  <linearGradient id="headerGrad" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor={selectedTheme === "NEO_DARK" ? "#18181B" : "#2E1065"} />
                    <stop offset="100%" stopColor={selectedTheme === "NEO_DARK" ? "#09090B" : "#4C1D95"} />
                  </linearGradient>

                  {/* Gradient for Connection Arrows */}
                  <linearGradient id="arrowGrad" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor={theme.arrowColor} stopOpacity="0.4" />
                    <stop offset="100%" stopColor={theme.arrowColor} stopOpacity="1" />
                  </linearGradient>

                  {/* Card Drop Shadow */}
                  <filter id="cardShadow" x="-5%" y="-5%" width="110%" height="115%">
                    <feDropShadow dx="0" dy="4" stdDeviation="6" floodOpacity="0.06" />
                  </filter>
                </defs>

                {/* 1. Canvas Background */}
                <rect width="1200" height="600" fill={theme.canvasBg} />

                {/* 2. Top Masthead Banner */}
                <rect x="30" y="24" width="1140" height="74" rx="14" fill="url(#headerGrad)" />
                
                {/* Journal Graphical Abstract Badge */}
                <rect x="50" y="38" width="170" height="20" rx="4" fill="rgba(255, 255, 255, 0.18)" />
                <text x="58" y="52" fill="#FFFFFF" fontSize="10" fontFamily="sans-serif" fontWeight="bold" letterSpacing="0.8">
                  JOURNAL GRAPHICAL ABSTRACT
                </text>

                <text x="230" y="52" fill="rgba(255, 255, 255, 0.7)" fontSize="10" fontFamily="monospace">
                  FIELD: {abstractData.discipline.toUpperCase()}
                </text>

                {/* Project Title */}
                <text x="50" y="80" fill="#FFFFFF" fontSize="16" fontFamily="sans-serif" fontWeight="bold">
                  {abstractData.project_title.length > 70 ? abstractData.project_title.slice(0, 67) + "..." : abstractData.project_title}
                </text>

                {/* Branch Lineage Badge */}
                <rect x="880" y="64" width="270" height="22" rx="6" fill="rgba(255, 255, 255, 0.2)" />
                <text x="1015" y="79" fill="#FFFFFF" fontSize="9.5" fontFamily="sans-serif" fontWeight="bold" textAnchor="middle">
                  COHERENT LINEAGE: BRANCH {abstractData.selected_branch_index || 1}
                </text>

                {/* Date & Attribution */}
                <text x="1150" y="52" fill="rgba(255, 255, 255, 0.8)" fontSize="10" fontFamily="sans-serif" textAnchor="end">
                  Synthesized via DiscoveryOS • Multi-Stage Lineage
                </text>

                {/* Architecture Bus Line if ARCHITECTURE layout */}
                {selectedLayout === "ARCHITECTURE" && (
                  <g>
                    <line x1="60" y1="112" x2="1140" y2="112" stroke={theme.arrowColor} strokeWidth="1.5" strokeDasharray="3 3" opacity="0.6" />
                    <text x="600" y="110" fill={theme.accent} fontSize="8.5" fontWeight="bold" fontFamily="monospace" textAnchor="middle">
                      INTER-STAGE ARCHITECTURE TELEMETRY & FEEDBACK BUS
                    </text>
                  </g>
                )}

                {/* Cyclic Return Loop if CYCLIC layout */}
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

                {/* 3. Render 5 Structured Visual Nodes */}
                {abstractData.nodes.map((node, idx) => {
                  // Coordinate calculation for 5 nodes evenly spaced
                  // 1140px usable width starting at 30px
                  // Width = 208px per card, spacing = 25px
                  const cardWidth = 208;
                  const cardHeight = 380;
                  const cardX = 30 + idx * (cardWidth + 25);
                  const cardY = 125;

                  return (
                    <g key={node.id} className="cursor-pointer" onClick={() => setEditingNodeIndex(idx)}>
                      {/* Connector Arrow to next node (except last) */}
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

                      {/* Top Step Number & Stage Pill */}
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
                        fontFamily="sans-serif"
                        textAnchor="middle"
                      >
                        {node.step}
                      </text>

                      {/* Tag Pill */}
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

                      {/* Node Headline */}
                      <foreignObject x={cardX + 14} y={cardY + 50} width={cardWidth - 28} height="52">
                        <div
                          style={{
                            fontSize: "12px",
                            fontWeight: "bold",
                            color: theme.textColor,
                            lineHeight: "1.25",
                            overflow: "hidden",
                            fontFamily: "sans-serif",
                          }}
                        >
                          {node.title}
                        </div>
                      </foreignObject>

                      {/* Thin Divider */}
                      <line
                        x1={cardX + 14}
                        y1={cardY + 108}
                        x2={cardX + cardWidth - 14}
                        y2={cardY + 108}
                        stroke={theme.border}
                        strokeWidth="0.75"
                      />

                      {/* Node Description Paragraph */}
                      <foreignObject x={cardX + 14} y={cardY + 116} width={cardWidth - 28} height="175">
                        <div
                          style={{
                            fontSize: "10.5px",
                            color: theme.subColor,
                            lineHeight: "1.45",
                            overflow: "hidden",
                            fontFamily: "sans-serif",
                          }}
                        >
                          {node.description}
                        </div>
                      </foreignObject>

                      {/* Bottom Metric Pill Box */}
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
                        fontFamily="sans-serif"
                        textAnchor="middle"
                        letterSpacing="0.5"
                      >
                        {node.category === "IMPACT" ? "EMPIRICAL OUTCOME" : node.category === "PROBLEM" ? "SEVERITY BENCHMARK" : "KEY SPECIFICATION"}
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
                        {node.highlight.length > 30 ? node.highlight.slice(0, 28) + "…" : node.highlight}
                      </text>
                    </g>
                  );
                })}

                {/* 4. Bottom Canvas Footnote & Verification Chain */}
                <line x1="30" y1="535" x2="1170" y2="535" stroke={theme.border} strokeWidth="1" />
                <text x="50" y="562" fill={theme.subColor} fontSize="10.5" fontFamily="sans-serif">
                  <strong>DiscoveryOS Verification Standard:</strong> Grounded in {abstractData.stats.papers_linked} papers • {abstractData.stats.gaps_addressed} literature gaps • {abstractData.stats.hypotheses_validated} hypotheses • {abstractData.stats.patents_evaluated} patent checks.
                </text>
                <text x="1150" y="562" fill={theme.accent} fontSize="10.5" fontFamily="monospace" fontWeight="bold" textAnchor="end">
                  DOI / ARCHIVE READY: COMPLIANT WITH NATURE & CELL GUIDELINES
                </text>
              </svg>
            </div>
          </div>

          {/* ==============================================================================
              INTERACTIVE NODE EDITOR MODAL / DRAWER
          ============================================================================== */}
          <div className="bg-white rounded-2xl border border-[#CBD5E1] p-5 shadow-xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#F1F5F9]">
              <div>
                <h3 className="text-sm font-bold text-[#0F172A] flex items-center gap-2">
                  <Edit3 className="w-4 h-4 text-[#4C1D95]" />
                  Interactive Diagram Content Customizer
                </h3>
                <p className="text-xs text-[#64748B]">
                  Click any node card on the diagram above or select a stage below to customize headlines, descriptions, and metrics before exporting.
                </p>
              </div>

              <div className="flex items-center gap-2">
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

            {/* Node Selector Tabs */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {abstractData.nodes.map((n, idx) => (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => setEditingNodeIndex(idx)}
                  className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                    editingNodeIndex === idx
                      ? "bg-[#FAF5FF] border-[#4C1D95] ring-2 ring-[#4C1D95]/20 shadow-xs"
                      : "bg-[#F8FAFC] border-[#E2E8F0] hover:bg-white"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-mono font-bold text-[#4C1D95]">
                      Step {n.step}
                    </span>
                    {getNodeIcon(n.category)}
                  </div>
                  <div className="text-xs font-bold text-[#0F172A] mt-1 truncate">
                    {n.title}
                  </div>
                </button>
              ))}
            </div>

            {/* Active Editor Panel */}
            {editingNodeIndex !== null && abstractData.nodes[editingNodeIndex] && (
              <div className="p-4 rounded-xl bg-[#F8FAFC] border border-[#DDD6FE] space-y-4 animate-fade-in">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#4C1D95] uppercase font-mono">
                    Editing Node {editingNodeIndex + 1}: {abstractData.nodes[editingNodeIndex].category}
                  </span>
                  <button
                    type="button"
                    onClick={() => setEditingNodeIndex(null)}
                    className="text-xs text-[#64748B] hover:text-[#0F172A] underline cursor-pointer"
                  >
                    Close Editor
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-[#334155]">Card Headline</label>
                    <input
                      type="text"
                      value={abstractData.nodes[editingNodeIndex].title}
                      onChange={(e) => updateNodeField(editingNodeIndex, "title", e.target.value)}
                      className="w-full text-xs p-2 rounded-lg border border-[#CBD5E1] bg-white text-[#0F172A] focus:outline-none focus:ring-1 focus:ring-[#4C1D95]"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-[#334155]">Badge Tag</label>
                      <input
                        type="text"
                        value={abstractData.nodes[editingNodeIndex].tag}
                        onChange={(e) => updateNodeField(editingNodeIndex, "tag", e.target.value)}
                        className="w-full text-xs p-2 rounded-lg border border-[#CBD5E1] bg-white text-[#0F172A] focus:outline-none focus:ring-1 focus:ring-[#4C1D95]"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-[#334155]">Metric Highlight</label>
                      <input
                        type="text"
                        value={abstractData.nodes[editingNodeIndex].highlight}
                        onChange={(e) => updateNodeField(editingNodeIndex, "highlight", e.target.value)}
                        className="w-full text-xs p-2 rounded-lg border border-[#CBD5E1] bg-white text-[#0F172A] focus:outline-none focus:ring-1 focus:ring-[#4C1D95]"
                      />
                    </div>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-[#334155]">Card Narrative Description</label>
                  <textarea
                    rows={3}
                    value={abstractData.nodes[editingNodeIndex].description}
                    onChange={(e) => updateNodeField(editingNodeIndex, "description", e.target.value)}
                    className="w-full text-xs p-2 rounded-lg border border-[#CBD5E1] bg-white text-[#0F172A] focus:outline-none focus:ring-1 focus:ring-[#4C1D95]"
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
