"use client";

import React, { useState, useEffect, useMemo, useCallback } from "react";
import {
  Activity,
  Sliders,
  RefreshCw,
  Download,
  Copy,
  Check,
  Sparkles,
  ShieldCheck,
  AlertTriangle,
  FileCode,
  FileSpreadsheet,
  Layers,
  ChevronDown,
  Info,
  Maximize2,
} from "lucide-react";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { fetchApi } from "@/lib/api";
import { SimulationResult } from "@/types/simulation";

interface VirtualExperimentSimulatorProps {
  experimentId: string;
  experimentTitle: string;
  evaluationMetrics: Array<{
    name: string;
    target?: string;
    baseline?: string;
    unit?: string;
    description?: string;
  }>;
  onSimulationCompleted?: (result: SimulationResult) => void;
}

export function VirtualExperimentSimulator({
  experimentId,
  experimentTitle,
  evaluationMetrics,
  onSimulationCompleted,
}: VirtualExperimentSimulatorProps) {
  const [selectedMetricIdx, setSelectedMetricIdx] = useState(0);
  const [sampleSize, setSampleSize] = useState(120);
  const [noiseLevel, setNoiseLevel] = useState(0.15);
  const [effectMultiplier, setEffectMultiplier] = useState(1.0);
  const [simResult, setSimResult] = useState<SimulationResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<"chart" | "data" | "statement">("chart");
  const [copiedSummary, setCopiedSummary] = useState(false);

  // Run simulation against backend
  const runSimulation = useCallback(
    async (overrideSampleSize?: number, overrideNoise?: number, overrideMultiplier?: number) => {
      setLoading(true);
      try {
        const payload = {
          sample_size: overrideSampleSize ?? sampleSize,
          noise_level: overrideNoise ?? noiseLevel,
          metric_index: selectedMetricIdx,
          effect_multiplier: overrideMultiplier ?? effectMultiplier,
        };

        const res = await fetchApi<SimulationResult>(
          `/api/experiments/${experimentId}/simulate/`,
          {
            method: "POST",
            body: JSON.stringify(payload),
          }
        );

        setSimResult(res);
        if (onSimulationCompleted) {
          onSimulationCompleted(res);
        }
      } catch (err) {
        console.error("Failed to run virtual experiment simulation:", err);
      } finally {
        setLoading(false);
      }
    },
    [experimentId, sampleSize, noiseLevel, selectedMetricIdx, effectMultiplier, onSimulationCompleted]
  );

  // Initial simulation run on mount
  useEffect(() => {
    runSimulation();
  }, [runSimulation]);

  // Handle CSV Download
  const handleDownloadCsv = () => {
    if (!simResult?.csv_data) return;
    const blob = new Blob([simResult.csv_data], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `synthetic_experiment_data_${experimentId.slice(0, 8)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Handle Python Script Download
  const handleDownloadScript = () => {
    if (!simResult?.python_script) return;
    const blob = new Blob([simResult.python_script], { type: "text/x-python;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `run_simulation_${experimentId.slice(0, 8)}.py`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Copy Summary to clipboard
  const handleCopySummary = async () => {
    if (!simResult?.scientific_summary) return;
    try {
      await navigator.clipboard.writeText(simResult.scientific_summary);
      setCopiedSummary(true);
      setTimeout(() => setCopiedSummary(false), 2200);
    } catch {
      // Fallback
    }
  };

  // SVG Chart Geometry Computation
  const svgChart = useMemo(() => {
    if (!simResult?.curve_points || simResult.curve_points.length === 0) return null;

    const points = simResult.curve_points;
    const width = 560;
    const height = 180;
    const paddingX = 40;
    const paddingY = 24;

    const chartW = width - paddingX * 2;
    const chartH = height - paddingY * 2;

    const minX = points[0].x;
    const maxX = points[points.length - 1].x;
    const rangeX = maxX - minX || 1;

    const getXCoord = (x: number) => paddingX + ((x - minX) / rangeX) * chartW;
    const getYCoord = (normVal: number) => paddingY + chartH - (normVal / 100) * chartH;

    // Build SVG paths for Control (H0) and Innovation (H1)
    let controlPathD = `M ${getXCoord(points[0].x)} ${getYCoord(points[0].control_norm)}`;
    let treatmentPathD = `M ${getXCoord(points[0].x)} ${getYCoord(points[0].treatment_norm)}`;

    let controlAreaD = `M ${getXCoord(points[0].x)} ${paddingY + chartH} L ${getXCoord(
      points[0].x
    )} ${getYCoord(points[0].control_norm)}`;
    let treatmentAreaD = `M ${getXCoord(points[0].x)} ${paddingY + chartH} L ${getXCoord(
      points[0].x
    )} ${getYCoord(points[0].treatment_norm)}`;

    points.forEach((pt) => {
      const cx = getXCoord(pt.x);
      const cy = getYCoord(pt.control_norm);
      const ty = getYCoord(pt.treatment_norm);
      controlPathD += ` L ${cx} ${cy}`;
      treatmentPathD += ` L ${cx} ${ty}`;
      controlAreaD += ` L ${cx} ${cy}`;
      treatmentAreaD += ` L ${cx} ${ty}`;
    });

    controlAreaD += ` L ${getXCoord(points[points.length - 1].x)} ${paddingY + chartH} Z`;
    treatmentAreaD += ` L ${getXCoord(points[points.length - 1].x)} ${paddingY + chartH} Z`;

    const controlMeanX = getXCoord(simResult.control_mean);
    const treatmentMeanX = getXCoord(simResult.treatment_mean);

    return {
      width,
      height,
      paddingX,
      paddingY,
      chartH,
      minX,
      maxX,
      controlPathD,
      treatmentPathD,
      controlAreaD,
      treatmentAreaD,
      controlMeanX,
      treatmentMeanX,
    };
  }, [simResult]);

  return (
    <Card accentBorder="purple" className="bg-[#FFFFFF] border border-[#EDE9FE] shadow-sm overflow-hidden">
      {/* Simulator Header */}
      <div className="p-5 sm:p-6 bg-gradient-to-r from-[#FAF5FF] via-[#FFFFFF] to-[#F5F3FF] border-b border-[#EDE9FE]">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="p-1.5 rounded-lg bg-[#EDE9FE] text-[#4C1D95]">
                <Activity className="w-4 h-4" />
              </span>
              <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#4C1D95]">
                In-Silico Virtual Experiment Engine
              </span>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#10B981]/10 text-[#059669] font-medium border border-[#10B981]/20">
                Monte Carlo Powered
              </span>
            </div>
            <h3 className="text-lg font-bold text-[#1E1B4B] tracking-tight">
              Synthetic Data & Statistical Confidence Simulator
            </h3>
            <p className="text-xs text-[#6B7280] leading-relaxed max-w-2xl">
              Mathematically stress-tests the protocol before real execution. Simulates statistical divergence between the baseline control group (<span className="text-[#D97706] font-medium">H₀</span>) and your innovation (<span className="text-[#4C1D95] font-medium">H₁</span>).
            </p>
          </div>

          <div className="flex items-center gap-2.5 self-start md:self-auto">
            <Button
              variant="outline"
              size="sm"
              onClick={() => runSimulation()}
              isLoading={loading}
              leftIcon={<RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />}
              className="border-[#EDE9FE] text-[#4C1D95] hover:bg-[#F5F3FF]"
            >
              Re-seed Cohort
            </Button>
          </div>
        </div>

        {/* Interactive Parameter Sliders */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-5 pt-4 border-t border-[#EDE9FE]/80">
          {/* 1. Metric Selector */}
          <div className="space-y-1.5">
            <label className="text-[11px] font-semibold text-[#4B5563] uppercase tracking-wider flex items-center justify-between">
              <span>Target Metric</span>
              <span className="text-[10px] text-[#4C1D95] font-mono">
                {evaluationMetrics.length > 1 ? `${selectedMetricIdx + 1}/${evaluationMetrics.length}` : "Primary"}
              </span>
            </label>
            <select
              value={selectedMetricIdx}
              onChange={(e) => {
                setSelectedMetricIdx(Number(e.target.value));
              }}
              className="w-full text-xs rounded-lg border border-[#EDE9FE] bg-[#FFFFFF] px-3 py-2 text-[#1E1B4B] focus:outline-none focus:ring-2 focus:ring-[#4C1D95]/40 cursor-pointer"
            >
              {evaluationMetrics.length > 0 ? (
                evaluationMetrics.map((m, idx) => (
                  <option key={idx} value={idx}>
                    {m.name} ({m.unit || "unit"})
                  </option>
                ))
              ) : (
                <option value={0}>Standard Performance Score</option>
              )}
            </select>
          </div>

          {/* 2. Sample Size Slider */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px] font-semibold text-[#4B5563]">
              <span className="uppercase tracking-wider">Cohort Size (N)</span>
              <span className="font-mono text-[#4C1D95] font-bold">{sampleSize} / arm</span>
            </div>
            <input
              type="range"
              min={20}
              max={500}
              step={10}
              value={sampleSize}
              onChange={(e) => setSampleSize(Number(e.target.value))}
              onMouseUp={() => runSimulation(sampleSize)}
              onTouchEnd={() => runSimulation(sampleSize)}
              className="w-full accent-[#4C1D95] cursor-pointer"
            />
            <div className="flex justify-between text-[9px] text-[#9CA3AF] font-mono">
              <span>20</span>
              <span>250</span>
              <span>500</span>
            </div>
          </div>

          {/* 3. Noise / Variance Slider */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px] font-semibold text-[#4B5563]">
              <span className="uppercase tracking-wider">Experimental Noise (σ)</span>
              <span className="font-mono text-[#4C1D95] font-bold">{Math.round(noiseLevel * 100)}%</span>
            </div>
            <input
              type="range"
              min={0.05}
              max={0.4}
              step={0.01}
              value={noiseLevel}
              onChange={(e) => setNoiseLevel(Number(e.target.value))}
              onMouseUp={() => runSimulation(undefined, noiseLevel)}
              onTouchEnd={() => runSimulation(undefined, noiseLevel)}
              className="w-full accent-[#4C1D95] cursor-pointer"
            />
            <div className="flex justify-between text-[9px] text-[#9CA3AF] font-mono">
              <span>5% (Lab Clean)</span>
              <span>40% (Noisy Field)</span>
            </div>
          </div>

          {/* 4. Effect Multiplier Slider */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px] font-semibold text-[#4B5563]">
              <span className="uppercase tracking-wider">Innovation Lift</span>
              <span className="font-mono text-[#4C1D95] font-bold">{effectMultiplier.toFixed(1)}x target</span>
            </div>
            <input
              type="range"
              min={0.5}
              max={2.0}
              step={0.1}
              value={effectMultiplier}
              onChange={(e) => setEffectMultiplier(Number(e.target.value))}
              onMouseUp={() => runSimulation(undefined, undefined, effectMultiplier)}
              onTouchEnd={() => runSimulation(undefined, undefined, effectMultiplier)}
              className="w-full accent-[#4C1D95] cursor-pointer"
            />
            <div className="flex justify-between text-[9px] text-[#9CA3AF] font-mono">
              <span>0.5x (Subtle)</span>
              <span>1.0x</span>
              <span>2.0x (Breakthrough)</span>
            </div>
          </div>
        </div>
      </div>

      {/* Simulator Content Area */}
      <div className="p-5 sm:p-6 space-y-6">
        {simResult && (
          <>
            {/* Top Statistical Metrics Row */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
              {/* 1. p-value */}
              <div className="p-4 rounded-xl bg-[#FAF5FF] border border-[#EDE9FE] space-y-1">
                <span className="text-[10px] font-mono uppercase font-bold text-[#6B7280] tracking-wider">
                  Two-Tailed p-Value
                </span>
                <div className="text-xl sm:text-2xl font-extrabold text-[#1E1B4B] font-mono tracking-tight">
                  {simResult.p_value_formatted}
                </div>
                <div className="pt-0.5">
                  <Badge variant={simResult.is_significant ? "success" : "warning"} size="sm">
                    {simResult.is_significant ? "Statistically Significant" : "Inconclusive / Underpowered"}
                  </Badge>
                </div>
              </div>

              {/* 2. Statistical Power */}
              <div className="p-4 rounded-xl bg-[#FAF5FF] border border-[#EDE9FE] space-y-1">
                <span className="text-[10px] font-mono uppercase font-bold text-[#6B7280] tracking-wider">
                  Statistical Power (1 - β)
                </span>
                <div className="text-xl sm:text-2xl font-extrabold text-[#4C1D95] font-mono tracking-tight">
                  {simResult.statistical_power}%
                </div>
                <p className="text-[11px] text-[#6B7280]">
                  {simResult.statistical_power >= 80 ? (
                    <span className="text-[#059669] font-medium">✓ Exceeds 80% benchmark</span>
                  ) : (
                    <span className="text-[#D97706] font-medium">⚠ High Type II risk (Increase N)</span>
                  )}
                </p>
              </div>

              {/* 3. Effect Size (Cohen's d) */}
              <div className="p-4 rounded-xl bg-[#FAF5FF] border border-[#EDE9FE] space-y-1">
                <span className="text-[10px] font-mono uppercase font-bold text-[#6B7280] tracking-wider">
                  Effect Size (Cohen's d)
                </span>
                <div className="text-xl sm:text-2xl font-extrabold text-[#1E1B4B] font-mono tracking-tight">
                  {simResult.cohens_d}
                </div>
                <p className="text-[11px] text-[#6B7280]">
                  <span className="font-semibold text-[#4C1D95]">{simResult.effect_label}</span> effect magnitude
                </p>
              </div>

              {/* 4. Minimum Recommended N */}
              <div className="p-4 rounded-xl bg-[#FAF5FF] border border-[#EDE9FE] space-y-1">
                <span className="text-[10px] font-mono uppercase font-bold text-[#6B7280] tracking-wider">
                  Recommended Cohort (N_min)
                </span>
                <div className="text-xl sm:text-2xl font-extrabold text-[#1E1B4B] font-mono tracking-tight">
                  {simResult.recommended_sample_size} <span className="text-xs text-[#6B7280] font-normal">/ arm</span>
                </div>
                <p className="text-[11px] text-[#6B7280]">
                  For 80% power at α = 0.05
                </p>
              </div>
            </div>

            {/* View Switcher Tabs */}
            <div className="flex items-center justify-between border-b border-[#EDE9FE] pb-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setActiveTab("chart")}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer flex items-center gap-1.5 ${
                    activeTab === "chart"
                      ? "bg-[#4C1D95] text-white"
                      : "text-[#6B7280] hover:text-[#1E1B4B] hover:bg-[#F5F3FF]"
                  }`}
                >
                  <Activity className="w-3.5 h-3.5" />
                  <span>Probability Density Curves</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab("data")}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer flex items-center gap-1.5 ${
                    activeTab === "data"
                      ? "bg-[#4C1D95] text-white"
                      : "text-[#6B7280] hover:text-[#1E1B4B] hover:bg-[#F5F3FF]"
                  }`}
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  <span>Synthetic Data Table ({simResult.sample_size * 2} rows)</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab("statement")}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer flex items-center gap-1.5 ${
                    activeTab === "statement"
                      ? "bg-[#4C1D95] text-white"
                      : "text-[#6B7280] hover:text-[#1E1B4B] hover:bg-[#F5F3FF]"
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                  <span>Publication Statement</span>
                </button>
              </div>

              <div className="text-xs text-[#6B7280] font-mono hidden sm:block">
                Metric: <span className="font-bold text-[#1E1B4B]">{simResult.metric_name}</span> ({simResult.unit})
              </div>
            </div>

            {/* Tab 1: Interactive SVG Distribution Chart */}
            {activeTab === "chart" && svgChart && (
              <div className="space-y-4">
                <div className="p-4 sm:p-6 rounded-2xl bg-[#FAF5FF]/60 border border-[#EDE9FE] relative">
                  {/* Legend & Summary Tag */}
                  <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                    <div className="flex items-center gap-4 text-xs font-medium">
                      <div className="flex items-center gap-1.5">
                        <span className="w-3 h-3 rounded-full bg-[#D97706]" />
                        <span className="text-[#4B5563]">
                          Control Baseline (H₀): <strong className="font-mono text-[#1E1B4B]">{simResult.control_mean} {simResult.unit}</strong> (± {simResult.control_std})
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="w-3 h-3 rounded-full bg-[#4C1D95]" />
                        <span className="text-[#4B5563]">
                          Proposed Innovation (H₁): <strong className="font-mono text-[#4C1D95]">{simResult.treatment_mean} {simResult.unit}</strong> (± {simResult.treatment_std})
                        </span>
                      </div>
                    </div>

                    <div className="text-[11px] font-mono text-[#6B7280] bg-[#FFFFFF] px-2.5 py-1 rounded-md border border-[#EDE9FE]">
                      Distribution Overlap: <strong className="text-[#1E1B4B]">{simResult.overlap_percentage}%</strong>
                    </div>
                  </div>

                  {/* Responsive SVG Chart */}
                  <div className="w-full overflow-x-auto">
                    <svg
                      viewBox={`0 0 ${svgChart.width} ${svgChart.height}`}
                      className="w-full h-48 sm:h-56 select-none"
                    >
                      {/* Grid background lines */}
                      <line
                        x1={svgChart.paddingX}
                        y1={svgChart.paddingY + svgChart.chartH}
                        x2={svgChart.width - svgChart.paddingX}
                        y2={svgChart.paddingY + svgChart.chartH}
                        stroke="#E5E7EB"
                        strokeWidth="1.5"
                      />

                      {/* Control Area Fill */}
                      <path d={svgChart.controlAreaD} fill="#D97706" fillOpacity="0.12" />

                      {/* Treatment Area Fill */}
                      <path d={svgChart.treatmentAreaD} fill="#4C1D95" fillOpacity="0.18" />

                      {/* Control Curve Line */}
                      <path
                        d={svgChart.controlPathD}
                        fill="none"
                        stroke="#D97706"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                      />

                      {/* Treatment Curve Line */}
                      <path
                        d={svgChart.treatmentPathD}
                        fill="none"
                        stroke="#4C1D95"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                      />

                      {/* Mean Vertical Markers */}
                      <line
                        x1={svgChart.controlMeanX}
                        y1={svgChart.paddingY}
                        x2={svgChart.controlMeanX}
                        y2={svgChart.paddingY + svgChart.chartH}
                        stroke="#D97706"
                        strokeWidth="1.5"
                        strokeDasharray="4 3"
                      />
                      <line
                        x1={svgChart.treatmentMeanX}
                        y1={svgChart.paddingY}
                        x2={svgChart.treatmentMeanX}
                        y2={svgChart.paddingY + svgChart.chartH}
                        stroke="#4C1D95"
                        strokeWidth="1.5"
                        strokeDasharray="4 3"
                      />

                      {/* Mean Labels */}
                      <text
                        x={svgChart.controlMeanX}
                        y={svgChart.paddingY - 6}
                        fill="#D97706"
                        fontSize="10"
                        fontWeight="bold"
                        textAnchor="middle"
                        fontFamily="monospace"
                      >
                        μ₀: {simResult.control_mean}
                      </text>
                      <text
                        x={svgChart.treatmentMeanX}
                        y={svgChart.paddingY - 6}
                        fill="#4C1D95"
                        fontSize="10"
                        fontWeight="bold"
                        textAnchor="middle"
                        fontFamily="monospace"
                      >
                        μ₁: {simResult.treatment_mean}
                      </text>

                      {/* X-Axis Min & Max Bounds */}
                      <text
                        x={svgChart.paddingX}
                        y={svgChart.height - 4}
                        fill="#9CA3AF"
                        fontSize="9"
                        fontFamily="monospace"
                      >
                        {svgChart.minX} {simResult.unit}
                      </text>
                      <text
                        x={svgChart.width - svgChart.paddingX}
                        y={svgChart.height - 4}
                        fill="#9CA3AF"
                        fontSize="9"
                        fontFamily="monospace"
                        textAnchor="end"
                      >
                        {svgChart.maxX} {simResult.unit}
                      </text>
                    </svg>
                  </div>
                </div>

                {/* Comparative Box Plot Cards */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Control Stats */}
                  <div className="p-4 rounded-xl bg-[#FFFFFF] border border-[#EDE9FE] space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[#D97706] flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-full bg-[#D97706]" />
                        Control Arm (Baseline Status Quo)
                      </span>
                      <span className="text-[10px] font-mono text-[#6B7280]">N = {simResult.sample_size}</span>
                    </div>
                    <div className="grid grid-cols-4 gap-2 pt-2 text-center text-xs">
                      <div className="p-2 rounded-lg bg-[#FAF5FF]">
                        <span className="text-[9px] text-[#9CA3AF] block font-mono">Min</span>
                        <strong className="font-mono text-[#1E1B4B]">{simResult.box_plot.control.min}</strong>
                      </div>
                      <div className="p-2 rounded-lg bg-[#FAF5FF]">
                        <span className="text-[9px] text-[#9CA3AF] block font-mono">Q1</span>
                        <strong className="font-mono text-[#1E1B4B]">{simResult.box_plot.control.q1}</strong>
                      </div>
                      <div className="p-2 rounded-lg bg-[#FAF5FF]">
                        <span className="text-[9px] text-[#9CA3AF] block font-mono">Median</span>
                        <strong className="font-mono text-[#1E1B4B]">{simResult.box_plot.control.median}</strong>
                      </div>
                      <div className="p-2 rounded-lg bg-[#FAF5FF]">
                        <span className="text-[9px] text-[#9CA3AF] block font-mono">Max</span>
                        <strong className="font-mono text-[#1E1B4B]">{simResult.box_plot.control.max}</strong>
                      </div>
                    </div>
                  </div>

                  {/* Treatment Stats */}
                  <div className="p-4 rounded-xl bg-[#FFFFFF] border border-[#EDE9FE] space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[#4C1D95] flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-full bg-[#4C1D95]" />
                        Innovation Arm (Proposed Protocol)
                      </span>
                      <span className="text-[10px] font-mono text-[#6B7280]">N = {simResult.sample_size}</span>
                    </div>
                    <div className="grid grid-cols-4 gap-2 pt-2 text-center text-xs">
                      <div className="p-2 rounded-lg bg-[#FAF5FF]">
                        <span className="text-[9px] text-[#9CA3AF] block font-mono">Min</span>
                        <strong className="font-mono text-[#1E1B4B]">{simResult.box_plot.treatment.min}</strong>
                      </div>
                      <div className="p-2 rounded-lg bg-[#FAF5FF]">
                        <span className="text-[9px] text-[#9CA3AF] block font-mono">Q1</span>
                        <strong className="font-mono text-[#1E1B4B]">{simResult.box_plot.treatment.q1}</strong>
                      </div>
                      <div className="p-2 rounded-lg bg-[#FAF5FF]">
                        <span className="text-[9px] text-[#9CA3AF] block font-mono">Median</span>
                        <strong className="font-mono text-[#1E1B4B]">{simResult.box_plot.treatment.median}</strong>
                      </div>
                      <div className="p-2 rounded-lg bg-[#FAF5FF]">
                        <span className="text-[9px] text-[#9CA3AF] block font-mono">Max</span>
                        <strong className="font-mono text-[#1E1B4B]">{simResult.box_plot.treatment.max}</strong>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Tab 2: Synthetic Data Table */}
            {activeTab === "data" && (
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs text-[#6B7280]">
                  <span>Showing initial 50 simulated cohort observations:</span>
                  <span className="font-mono text-[#4C1D95]">Total: {simResult.sample_size * 2} rows</span>
                </div>

                <div className="rounded-xl border border-[#EDE9FE] overflow-x-auto max-h-72 overflow-y-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#FAF5FF] text-[#4B5563] font-semibold sticky top-0 border-b border-[#EDE9FE]">
                      <tr>
                        <th className="py-2.5 px-4 font-mono">Sample #</th>
                        <th className="py-2.5 px-4">Control Value (H₀)</th>
                        <th className="py-2.5 px-4">Innovation Value (H₁)</th>
                        <th className="py-2.5 px-4">Delta (Difference)</th>
                        <th className="py-2.5 px-4 font-mono">Unit</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EDE9FE] text-[#1E1B4B] font-mono">
                      {simResult.sample_preview.map((row) => {
                        const delta = roundTo(row.treatment_value - row.control_value, 3);
                        return (
                          <tr key={row.sample_id} className="hover:bg-[#FAF5FF]/50 transition-colors">
                            <td className="py-2 px-4 text-[#6B7280]">#{row.sample_id}</td>
                            <td className="py-2 px-4 text-[#D97706] font-medium">{row.control_value}</td>
                            <td className="py-2 px-4 text-[#4C1D95] font-bold">{row.treatment_value}</td>
                            <td className="py-2 px-4 text-[#059669]">
                              {delta > 0 ? `+${delta}` : delta}
                            </td>
                            <td className="py-2 px-4 text-[#6B7280]">{row.unit}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Tab 3: Publication Statement */}
            {activeTab === "statement" && (
              <div className="space-y-4">
                <div className="p-5 rounded-2xl bg-[#FAF5FF] border border-[#EDE9FE] space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#1E1B4B] uppercase tracking-wider flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4 text-[#4C1D95]" />
                      Peer-Review & Grant Formal Methodology Statement
                    </span>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleCopySummary}
                      leftIcon={copiedSummary ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5 text-[#4C1D95]" />}
                      className="border-[#EDE9FE] text-xs"
                    >
                      {copiedSummary ? "Copied to Clipboard!" : "Copy Statement"}
                    </Button>
                  </div>

                  <p className="text-xs sm:text-sm text-[#1E1B4B] leading-relaxed font-serif bg-[#FFFFFF] p-4 rounded-xl border border-[#EDE9FE]">
                    "{simResult.scientific_summary}"
                  </p>

                  <div className="text-[11px] text-[#6B7280] flex items-center gap-2 font-mono">
                    <ShieldCheck className="w-3.5 h-3.5 text-[#059669]" />
                    <span>Formatted for inclusion in NSF/NIH methodology sections or IEEE/Nature papers.</span>
                  </div>
                </div>
              </div>
            )}

            {/* Bottom Export Action Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#EDE9FE]">
              <div className="text-xs text-[#6B7280] flex items-center gap-1.5">
                <Check className="w-4 h-4 text-[#059669]" />
                <span>Simulation verified with Welch's t-test and Monte Carlo Gaussian generation.</span>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleDownloadCsv}
                  leftIcon={<FileSpreadsheet className="w-4 h-4 text-[#059669]" />}
                  className="border-[#EDE9FE] text-[#1E1B4B] hover:bg-[#F5F3FF]"
                >
                  Download Dataset (.CSV)
                </Button>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleDownloadScript}
                  leftIcon={<FileCode className="w-4 h-4 text-[#4C1D95]" />}
                  className="border-[#EDE9FE] text-[#1E1B4B] hover:bg-[#F5F3FF]"
                >
                  Download Python Script (.py)
                </Button>

                <Button
                  variant="glow"
                  size="sm"
                  onClick={handleCopySummary}
                  leftIcon={copiedSummary ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                >
                  {copiedSummary ? "Summary Copied!" : "Copy Scientific Proof"}
                </Button>
              </div>
            </div>
          </>
        )}
      </div>
    </Card>
  );
}

function roundTo(num: number, decimals: number): number {
  const factor = Math.pow(10, decimals);
  return Math.round(num * factor) / factor;
}
