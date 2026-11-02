"use client";

import React, { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import {
  Award,
  FileText,
  Sparkles,
  Download,
  Copy,
  Printer,
  Check,
  FolderOpen,
  RefreshCw,
  Building,
  DollarSign,
  Calendar,
  Layers,
  ArrowRight,
  ExternalLink,
  BookOpen,
  AlertCircle,
  FileCode,
  ShieldCheck,
  Send,
  ChevronDown,
  ChevronUp,
  Info,
  HelpCircle,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { fetchApi, API_BASE_URL } from "@/lib/api";
import { getAccessToken } from "@/lib/cookies";

interface ProposalSection {
  id: string;
  title: string;
  source_stage: string;
  content: string;
}

interface ProposalReference {
  index: number;
  title: string;
  authors: string;
  year: string;
  venue: string;
  doi: string;
  source_url: string;
}

interface ProposalData {
  proposal_id: string;
  project_id: string;
  project_title: string;
  format_type: "NSF" | "NIH" | "HORIZON" | "VC_MEMO";
  format_name: string;
  target_agency: string;
  estimated_budget: string;
  generated_at: string;
  assets_compiled: {
    papers_count: number;
    gaps_count: number;
    hypotheses_count: number;
    experiments_count: number;
    patents_evaluated: number;
  };
  sections: ProposalSection[];
  references: ProposalReference[];
  latex_source: string;
  markdown_full: string;
}

interface ProjectOption {
  id: string;
  title: string;
  workflow_stage: string;
}

const TEMPLATE_OPTIONS = [
  {
    id: "NSF",
    name: "NSF Research Grant",
    agency: "National Science Foundation",
    scope: "CISE, Engineering, Mathematical & Physical Sciences",
    budget: "$540K (36 Mos)",
    color: "#4C1D95",
    icon: Building,
    desc: "Project Summary, Intellectual Merit, Broader Impacts, and 3-Year Milestone Plan.",
  },
  {
    id: "NIH",
    name: "NIH R01 / R21 Grant",
    agency: "National Institutes of Health",
    scope: "Biomedical, Health Sciences & Translational Technologies",
    budget: "$1.25M (5 Yrs)",
    color: "#059669",
    icon: Award,
    desc: "Specific Aims, Significance, Scientific Rigor, Innovation, and Methodology.",
  },
  {
    id: "HORIZON",
    name: "Horizon Europe Grant",
    agency: "European Research Council",
    scope: "Pillar II Global Challenges & European Digital Transition",
    budget: "€1.85M (48 Mos)",
    color: "#2563EB",
    icon: GlobeIcon,
    desc: "Excellence, European Impact, Consortium Implementation, and Work Packages.",
  },
  {
    id: "VC_MEMO",
    name: "Deep-Tech Seed VC Memo",
    agency: "Venture Capital & Angels",
    scope: "Commercialization, Patents & Enterprise Pilot Deployment",
    budget: "$2.5M Seed",
    color: "#D97706",
    icon: DollarSign,
    desc: "Investment Thesis, Industry Whitespace, IP Moat, and 18-Month Milestones.",
  },
];

function GlobeIcon(props: any) {
  return <Layers {...props} />;
}

export default function GrantProposalPage() {
  const [projects, setProjects] = useState<ProjectOption[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<string>("");
  const [selectedFormat, setSelectedFormat] = useState<"NSF" | "NIH" | "HORIZON" | "VC_MEMO">("NSF");
  const [loadingProjects, setLoadingProjects] = useState(true);

  // Proposal State
  const [generating, setGenerating] = useState(false);
  const [proposal, setProposal] = useState<ProposalData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [openingPrintPreview, setOpeningPrintPreview] = useState(false);
  const [showLatexPanel, setShowLatexPanel] = useState(false);
  const [copiedLatex, setCopiedLatex] = useState(false);

  // Load Projects on Mount
  useEffect(() => {
    async function loadUserProjects() {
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
      } catch (err: any) {
        console.error("Failed to load projects", err);
      } finally {
        setLoadingProjects(false);
      }
    }
    loadUserProjects();
  }, []);

  // Generate Proposal Action
  const handleGenerateProposal = async () => {
    if (!selectedProjectId) {
      setError("Please select a research initiative first.");
      return;
    }
    setGenerating(true);
    setError(null);
    try {
      const res = await fetchApi<ProposalData>(
        `/api/projects/${selectedProjectId}/generate-proposal/`,
        {
          method: "POST",
          body: JSON.stringify({ format_type: selectedFormat }),
        }
      );
      setProposal(res);
    } catch (err: any) {
      console.error("Failed to synthesize proposal", err);
      setError(err?.detail || err?.error || "Failed to generate grant proposal.");
    } finally {
      setGenerating(false);
    }
  };

  // Copy Markdown to Clipboard
  const handleCopyMarkdown = () => {
    if (!proposal) return;
    navigator.clipboard.writeText(proposal.markdown_full);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  // Download File Helper
  const downloadFile = (content: string, filename: string, type: string) => {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // 1. Official PDF Download via ReportLab Backend
  const handleDownloadPdf = async () => {
    if (!proposal) return;
    setDownloadingPdf(true);
    try {
      const token = getAccessToken();
      const response = await fetch(
        `${API_BASE_URL}/api/projects/${proposal.project_id}/proposal-pdf/?template=${proposal.format_type}`,
        {
          headers: {
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
        }
      );

      if (!response.ok) {
        throw new Error("Failed to generate official PDF proposal.");
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      const safeTitle = proposal.project_title
        ? proposal.project_title.replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 32)
        : proposal.project_id.slice(0, 8);
      a.download = `Grant_Proposal_${proposal.format_type}_${safeTitle}.pdf`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (err: any) {
      console.error("PDF download error:", err);
      alert("Failed to download official PDF. You can also use 'Print / Save PDF' or download as Word/Plain Text.");
    } finally {
      setDownloadingPdf(false);
    }
  };

  // 2. Microsoft Word (.doc) Formatted Export
  const handleDownloadWordDoc = () => {
    if (!proposal) return;

    const sectionsHtml = proposal.sections.map((sec) => {
      let formattedContent = sec.content
        .replace(/###\s*(.*)/g, '<h4 style="color: #334155; margin-top: 14pt; margin-bottom: 4pt; font-size: 11pt; font-weight: bold;">$1</h4>')
        .replace(/##\s*(.*)/g, '<h3 style="color: #0f172a; margin-top: 16pt; margin-bottom: 6pt; font-size: 12pt; font-weight: bold;">$1</h3>')
        .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
        .replace(/\*(.*?)\*/g, '<em>$1</em>')
        .replace(/`([^`]+)`/g, '<code>$1</code>');

      // Convert bullet points to list items
      formattedContent = formattedContent.replace(/^-\s+(.*)/gm, '<li style="margin-bottom: 4pt;">$1</li>');

      // Process potential markdown tables
      const lines = formattedContent.split('\n');
      let inTable = false;
      let tableHtml = '';
      const outputLines: string[] = [];

      for (let i = 0; i < lines.length; i++) {
        const line = lines[i].trim();
        if (line.startsWith('|') && line.endsWith('|')) {
          if (!inTable) {
            inTable = true;
            tableHtml = '<table style="border-collapse: collapse; width: 100%; margin: 12pt 0; font-size: 10pt;">';
          }
          if (/^\|[\s\-:]+(\|[\s\-:]+)+\|$/.test(line)) {
            continue;
          }
          const cells = line.slice(1, -1).split('|').map(c => c.trim());
          const isHeader = !tableHtml.includes('<tr>');
          tableHtml += '<tr>' + cells.map(c => `<${isHeader ? 'th' : 'td'} style="border: 1px solid #cbd5e1; padding: 6pt 8pt; text-align: left; ${isHeader ? 'background-color: #f1f5f9; font-weight: bold;' : ''}">${c}</${isHeader ? 'th' : 'td'}>`).join('') + '</tr>';
        } else {
          if (inTable) {
            inTable = false;
            tableHtml += '</table>';
            outputLines.push(tableHtml);
          }
          outputLines.push(line ? `<p style="margin-bottom: 6pt;">${line}</p>` : '');
        }
      }
      if (inTable) {
        tableHtml += '</table>';
        outputLines.push(tableHtml);
      }

      return `
        <div style="margin-bottom: 24pt;">
          <h2 style="font-size: 14pt; color: #0f172a; border-bottom: 1.5pt solid #4c1d95; padding-bottom: 4pt; margin-top: 20pt; margin-bottom: 6pt; font-weight: bold;">
            ${sec.title}
          </h2>
          <div style="font-size: 9pt; color: #4c1d95; font-family: monospace; font-weight: bold; margin-bottom: 8pt;">
            [Source: ${sec.source_stage}]
          </div>
          ${outputLines.join('\n')}
        </div>
      `;
    }).join('');

    const referencesHtml = proposal.references && proposal.references.length > 0 ? `
      <div style="margin-top: 28pt; border-top: 2pt solid #0f172a; padding-top: 14pt;">
        <h2 style="font-size: 14pt; color: #0f172a; margin-bottom: 10pt; font-weight: bold;">References & Academic Citations</h2>
        <ol style="font-size: 10pt; color: #334155; line-height: 1.6; padding-left: 20pt;">
          ${proposal.references.map(r => `
            <li style="margin-bottom: 6pt;">
              <strong>${r.authors}</strong> (${r.year}). <em>${r.title}</em>. ${r.venue}. DOI: <code>${r.doi}</code>
            </li>
          `).join('')}
        </ol>
      </div>
    ` : '';

    const docHtml = `
      <!DOCTYPE html>
      <html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
      <head>
        <meta charset='utf-8'>
        <title>${proposal.project_title}</title>
        <style>
          body {
            font-family: 'Calibri', 'Segoe UI', Arial, sans-serif;
            font-size: 11pt;
            line-height: 1.5;
            color: #1e293b;
            margin: 1in;
          }
          h1 {
            font-size: 20pt;
            font-weight: bold;
            color: #0f172a;
            margin-bottom: 6pt;
          }
          .header-meta {
            background-color: #f8fafc;
            border: 1pt solid #cbd5e1;
            padding: 10pt 14pt;
            margin-bottom: 18pt;
          }
        </style>
      </head>
      <body>
        <div style="font-size: 10pt; font-weight: bold; color: #4c1d95; text-transform: uppercase; margin-bottom: 4pt; font-family: monospace;">
          ${proposal.target_agency}
        </div>
        <h1>${proposal.project_title}</h1>
        
        <div class="header-meta">
          <table style="width: 100%; border: none; font-size: 10pt;">
            <tr>
              <td style="border: none; padding: 4pt 0;"><strong>Grant Program:</strong> ${proposal.format_name}</td>
              <td style="border: none; padding: 4pt 0;"><strong>Estimated Budget:</strong> ${proposal.estimated_budget}</td>
            </tr>
            <tr>
              <td style="border: none; padding: 4pt 0;"><strong>Proposal ID:</strong> ${proposal.proposal_id}</td>
              <td style="border: none; padding: 4pt 0;"><strong>Date Synthesized:</strong> ${new Date(proposal.generated_at).toLocaleDateString()}</td>
            </tr>
          </table>
        </div>

        ${sectionsHtml}
        ${referencesHtml}
      </body>
      </html>
    `;

    downloadFile(
      docHtml,
      `${proposal.proposal_id}_Proposal.doc`,
      "application/msword;charset=utf-8"
    );
  };

  // 3. Plain Text (.txt) Clean Human-Readable Export
  const handleDownloadPlainText = () => {
    if (!proposal) return;
    const divider = "================================================================================";
    const subDivider = "--------------------------------------------------------------------------------";

    const lines = [
      divider,
      proposal.target_agency.toUpperCase(),
      proposal.project_title.toUpperCase(),
      divider,
      `Grant Program:    ${proposal.format_name}`,
      `Proposal ID:      ${proposal.proposal_id}`,
      `Estimated Budget: ${proposal.estimated_budget}`,
      `Date Synthesized: ${new Date(proposal.generated_at).toLocaleDateString()}`,
      subDivider,
      "",
    ];

    for (const sec of proposal.sections) {
      lines.push(sec.title.toUpperCase());
      lines.push(`[Stage: ${sec.source_stage}]`);
      lines.push(subDivider);

      const cleanContent = sec.content
        .replace(/###\s*(.*)/g, "$1")
        .replace(/##\s*(.*)/g, "$1")
        .replace(/\*\*(.*?)\*\*/g, "$1")
        .replace(/\*(.*?)\*/g, "$1")
        .replace(/`([^`]+)`/g, "$1");

      lines.push(cleanContent);
      lines.push("");
      lines.push("");
    }

    if (proposal.references && proposal.references.length > 0) {
      lines.push("REFERENCES & PRIOR ART CITATIONS");
      lines.push(subDivider);
      for (const ref of proposal.references) {
        lines.push(`[${ref.index}] ${ref.authors} (${ref.year}). "${ref.title}". ${ref.venue}. DOI: ${ref.doi}`);
      }
      lines.push("");
    }

    lines.push(divider);
    lines.push("Synthesized by DiscoveryOS • Autonomous Scientific Discovery Platform");
    lines.push(divider);

    downloadFile(
      lines.join("\n"),
      `${proposal.proposal_id}_Proposal.txt`,
      "text/plain;charset=utf-8"
    );
  };

  // 4. Download Markdown (.md)
  const handleDownloadMarkdown = () => {
    if (!proposal) return;
    downloadFile(
      proposal.markdown_full,
      `${proposal.proposal_id}_Proposal.md`,
      "text/markdown;charset=utf-8"
    );
  };

  // 5. Download LaTeX Source (.tex)
  const handleDownloadLatex = () => {
    if (!proposal) return;
    downloadFile(
      proposal.latex_source,
      `${proposal.proposal_id}_Academic_Manuscript.tex`,
      "application/x-tex;charset=utf-8"
    );
  };

  // 6. Copy LaTeX code to clipboard
  const handleCopyLatex = () => {
    if (!proposal) return;
    navigator.clipboard.writeText(proposal.latex_source);
    setCopiedLatex(true);
    setTimeout(() => setCopiedLatex(false), 2500);
  };

  // 7. Visual Print Preview & Print
  // Opens the publication-grade PDF in a dedicated tab.
  // This bypasses the Windows 11 "This app does not support print preview" restriction
  // because the browser renders a native PDF document with its built-in high-resolution print preview.
  const handlePrintPdfPreview = async () => {
    if (!proposal) return;
    setOpeningPrintPreview(true);
    try {
      const token = getAccessToken();
      const response = await fetch(
        `${API_BASE_URL}/api/projects/${proposal.project_id}/proposal-pdf/?template=${proposal.format_type}`,
        {
          headers: {
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
        }
      );

      if (!response.ok) {
        throw new Error("Failed to generate PDF for print preview.");
      }

      const blob = await response.blob();
      const pdfUrl = window.URL.createObjectURL(blob);

      // Open PDF in dedicated tab with native print support
      const newTab = window.open(pdfUrl, "_blank");
      if (!newTab) {
        // Fallback if browser blocked popups: trigger direct download
        const a = document.createElement("a");
        a.href = pdfUrl;
        const safeTitle = proposal.project_title
          ? proposal.project_title.replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 32)
          : proposal.project_id.slice(0, 8);
        a.download = `Grant_Proposal_${proposal.format_type}_${safeTitle}.pdf`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        alert("Pop-up window was blocked. Your official PDF proposal has been downloaded — simply open it to preview and print!");
      }
    } catch (err: any) {
      console.error("Print preview error:", err);
      // Fallback to browser window.print() if network error
      window.print();
    } finally {
      setOpeningPrintPreview(false);
    }
  };

  const handleBrowserPrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6 animate-fade-in pb-16">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-2 border-b border-[#EDE9FE]">
        <div>
          <div className="flex items-center gap-2">
            <Badge variant="primary" size="sm">
              Stage 7 • Grant & Capital Proposal Synthesizer
            </Badge>
          </div>
          <h1 className="text-2xl font-bold text-[#0F172A] tracking-tight flex items-center gap-2 mt-1">
            <Award className="w-6 h-6 text-[#4C1D95]" />
            Automated Grant & Funding Proposal Synthesizer
          </h1>
          <p className="text-xs sm:text-sm text-[#475569]">
            Compile your research idea, literature, gaps, hypotheses, experiment protocols, and patents into a ready-to-submit grant application.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link href="/dashboard/graphical-abstract">
            <Button variant="secondary" size="sm" leftIcon={<Layers className="w-4 h-4 text-[#4C1D95]" />}>
              Visual Abstract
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
          STEP 1 & 2: SETUP CARD (INTUITIVE & SIMPLE)
      ============================================================================== */}
      <Card
        accentBorder="purple"
        className="p-5 sm:p-6 bg-white border border-[#EDE9FE] shadow-sm space-y-5"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Step 1: Project Selection */}
          <div className="lg:col-span-5 space-y-2">
            <label className="block text-xs font-bold text-[#0F172A] uppercase tracking-wider font-mono">
              Step 1: Choose Research Initiative
            </label>
            {loadingProjects ? (
              <div className="h-10 flex items-center gap-2 text-xs text-[#64748B]">
                <RefreshCw className="w-3.5 h-3.5 animate-spin text-[#4C1D95]" />
                Loading your active projects...
              </div>
            ) : projects.length === 0 ? (
              <div className="p-3 bg-[#F8FAFC] border border-[#CBD5E1] rounded-xl text-xs text-[#64748B]">
                No projects found. Create a project in{" "}
                <Link href="/dashboard/ideas" className="text-[#4C1D95] font-bold underline">
                  New Idea
                </Link>{" "}
                first.
              </div>
            ) : (
              <div className="relative">
                <select
                  value={selectedProjectId}
                  onChange={(e) => setSelectedProjectId(e.target.value)}
                  disabled={generating}
                  className="w-full text-xs font-semibold p-2.5 rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#4C1D95] transition-all cursor-pointer"
                >
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title} (Stage: {p.workflow_stage})
                    </option>
                  ))}
                </select>
              </div>
            )}
            <p className="text-[11px] text-[#64748B]">
              The synthesizer automatically extracts literature citations, research gaps, hypotheses, and patent claims from this initiative.
            </p>
          </div>

          {/* Step 2: Grant Template Selection */}
          <div className="lg:col-span-7 space-y-2">
            <label className="block text-xs font-bold text-[#0F172A] uppercase tracking-wider font-mono">
              Step 2: Select Grant Agency / Template
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {TEMPLATE_OPTIONS.map((tmpl) => {
                const isSelected = selectedFormat === tmpl.id;
                const Icon = tmpl.icon;
                return (
                  <div
                    key={tmpl.id}
                    onClick={() => setSelectedFormat(tmpl.id as any)}
                    className={`p-3 rounded-xl border cursor-pointer transition-all ${
                      isSelected
                        ? "bg-[#FAF5FF] border-[#4C1D95] ring-2 ring-[#4C1D95]/20 shadow-xs"
                        : "bg-white border-[#E2E8F0] hover:border-[#CBD5E1] hover:bg-[#F8FAFC]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <div className="flex items-center gap-1.5 font-bold text-xs text-[#0F172A]">
                        <Icon className="w-3.5 h-3.5 text-[#4C1D95]" />
                        <span>{tmpl.name}</span>
                      </div>
                      <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-[#F1F5F9] text-[#475569]">
                        {tmpl.budget}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#64748B] mt-1 leading-snug line-clamp-2">
                      {tmpl.desc}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Generate Button Bar */}
        <div className="pt-3 border-t border-[#F1F5F9] flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="text-xs text-[#64748B] flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-[#059669]" />
            <span>Compiles 100% grounded project citations, mathematical models & prior-art checks.</span>
          </div>

          <Button
            variant="primary"
            size="md"
            onClick={handleGenerateProposal}
            disabled={generating || !selectedProjectId}
            leftIcon={
              generating ? (
                <RefreshCw className="w-4 h-4 animate-spin" />
              ) : (
                <Sparkles className="w-4 h-4" />
              )
            }
            className="w-full sm:w-auto bg-[#4C1D95] hover:bg-[#3B0764] text-white font-bold px-6"
          >
            {generating ? "Synthesizing Complete Proposal..." : "Synthesize Grant Proposal"}
          </Button>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}
      </Card>

      {/* ==============================================================================
          STEP 3: PROPOSAL READER & EXPORT TOOLBAR
      ============================================================================== */}
      {proposal && (
        <div className="space-y-4 animate-fade-in print:m-0 print:p-0">
          {/* Action Toolbar with Human-Friendly Formats */}
          <div className="flex flex-col gap-3 bg-white p-4 rounded-2xl border border-[#CBD5E1] shadow-xs print:hidden">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono font-bold text-[#4C1D95] bg-[#F5F3FF] border border-[#DDD6FE] px-2.5 py-1 rounded-lg">
                  {proposal.proposal_id}
                </span>
                <span className="text-xs font-bold text-[#0F172A] hidden sm:inline">
                  {proposal.format_name}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {/* 1. Official PDF Download (ReportLab Publication Grade) */}
                <Button
                  variant="primary"
                  size="sm"
                  onClick={handleDownloadPdf}
                  disabled={downloadingPdf}
                  leftIcon={
                    downloadingPdf ? (
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Download className="w-3.5 h-3.5" />
                    )
                  }
                  className="bg-[#4C1D95] hover:bg-[#3B0764] text-white font-bold shadow-xs"
                >
                  {downloadingPdf ? "Generating PDF..." : "Download Official PDF (.pdf)"}
                </Button>

                {/* 2. Microsoft Word (.doc) Formatted Document */}
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={handleDownloadWordDoc}
                  leftIcon={<FileText className="w-3.5 h-3.5 text-blue-600" />}
                  className="font-medium text-[#0F172A]"
                >
                  Download Word (.doc)
                </Button>

                {/* 3. Print / Visual PDF Preview (Bypasses Windows 11 print preview error) */}
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={handlePrintPdfPreview}
                  disabled={openingPrintPreview}
                  leftIcon={
                    openingPrintPreview ? (
                      <RefreshCw className="w-3.5 h-3.5 animate-spin text-[#4C1D95]" />
                    ) : (
                      <Printer className="w-3.5 h-3.5 text-[#4C1D95]" />
                    )
                  }
                  className="border-[#DDD6FE] hover:bg-[#FAF5FF] font-bold text-[#4C1D95]"
                >
                  {openingPrintPreview ? "Opening Preview..." : "Print / Preview PDF"}
                </Button>

                {/* 4. Copy Text */}
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={handleCopyMarkdown}
                  leftIcon={copied ? <Check className="w-3.5 h-3.5 text-[#059669]" /> : <Copy className="w-3.5 h-3.5" />}
                >
                  {copied ? "Copied!" : "Copy Text"}
                </Button>
              </div>
            </div>

            {/* Print Preview Helper Banner for Windows 11 */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-2 border-t border-[#F1F5F9] text-[11px] text-[#64748B]">
              <div className="flex items-center gap-1.5">
                <Info className="w-3.5 h-3.5 text-[#4C1D95] flex-shrink-0" />
                <span>
                  <strong>Print Tip:</strong> Click <strong>"Print / Preview PDF"</strong> to view and print every page in high-resolution with native page controls, bypassing Windows 11 preview errors.
                </span>
              </div>
              <button
                type="button"
                onClick={handleBrowserPrint}
                className="text-[10px] text-[#475569] hover:text-[#0F172A] underline cursor-pointer text-left sm:text-right flex-shrink-0"
              >
                Browser Print (Ctrl+P)
              </button>
            </div>
          </div>

          {/* Document Container (Designed like an official manuscript) */}
          <div className="bg-white rounded-2xl border border-[#CBD5E1] shadow-sm p-6 sm:p-10 space-y-8 font-sans">
            {/* Document Masthead */}
            <div className="space-y-3 pb-6 border-b border-[#E2E8F0]">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-[#64748B]">
                <span className="font-bold text-[#4C1D95] uppercase tracking-wider">
                  {proposal.target_agency}
                </span>
                <span>Synthesized on {new Date(proposal.generated_at).toLocaleDateString()}</span>
              </div>

              <h2 className="text-xl sm:text-2xl font-black text-[#0F172A] leading-tight">
                {proposal.project_title}
              </h2>

              <div className="flex flex-wrap items-center gap-3 pt-2 text-xs font-mono text-[#475569]">
                <div className="flex items-center gap-1.5 bg-[#F8FAFC] border border-[#CBD5E1] px-2.5 py-1 rounded-lg">
                  <Building className="w-3.5 h-3.5 text-[#4C1D95]" />
                  <span>Program: <strong>{proposal.format_name}</strong></span>
                </div>

                <div className="flex items-center gap-1.5 bg-[#F8FAFC] border border-[#CBD5E1] px-2.5 py-1 rounded-lg">
                  <DollarSign className="w-3.5 h-3.5 text-[#059669]" />
                  <span>Budget Allocation: <strong>{proposal.estimated_budget}</strong></span>
                </div>
              </div>

              {/* Assets Pill Counter */}
              <div className="flex flex-wrap items-center gap-2 pt-2 text-[11px] font-mono text-[#64748B]">
                <span className="font-bold text-[#0F172A]">Compiled Assets:</span>
                <span className="bg-[#F1F5F9] px-2 py-0.5 rounded border border-[#CBD5E1]">
                  {proposal.assets_compiled.papers_count} Papers
                </span>
                <span className="bg-[#F1F5F9] px-2 py-0.5 rounded border border-[#CBD5E1]">
                  {proposal.assets_compiled.gaps_count} Gaps
                </span>
                <span className="bg-[#F1F5F9] px-2 py-0.5 rounded border border-[#CBD5E1]">
                  {proposal.assets_compiled.hypotheses_count} Hypotheses
                </span>
                <span className="bg-[#F1F5F9] px-2 py-0.5 rounded border border-[#CBD5E1]">
                  {proposal.assets_compiled.experiments_count} Protocols
                </span>
                <span className="bg-[#F1F5F9] px-2 py-0.5 rounded border border-[#CBD5E1]">
                  {proposal.assets_compiled.patents_evaluated} Prior Patents
                </span>
              </div>
            </div>

            {/* Proposal Sections */}
            <div className="space-y-8">
              {proposal.sections.map((sec, idx) => (
                <div key={sec.id} className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-1 border-b border-[#F1F5F9]">
                    <h3 className="text-base sm:text-lg font-bold text-[#0F172A]">
                      {sec.title}
                    </h3>
                    <span className="text-[10px] font-mono font-bold text-[#4C1D95] bg-[#F5F3FF] px-2 py-0.5 rounded border border-[#DDD6FE]">
                      {sec.source_stage}
                    </span>
                  </div>

                  <div className="prose prose-sm max-w-none text-xs sm:text-sm text-[#334155] leading-relaxed whitespace-pre-line font-sans">
                    {sec.content}
                  </div>
                </div>
              ))}
            </div>

            {/* References & Citations */}
            {proposal.references && proposal.references.length > 0 && (
              <div className="space-y-4 pt-6 border-t border-[#E2E8F0]">
                <h3 className="text-base font-bold text-[#0F172A] flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-[#4C1D95]" />
                  References & Prior Art Citations
                </h3>
                <div className="space-y-2 text-xs">
                  {proposal.references.map((ref) => (
                    <div
                      key={ref.index}
                      className="p-2.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] flex items-start justify-between gap-3"
                    >
                      <div>
                        <span className="font-bold text-[#4C1D95] font-mono mr-1.5">
                          [{ref.index}]
                        </span>
                        <strong className="text-[#0F172A]">{ref.authors}</strong> ({ref.year}).{" "}
                        <em className="text-[#334155]">"{ref.title}"</em>. {ref.venue}.{" "}
                        <span className="font-mono text-[#64748B]">DOI: {ref.doi}</span>
                      </div>
                      {ref.source_url && (
                        <a
                          href={ref.source_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[#4C1D95] hover:text-[#3B0764] flex-shrink-0 p-1"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* ==============================================================================
              COLLAPSIBLE ADVANCED SECTION: RAW LATEX SOURCE (.TEX)
          ============================================================================== */}
          <div className="bg-[#FAF5FF] border border-[#DDD6FE] rounded-2xl overflow-hidden print:hidden transition-all shadow-xs">
            <button
              type="button"
              onClick={() => setShowLatexPanel(!showLatexPanel)}
              className="w-full p-4 flex items-center justify-between text-left hover:bg-[#F3E8FF]/60 transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-xl bg-white border border-[#DDD6FE] flex items-center justify-center text-[#4C1D95] shadow-2xs">
                  <FileCode className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-[#0F172A] flex items-center gap-2">
                    Advanced: Raw LaTeX Source (.tex)
                    <span className="text-[10px] font-mono font-medium px-2 py-0.5 rounded-full bg-white text-[#6B21A8] border border-[#E9D5FF]">
                      For Overleaf / Scientific Typesetting
                    </span>
                  </h4>
                  <p className="text-[11px] text-[#64748B]">
                    Looking for raw TeX code to compile in Overleaf, TeXShop, or MikTeX? Click to expand.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1 text-xs font-semibold text-[#4C1D95]">
                <span>{showLatexPanel ? "Hide Source" : "View Source"}</span>
                {showLatexPanel ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </div>
            </button>

            {showLatexPanel && (
              <div className="p-5 border-t border-[#DDD6FE] bg-white space-y-4 animate-fade-in">
                {/* Helpful explanatory note so non-technical users are not confused */}
                <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-[#CBD5E1] text-xs text-[#334155] flex items-start gap-3">
                  <Info className="w-4 h-4 text-[#4C1D95] flex-shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <p className="font-bold text-[#0F172A]">
                      What is LaTeX (.tex)?
                    </p>
                    <p className="text-[#475569] leading-relaxed">
                      LaTeX is markup code used by academic researchers to compile manuscripts into camera-ready papers. It contains typesetting commands (such as <code>\documentclass</code> and <code>\section</code>) and is not meant to be read directly. If you just want to read, edit, or submit this proposal, download the <strong>Official PDF (.pdf)</strong> or <strong>Word (.doc)</strong> file at the top of the page.
                    </p>
                  </div>
                </div>

                {/* Actions inside LaTeX panel */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <span className="text-xs font-mono text-[#64748B]">
                    File: <strong>{proposal.proposal_id}_Academic_Manuscript.tex</strong>
                  </span>

                  <div className="flex items-center gap-2">
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={handleCopyLatex}
                      leftIcon={copiedLatex ? <Check className="w-3.5 h-3.5 text-[#059669]" /> : <Copy className="w-3.5 h-3.5" />}
                    >
                      {copiedLatex ? "LaTeX Copied!" : "Copy LaTeX Code"}
                    </Button>

                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={handleDownloadLatex}
                      leftIcon={<Download className="w-3.5 h-3.5 text-[#4C1D95]" />}
                      className="border-[#DDD6FE] hover:bg-[#FAF5FF]"
                    >
                      Download .tex File
                    </Button>
                  </div>
                </div>

                {/* Code Preview Box */}
                <div className="relative rounded-xl border border-[#CBD5E1] bg-[#0F172A] text-slate-100 p-4 font-mono text-[11px] leading-relaxed max-h-72 overflow-y-auto">
                  <pre className="whitespace-pre-wrap">{proposal.latex_source}</pre>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
