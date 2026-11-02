"use client";

import React, { useEffect, useRef, useState, useMemo, useCallback } from "react";
import {
  ZoomIn,
  ZoomOut,
  Maximize2,
  Minimize2,
  RotateCcw,
  Play,
  Pause,
  Search,
  X,
  ExternalLink,
  BookOpen,
  FileText,
  AlertCircle,
  Sparkles,
  Compass,
  Layers,
  ArrowRight,
  Info,
  CheckCircle2,
  ChevronRight,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Input } from "@/components/ui/Input";

export interface GraphNodeData {
  id: string;
  raw_id: string;
  type: "paper" | "patent" | "gap" | "hypothesis" | "entity";
  label: string;
  full_title: string;
  group: string;
  color: string;
  size: number;
  degree?: number;
  details: Record<string, any>;
}

export interface GraphEdgeData {
  id: string;
  source: string;
  target: string;
  type: string;
  label: string;
  color: string;
  width: number;
  dashed?: boolean;
}

export interface InteractiveGraphProps {
  nodes: GraphNodeData[];
  edges: GraphEdgeData[];
  height?: number | string;
  onNodeSelect?: (node: GraphNodeData | null) => void;
  selectedNodeId?: string | null;
}

interface SimNode extends GraphNodeData {
  x: number;
  y: number;
  vx: number;
  vy: number;
  fx?: number | null;
  fy?: number | null;
  radius: number;
}

interface SimEdge extends GraphEdgeData {
  sourceNode?: SimNode;
  targetNode?: SimNode;
}

const TYPE_PALETTE: Record<
  string,
  { primary: string; light: string; border: string; label: string; icon: any }
> = {
  paper: {
    primary: "#4C1D95",
    light: "#F5F3FF",
    border: "#C4B5FD",
    label: "Literature Paper",
    icon: BookOpen,
  },
  patent: {
    primary: "#D97706",
    light: "#FFFBEB",
    border: "#FDE68A",
    label: "Prior-Art Patent",
    icon: FileText,
  },
  gap: {
    primary: "#DC2626",
    light: "#FEF2F2",
    border: "#FECACA",
    label: "Research Gap",
    icon: AlertCircle,
  },
  hypothesis: {
    primary: "#2563EB",
    light: "#EFF6FF",
    border: "#BFDBFE",
    label: "Hypothesis",
    icon: Sparkles,
  },
  entity: {
    primary: "#059669",
    light: "#ECFDF5",
    border: "#A7F3D0",
    label: "Scientific Concept",
    icon: Compass,
  },
};

export function InteractiveForceGraph({
  nodes: initialNodes,
  edges: initialEdges,
  height = 620,
  onNodeSelect,
  selectedNodeId: propSelectedId,
}: InteractiveGraphProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  // Transform (pan and zoom)
  const [transform, setTransform] = useState({ x: 0, y: 0, k: 1 });
  const transformRef = useRef({ x: 0, y: 0, k: 1 });
  transformRef.current = transform;

  // Physics & Simulation state
  const simNodesRef = useRef<SimNode[]>([]);
  const simEdgesRef = useRef<SimEdge[]>([]);
  const [isPlaying, setIsPlaying] = useState(true);
  const animFrameRef = useRef<number | null>(null);

  // Interaction State
  const [hoveredNode, setHoveredNode] = useState<SimNode | null>(null);
  const [selectedNode, setSelectedNode] = useState<SimNode | null>(null);
  const selectedNodeRef = useRef<SimNode | null>(null);
  selectedNodeRef.current = selectedNode;

  const dragNodeRef = useRef<SimNode | null>(null);
  const isPanningRef = useRef(false);
  const panStartRef = useRef({ x: 0, y: 0 });

  // Filters & Search
  const [searchTerm, setSearchTerm] = useState("");
  const [activeTypes, setActiveTypes] = useState<Record<string, boolean>>({
    paper: true,
    patent: true,
    gap: true,
    hypothesis: true,
    entity: true,
  });
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Initialize Simulation Nodes & Edges
  useEffect(() => {
    if (!initialNodes || initialNodes.length === 0) return;

    const width = containerRef.current?.clientWidth || 900;
    const canvasHeight = typeof height === "number" ? height : 620;
    const centerX = width / 2;
    const centerY = canvasHeight / 2;

    const existingMap = new Map<string, SimNode>();
    simNodesRef.current.forEach((n) => existingMap.set(n.id, n));

    const total = initialNodes.length;
    const newSimNodes: SimNode[] = initialNodes.map((n, idx) => {
      const existing = existingMap.get(n.id);
      const angle = (idx / total) * 2 * Math.PI;
      const radiusDist = 120 + Math.random() * 260;

      const typeConfig = TYPE_PALETTE[n.type] || TYPE_PALETTE.paper;
      const baseRadius = n.type === "gap" ? 14 : n.type === "hypothesis" ? 13 : n.type === "entity" ? 11 : 12;

      return {
        ...n,
        x: existing ? existing.x : centerX + Math.cos(angle) * radiusDist,
        y: existing ? existing.y : centerY + Math.sin(angle) * radiusDist,
        vx: existing ? existing.vx * 0.5 : (Math.random() - 0.5) * 2,
        vy: existing ? existing.vy * 0.5 : (Math.random() - 0.5) * 2,
        radius: baseRadius,
        color: typeConfig.primary,
      };
    });

    const nodeLookup = new Map<string, SimNode>();
    newSimNodes.forEach((n) => nodeLookup.set(n.id, n));

    const newSimEdges: SimEdge[] = initialEdges
      .map((e) => ({
        ...e,
        sourceNode: nodeLookup.get(e.source),
        targetNode: nodeLookup.get(e.target),
      }))
      .filter((e) => e.sourceNode && e.targetNode);

    simNodesRef.current = newSimNodes;
    simEdgesRef.current = newSimEdges;

    // Reset pan and center view
    setTransform({ x: 0, y: 0, k: 0.95 });
  }, [initialNodes, initialEdges, height]);

  // Sync prop selection
  useEffect(() => {
    if (propSelectedId) {
      const match = simNodesRef.current.find((n) => n.id === propSelectedId || n.raw_id === propSelectedId);
      if (match) setSelectedNode(match);
    }
  }, [propSelectedId]);

  // Notify parent of selection
  const handleSelectNode = useCallback(
    (node: SimNode | null) => {
      setSelectedNode(node);
      if (onNodeSelect) onNodeSelect(node);
    },
    [onNodeSelect]
  );

  // Physics Simulation Step
  const stepPhysics = useCallback(() => {
    const nodes = simNodesRef.current;
    const edges = simEdgesRef.current;
    if (nodes.length === 0) return;

    const width = containerRef.current?.clientWidth || 900;
    const canvasHeight = typeof height === "number" ? height : 620;
    const centerX = width / 2;
    const centerY = canvasHeight / 2;

    const repulsionStrength = 2200;
    const springLength = 110;
    const springK = 0.045;
    const centerGravity = 0.018;
    const damping = 0.86;

    // 1. Repulsion between all pairs
    for (let i = 0; i < nodes.length; i++) {
      const n1 = nodes[i];
      for (let j = i + 1; j < nodes.length; j++) {
        const n2 = nodes[j];
        let dx = n2.x - n1.x;
        let dy = n2.y - n1.y;
        let distSq = dx * dx + dy * dy;
        if (distSq < 1) {
          dx = (Math.random() - 0.5) * 2;
          dy = (Math.random() - 0.5) * 2;
          distSq = dx * dx + dy * dy;
        }

        const dist = Math.sqrt(distSq);
        if (dist < 420) {
          const force = repulsionStrength / (distSq + 100);
          const fx = (dx / dist) * force;
          const fy = (dy / dist) * force;

          if (n1.fx === undefined || n1.fx === null) {
            n1.vx -= fx;
            n1.vy -= fy;
          }
          if (n2.fx === undefined || n2.fx === null) {
            n2.vx += fx;
            n2.vy += fy;
          }
        }
      }
    }

    // 2. Spring forces along edges
    for (let i = 0; i < edges.length; i++) {
      const edge = edges[i];
      const s = edge.sourceNode;
      const t = edge.targetNode;
      if (!s || !t) continue;

      const dx = t.x - s.x;
      const dy = t.y - s.y;
      const dist = Math.sqrt(dx * dx + dy * dy) || 1;
      const displacement = dist - springLength;
      const force = displacement * springK;

      const fx = (dx / dist) * force;
      const fy = (dy / dist) * force;

      if (s.fx === undefined || s.fx === null) {
        s.vx += fx;
        s.vy += fy;
      }
      if (t.fx === undefined || t.fx === null) {
        t.vx -= fx;
        t.vy -= fy;
      }
    }

    // 3. Center gravity & velocity integration
    for (let i = 0; i < nodes.length; i++) {
      const n = nodes[i];

      // Gravity towards center
      const dx = centerX - n.x;
      const dy = centerY - n.y;
      n.vx += dx * centerGravity;
      n.vy += dy * centerGravity;

      // Apply damping
      n.vx *= damping;
      n.vy *= damping;

      // Cap speed
      const speed = Math.sqrt(n.vx * n.vx + n.vy * n.vy);
      if (speed > 16) {
        n.vx = (n.vx / speed) * 16;
        n.vy = (n.vy / speed) * 16;
      }

      // Update position if not pinned by mouse drag
      if (n.fx === undefined || n.fx === null) {
        n.x += n.vx;
        n.y += n.vy;
      } else {
        n.x = n.fx;
        n.y = n.fy!;
        n.vx = 0;
        n.vy = 0;
      }
    }
  }, [height]);

  // Render Canvas Scene
  const renderScene = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const width = canvas.width;
    const heightPx = canvas.height;
    const dpr = window.devicePixelRatio || 1;

    ctx.save();
    ctx.clearRect(0, 0, width, heightPx);

    // Apply transform (pan & zoom)
    const { x, y, k } = transformRef.current;
    ctx.scale(dpr, dpr);
    ctx.translate(x, y);
    ctx.scale(k, k);

    const nodes = simNodesRef.current;
    const edges = simEdgesRef.current;
    const selected = selectedNodeRef.current;

    // Filter nodes based on active type checkboxes
    const visibleNodeIds = new Set<string>();
    nodes.forEach((n) => {
      if (activeTypes[n.type]) visibleNodeIds.add(n.id);
    });

    const isSearching = searchTerm.trim().length > 0;
    const searchLower = searchTerm.toLowerCase();

    // 1. Draw Edges
    for (let i = 0; i < edges.length; i++) {
      const edge = edges[i];
      const s = edge.sourceNode;
      const t = edge.targetNode;
      if (!s || !t || !visibleNodeIds.has(s.id) || !visibleNodeIds.has(t.id)) continue;

      const isConnectedToSelected = selected && (s.id === selected.id || t.id === selected.id);
      const isConnectedToHovered = hoveredNode && (s.id === hoveredNode.id || t.id === hoveredNode.id);

      ctx.beginPath();
      ctx.moveTo(s.x, s.y);
      ctx.lineTo(t.x, t.y);

      if (edge.dashed) {
        ctx.setLineDash([4, 4]);
      } else {
        ctx.setLineDash([]);
      }

      if (isConnectedToSelected || isConnectedToHovered) {
        ctx.strokeStyle = edge.color || "#4C1D95";
        ctx.lineWidth = Math.max(2.5, edge.width * 1.6);
        ctx.globalAlpha = 0.95;
      } else {
        ctx.strokeStyle = edge.color || "#CBD5E1";
        ctx.lineWidth = Math.max(1, edge.width);
        ctx.globalAlpha = isSearching ? 0.15 : 0.45;
      }

      ctx.stroke();
      ctx.setLineDash([]);

      // Draw Arrow
      const dx = t.x - s.x;
      const dy = t.y - s.y;
      const angle = Math.atan2(dy, dx);
      const arrowLength = 7;
      const targetRadius = t.radius + 2;

      const arrowX = t.x - Math.cos(angle) * targetRadius;
      const arrowY = t.y - Math.sin(angle) * targetRadius;

      ctx.save();
      ctx.beginPath();
      ctx.translate(arrowX, arrowY);
      ctx.rotate(angle);
      ctx.moveTo(0, 0);
      ctx.lineTo(-arrowLength, -arrowLength / 2);
      ctx.lineTo(-arrowLength, arrowLength / 2);
      ctx.closePath();
      ctx.fillStyle = ctx.strokeStyle;
      ctx.fill();
      ctx.restore();

      // Draw edge label if connected to selected or hovered
      if ((isConnectedToSelected || isConnectedToHovered) && edge.label) {
        const midX = (s.x + t.x) / 2;
        const midY = (s.y + t.y) / 2;
        ctx.font = "bold 9px ui-monospace, SFMono-Regular, monospace";
        ctx.fillStyle = "#0F172A";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";

        const textMetrics = ctx.measureText(edge.label);
        const padX = 4;
        const padY = 2;

        ctx.fillStyle = "#FFFFFF";
        ctx.fillRect(
          midX - textMetrics.width / 2 - padX,
          midY - 6 - padY,
          textMetrics.width + padX * 2,
          12 + padY * 2
        );
        ctx.strokeStyle = "#CBD5E1";
        ctx.strokeRect(
          midX - textMetrics.width / 2 - padX,
          midY - 6 - padY,
          textMetrics.width + padX * 2,
          12 + padY * 2
        );
        ctx.fillStyle = "#334155";
        ctx.fillText(edge.label, midX, midY);
      }
    }

    ctx.globalAlpha = 1.0;

    // 2. Draw Nodes
    for (let i = 0; i < nodes.length; i++) {
      const node = nodes[i];
      if (!visibleNodeIds.has(node.id)) continue;

      const isSelected = selected && selected.id === node.id;
      const isHovered = hoveredNode && hoveredNode.id === node.id;
      const matchesSearch =
        isSearching &&
        (node.label.toLowerCase().includes(searchLower) ||
          node.full_title.toLowerCase().includes(searchLower) ||
          node.details?.authors?.toLowerCase().includes(searchLower));

      const dim = isSearching && !matchesSearch;

      ctx.save();
      ctx.globalAlpha = dim ? 0.2 : 1.0;

      // Outer Selection Ring
      if (isSelected) {
        ctx.beginPath();
        ctx.arc(node.x, node.y, node.radius + 6, 0, Math.PI * 2);
        ctx.strokeStyle = "#4C1D95";
        ctx.lineWidth = 3;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(node.x, node.y, node.radius + 9, 0, Math.PI * 2);
        ctx.strokeStyle = "rgba(76, 29, 149, 0.25)";
        ctx.lineWidth = 2;
        ctx.stroke();
      } else if (isHovered || matchesSearch) {
        ctx.beginPath();
        ctx.arc(node.x, node.y, node.radius + 5, 0, Math.PI * 2);
        ctx.strokeStyle = node.color;
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      // Node Body Circle
      ctx.beginPath();
      ctx.arc(node.x, node.y, node.radius, 0, Math.PI * 2);
      ctx.fillStyle = node.color;
      ctx.fill();

      ctx.strokeStyle = "#FFFFFF";
      ctx.lineWidth = 2;
      ctx.stroke();

      // Node Label
      const showLabel = k > 0.65 || isSelected || isHovered || matchesSearch;
      if (showLabel) {
        const labelText = node.label.length > 28 ? node.label.slice(0, 26) + "..." : node.label;
        ctx.font = isSelected || isHovered ? "bold 11px sans-serif" : "10px sans-serif";
        const metrics = ctx.measureText(labelText);
        const textW = metrics.width;
        const textH = 14;
        const labelY = node.y + node.radius + 11;

        // Label Background
        ctx.fillStyle = "rgba(255, 255, 255, 0.92)";
        ctx.beginPath();
        ctx.roundRect(node.x - textW / 2 - 4, labelY - textH / 2 - 1, textW + 8, textH + 2, 4);
        ctx.fill();
        ctx.strokeStyle = isSelected ? "#4C1D95" : "#E2E8F0";
        ctx.lineWidth = 1;
        ctx.stroke();

        // Label Text
        ctx.fillStyle = isSelected ? "#4C1D95" : "#0F172A";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(labelText, node.x, labelY);
      }

      ctx.restore();
    }

    ctx.restore();
  }, [activeTypes, searchTerm, hoveredNode]);

  // Main Animation Loop
  useEffect(() => {
    let running = true;

    const tick = () => {
      if (!running) return;
      if (isPlaying) {
        stepPhysics();
      }
      renderScene();
      animFrameRef.current = requestAnimationFrame(tick);
    };

    animFrameRef.current = requestAnimationFrame(tick);

    return () => {
      running = false;
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, [isPlaying, stepPhysics, renderScene]);

  // Resize canvas handler
  useEffect(() => {
    const handleResize = () => {
      const canvas = canvasRef.current;
      const container = containerRef.current;
      if (!canvas || !container) return;

      const dpr = window.devicePixelRatio || 1;
      const rect = container.getBoundingClientRect();
      const w = rect.width;
      const h = typeof height === "number" ? height : 620;

      canvas.width = w * dpr;
      canvas.height = h * dpr;
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
    };

    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, [height]);

  // Screen to Canvas Coordinates Converter
  const getCanvasCoords = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      const canvas = canvasRef.current;
      if (!canvas) return { x: 0, y: 0 };
      const rect = canvas.getBoundingClientRect();
      const mouseX = e.clientX - rect.left;
      const mouseY = e.clientY - rect.top;

      const { x, y, k } = transformRef.current;
      return {
        x: (mouseX - x) / k,
        y: (mouseY - y) / k,
      };
    },
    []
  );

  // Mouse Interaction Handlers
  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const { x: cx, y: cy } = getCanvasCoords(e);
    const nodes = simNodesRef.current;

    // Check if clicked on a node (reverse iteration to check top nodes first)
    let clickedNode: SimNode | null = null;
    for (let i = nodes.length - 1; i >= 0; i--) {
      const node = nodes[i];
      if (!activeTypes[node.type]) continue;
      const dx = cx - node.x;
      const dy = cy - node.y;
      if (dx * dx + dy * dy <= (node.radius + 6) * (node.radius + 6)) {
        clickedNode = node;
        break;
      }
    }

    if (clickedNode) {
      dragNodeRef.current = clickedNode;
      clickedNode.fx = clickedNode.x;
      clickedNode.fy = clickedNode.y;
      handleSelectNode(clickedNode);
    } else {
      isPanningRef.current = true;
      panStartRef.current = {
        x: e.clientX - transformRef.current.x,
        y: e.clientY - transformRef.current.y,
      };
    }
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const { x: cx, y: cy } = getCanvasCoords(e);

    // If dragging node
    if (dragNodeRef.current) {
      dragNodeRef.current.fx = cx;
      dragNodeRef.current.fy = cy;
      return;
    }

    // If panning canvas
    if (isPanningRef.current) {
      setTransform((prev) => ({
        ...prev,
        x: e.clientX - panStartRef.current.x,
        y: e.clientY - panStartRef.current.y,
      }));
      return;
    }

    // Hover detection
    const nodes = simNodesRef.current;
    let foundHover: SimNode | null = null;
    for (let i = nodes.length - 1; i >= 0; i--) {
      const node = nodes[i];
      if (!activeTypes[node.type]) continue;
      const dx = cx - node.x;
      const dy = cy - node.y;
      if (dx * dx + dy * dy <= (node.radius + 6) * (node.radius + 6)) {
        foundHover = node;
        break;
      }
    }
    setHoveredNode(foundHover);
  };

  const handleMouseUp = () => {
    if (dragNodeRef.current) {
      dragNodeRef.current.fx = null;
      dragNodeRef.current.fy = null;
      dragNodeRef.current = null;
    }
    isPanningRef.current = false;
  };

  // Zoom Handler with Wheel
  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;

    const zoomFactor = e.deltaY < 0 ? 1.15 : 0.87;
    setTransform((prev) => {
      const newK = Math.max(0.35, Math.min(3.2, prev.k * zoomFactor));
      const newX = mouseX - (mouseX - prev.x) * (newK / prev.k);
      const newY = mouseY - (mouseY - prev.y) * (newK / prev.k);
      return { x: newX, y: newY, k: newK };
    });
  };

  // Zoom Button Controls
  const handleZoom = (factor: number) => {
    const canvas = canvasRef.current;
    const centerX = canvas ? canvas.clientWidth / 2 : 450;
    const centerY = canvas ? canvas.clientHeight / 2 : 300;

    setTransform((prev) => {
      const newK = Math.max(0.35, Math.min(3.2, prev.k * factor));
      const newX = centerX - (centerX - prev.x) * (newK / prev.k);
      const newY = centerY - (centerY - prev.y) * (newK / prev.k);
      return { x: newX, y: newY, k: newK };
    });
  };

  const handleResetView = () => {
    setTransform({ x: 0, y: 0, k: 0.95 });
  };

  // Toggle node type visibility
  const toggleType = (typeKey: string) => {
    setActiveTypes((prev) => ({
      ...prev,
      [typeKey]: !prev[typeKey],
    }));
  };

  // Connected Neighbors for Selected Node
  const connectedNeighbors = useMemo(() => {
    if (!selectedNode) return [];
    const edges = simEdgesRef.current;
    const neighbors: Array<{ node: SimNode; relation: string; isTarget: boolean }> = [];

    edges.forEach((e) => {
      if (e.source === selectedNode.id && e.targetNode) {
        neighbors.push({ node: e.targetNode, relation: e.label || "connected to", isTarget: true });
      } else if (e.target === selectedNode.id && e.sourceNode) {
        neighbors.push({ node: e.sourceNode, relation: e.label || "connected from", isTarget: false });
      }
    });

    return neighbors;
  }, [selectedNode]);

  return (
    <div
      ref={containerRef}
      className={`relative rounded-2xl border border-[#EDE9FE] bg-[#FDFBF7] overflow-hidden shadow-xs select-none ${
        isFullscreen ? "fixed inset-0 z-50 rounded-none border-none bg-white" : ""
      }`}
      style={{ height: isFullscreen ? "100vh" : height }}
    >
      {/* ==============================================================================
          TOP CONTROLS & FILTER BAR
      ============================================================================== */}
      <div className="absolute top-3 left-3 right-3 z-10 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
        {/* Left: Search & Filter Pills */}
        <div className="flex flex-wrap items-center gap-1.5 pointer-events-auto">
          <div className="relative w-44 sm:w-56">
            <Input
              placeholder="Search graph nodes..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              leftIcon={<Search className="w-3.5 h-3.5 text-[#64748B]" />}
              className="h-8 text-xs bg-white/95 backdrop-blur-md border-[#CBD5E1] shadow-xs"
            />
            {searchTerm && (
              <button
                onClick={() => setSearchTerm("")}
                className="absolute right-2.5 top-2 text-[#94A3B8] hover:text-[#0F172A]"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>

          {/* Type Filter Buttons */}
          <div className="hidden sm:flex items-center gap-1 bg-white/90 backdrop-blur-md p-1 rounded-xl border border-[#E2E8F0] shadow-xs text-xs font-mono">
            {Object.entries(TYPE_PALETTE).map(([typeKey, cfg]) => {
              const active = activeTypes[typeKey];
              const Icon = cfg.icon;
              return (
                <button
                  key={typeKey}
                  onClick={() => toggleType(typeKey)}
                  className={`flex items-center gap-1 px-2.5 py-1 rounded-lg transition-all font-semibold ${
                    active
                      ? "text-white shadow-xs"
                      : "text-[#64748B] hover:text-[#0F172A] hover:bg-[#F8FAFC]"
                  }`}
                  style={{ backgroundColor: active ? cfg.primary : "transparent" }}
                >
                  <Icon className="w-3 h-3" />
                  <span className="capitalize">{typeKey}s</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Zoom & Canvas Actions */}
        <div className="flex items-center gap-1 bg-white/95 backdrop-blur-md p-1 rounded-xl border border-[#CBD5E1] shadow-xs pointer-events-auto">
          <button
            onClick={() => handleZoom(1.2)}
            className="p-1.5 rounded-lg text-[#475569] hover:bg-[#F1F5F9] hover:text-[#0F172A] transition-colors"
            title="Zoom In"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <button
            onClick={() => handleZoom(0.83)}
            className="p-1.5 rounded-lg text-[#475569] hover:bg-[#F1F5F9] hover:text-[#0F172A] transition-colors"
            title="Zoom Out"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <button
            onClick={handleResetView}
            className="p-1.5 rounded-lg text-[#475569] hover:bg-[#F1F5F9] hover:text-[#0F172A] transition-colors"
            title="Reset View / Center"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
          <div className="w-[1px] h-4 bg-[#E2E8F0] mx-0.5" />
          <button
            onClick={() => setIsPlaying(!isPlaying)}
            className="p-1.5 rounded-lg text-[#475569] hover:bg-[#F1F5F9] hover:text-[#0F172A] transition-colors"
            title={isPlaying ? "Pause Physics Simulation" : "Resume Simulation"}
          >
            {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
          </button>
          <button
            onClick={() => setIsFullscreen(!isFullscreen)}
            className="p-1.5 rounded-lg text-[#475569] hover:bg-[#F1F5F9] hover:text-[#0F172A] transition-colors"
            title={isFullscreen ? "Exit Fullscreen" : "Fullscreen"}
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* ==============================================================================
          HTML5 INTERACTIVE CANVAS
      ============================================================================== */}
      <canvas
        ref={canvasRef}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onWheel={handleWheel}
        className="w-full h-full cursor-grab active:cursor-grabbing block"
      />

      {/* ==============================================================================
          BOTTOM STATUS STRIP & LEGEND
      ============================================================================== */}
      <div className="absolute bottom-3 left-3 z-10 hidden md:flex items-center gap-3 bg-white/90 backdrop-blur-md px-3 py-1.5 rounded-xl border border-[#CBD5E1] shadow-xs text-xs font-mono text-[#64748B]">
        <span>
          <strong>{simNodesRef.current.length}</strong> Nodes
        </span>
        <span>•</span>
        <span>
          <strong>{simEdgesRef.current.length}</strong> Relations
        </span>
        <span>•</span>
        <span className="text-[11px] text-[#475569]">
          Scroll to zoom • Drag background to pan • Click node to inspect
        </span>
      </div>

      {/* ==============================================================================
          SLIDE-OUT NODE INSPECTOR PANEL
      ============================================================================== */}
      {selectedNode && (
        <div className="absolute top-3 right-3 bottom-3 w-80 sm:w-96 z-20 bg-white/95 backdrop-blur-lg border border-[#CBD5E1] rounded-2xl shadow-xl p-5 flex flex-col justify-between overflow-y-auto animate-fade-in">
          <div className="space-y-4">
            {/* Top Badge & Close */}
            <div className="flex items-center justify-between gap-2 border-b border-[#F1F5F9] pb-3">
              <span
                className="text-[11px] font-mono font-bold px-2.5 py-0.5 rounded-full text-white flex items-center gap-1.5"
                style={{ backgroundColor: selectedNode.color }}
              >
                {selectedNode.type.toUpperCase()}
              </span>

              <button
                onClick={() => handleSelectNode(null)}
                className="p-1 rounded-lg text-[#64748B] hover:text-[#0F172A] hover:bg-[#F1F5F9] transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Title & Group */}
            <div>
              <span className="text-[10px] font-mono text-[#64748B] uppercase block font-semibold">
                {selectedNode.group}
              </span>
              <h3 className="text-sm sm:text-base font-bold text-[#0F172A] leading-snug mt-0.5">
                {selectedNode.full_title}
              </h3>
            </div>

            {/* Sub-Metadata based on type */}
            <div className="p-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-2 text-xs">
              {selectedNode.type === "paper" && (
                <>
                  <div className="flex items-center justify-between">
                    <span className="text-[#64748B] font-mono">Authors:</span>
                    <span className="font-semibold text-[#0F172A] truncate max-w-[190px]">
                      {selectedNode.details?.authors || "Academic Group"}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[#64748B] font-mono">Published:</span>
                    <span className="font-semibold text-[#0F172A]">{selectedNode.details?.year || "2024"}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[#64748B] font-mono">Citations:</span>
                    <span className="font-bold text-[#4C1D95]">
                      {selectedNode.details?.citations || 0} indexed
                    </span>
                  </div>
                  {selectedNode.details?.venue && (
                    <div className="flex items-center justify-between">
                      <span className="text-[#64748B] font-mono">Venue:</span>
                      <span className="font-semibold text-[#0F172A] truncate max-w-[190px]">
                        {selectedNode.details?.venue}
                      </span>
                    </div>
                  )}
                </>
              )}

              {selectedNode.type === "patent" && (
                <>
                  <div className="flex items-center justify-between">
                    <span className="text-[#64748B] font-mono">Patent ID:</span>
                    <span className="font-bold text-[#D97706]">
                      {selectedNode.details?.patent_number || "PATENT"}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[#64748B] font-mono">Assignee:</span>
                    <span className="font-semibold text-[#0F172A] truncate max-w-[190px]">
                      {selectedNode.details?.assignee || "Assignee Group"}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[#64748B] font-mono">Filing Date:</span>
                    <span className="font-semibold text-[#0F172A]">
                      {selectedNode.details?.published_date || "Recent"}
                    </span>
                  </div>
                </>
              )}

              {selectedNode.type === "gap" && (
                <>
                  <div className="flex items-center justify-between">
                    <span className="text-[#64748B] font-mono">Gap Type:</span>
                    <span className="font-bold text-[#DC2626] uppercase">
                      {selectedNode.details?.gap_type || "Methodological"}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[#64748B] font-mono">Impact Score:</span>
                    <span className="font-bold text-[#DC2626]">
                      {selectedNode.details?.impact_score || 8.5} / 10
                    </span>
                  </div>
                </>
              )}

              {selectedNode.type === "hypothesis" && (
                <>
                  <div className="flex items-center justify-between">
                    <span className="text-[#64748B] font-mono">Confidence:</span>
                    <span className="font-bold text-[#2563EB]">
                      {Math.round((selectedNode.details?.confidence_score || 0.75) * 100)}%
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[#64748B] font-mono">Testability:</span>
                    <span className="font-bold text-[#059669]">
                      {selectedNode.details?.testability || "HIGH"}
                    </span>
                  </div>
                </>
              )}

              {selectedNode.type === "entity" && (
                <div>
                  <span className="text-[#64748B] font-mono block text-[10px] uppercase">Concept Scope:</span>
                  <p className="font-semibold text-[#0F172A] mt-0.5">
                    {selectedNode.details?.description || "Scientific entity cluster"}
                  </p>
                </div>
              )}
            </div>

            {/* Abstract or Content */}
            <div className="space-y-1">
              <span className="text-[10px] font-mono uppercase font-bold text-[#64748B] block">
                {selectedNode.type === "hypothesis"
                  ? "Scientific Rationale"
                  : selectedNode.type === "gap"
                  ? "Unsolved Problem Statement"
                  : "Abstract / Technical Claims"}
              </span>
              <p className="text-xs text-[#334155] leading-relaxed max-h-40 overflow-y-auto pr-1">
                {selectedNode.details?.abstract ||
                  selectedNode.details?.description ||
                  selectedNode.details?.rationale ||
                  "No detailed text recorded."}
              </p>
            </div>

            {/* Connected Graph Neighbors */}
            <div className="space-y-2 pt-2 border-t border-[#F1F5F9]">
              <span className="text-[10px] font-mono uppercase font-bold text-[#64748B] block">
                Connected Topology ({connectedNeighbors.length})
              </span>
              <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
                {connectedNeighbors.length === 0 ? (
                  <p className="text-[11px] text-[#94A3B8] italic">No direct incident relations.</p>
                ) : (
                  connectedNeighbors.map(({ node: neighbor, relation }, idx) => (
                    <div
                      key={idx}
                      onClick={() => handleSelectNode(neighbor)}
                      className="flex items-center justify-between p-2 rounded-lg bg-[#F8FAFC] hover:bg-[#EDE9FE] border border-[#E2E8F0] cursor-pointer transition-colors text-xs"
                    >
                      <div className="flex items-center gap-1.5 truncate max-w-[210px]">
                        <span
                          className="w-2 h-2 rounded-full flex-shrink-0"
                          style={{ backgroundColor: neighbor.color }}
                        />
                        <span className="font-semibold text-[#0F172A] truncate">
                          {neighbor.label}
                        </span>
                      </div>
                      <span className="text-[10px] font-mono text-[#64748B] bg-white px-1.5 py-0.5 rounded border border-[#CBD5E1]">
                        {relation}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Action Footer */}
          <div className="pt-3 border-t border-[#F1F5F9]">
            {selectedNode.details?.source_url ? (
              <a
                href={selectedNode.details.source_url}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-2 py-2 px-3 rounded-xl bg-[#4C1D95] hover:bg-[#3B0764] text-white font-bold text-xs shadow-xs transition-colors"
              >
                <span>Open in Source Registry</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            ) : selectedNode.details?.project_id ? (
              <a
                href={`/dashboard/projects/${selectedNode.details.project_id}`}
                className="w-full inline-flex items-center justify-center gap-2 py-2 px-3 rounded-xl bg-[#4C1D95] hover:bg-[#3B0764] text-white font-bold text-xs shadow-xs transition-colors"
              >
                <span>Open in Project Workspace</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </a>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}
