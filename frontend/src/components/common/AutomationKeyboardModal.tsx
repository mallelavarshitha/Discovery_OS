"use client";

import React, { useState, useEffect } from "react";
import {
  Keyboard,
  X,
  Search,
  Zap,
  Play,
  RotateCw,
  LayoutDashboard,
  BookOpen,
  Brain,
  Sparkles,
  TestTube2,
  FileCheck2,
  Award,
  Layers,
  Check,
  Code2,
  ArrowRight,
  Sliders,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import {
  AUTOMATION_SHORTCUTS,
  AutomationShortcut,
} from "@/hooks/useKeyboardAutomation";

interface AutomationKeyboardModalProps {
  isOpen: boolean;
  onClose: () => void;
  onExecuteShortcut: (shortcut: AutomationShortcut) => void;
}

export function AutomationKeyboardModal({
  isOpen,
  onClose,
  onExecuteShortcut,
}: AutomationKeyboardModalProps) {
  const [activeCategory, setActiveCategory] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [lastExecutedId, setLastExecutedId] = useState<string | null>(null);
  const [pressedKeys, setPressedKeys] = useState<string[]>([]);

  // Track live keypresses for visualizer
  useEffect(() => {
    if (!isOpen) return;

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        onClose();
        return;
      }
      const keyName = e.key === " " ? "Space" : e.key;
      setPressedKeys((prev) => Array.from(new Set([...prev, keyName])));
    }

    function handleKeyUp(e: KeyboardEvent) {
      const keyName = e.key === " " ? "Space" : e.key;
      setPressedKeys((prev) => prev.filter((k) => k !== keyName));
    }

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const filteredShortcuts = AUTOMATION_SHORTCUTS.filter((s) => {
    const matchesCategory =
      activeCategory === "all" || s.category === activeCategory;
    const matchesSearch =
      searchQuery === "" ||
      s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.keys.some((k) => k.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesCategory && matchesSearch;
  });

  const handleRun = (shortcut: AutomationShortcut) => {
    onExecuteShortcut(shortcut);
    setLastExecutedId(shortcut.id);
    setTimeout(() => setLastExecutedId(null), 1800);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-fade-in">
      <div
        className="relative w-full max-w-4xl max-h-[90vh] bg-white rounded-3xl border border-[#E5D6BD] shadow-2xl flex flex-col overflow-hidden text-[#2B1607]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-6 border-b border-[#E5D6BD] bg-[#FDF9F0] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-[#F3EBD9] text-[#6E4928] border border-[#D7CEBD] shadow-2xs">
              <Keyboard className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-extrabold text-[#2B1607] tracking-tight">
                  Automation Keyboard & Control Center
                </h2>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-mono font-bold bg-[#ECFDF5] text-[#047857] border border-[#A7F3D0]">
                  Active
                </span>
              </div>
              <p className="text-xs text-[#8A6440]">
                Instant keyboard hotkeys to automate research pipelines, replay agent reasoning, and jump across stages.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-[#8A6440] hover:text-[#2B1607] hover:bg-[#F3EBD9] transition-colors cursor-pointer"
            title="Close modal (Esc)"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Live Keypress Visualizer Strip */}
        <div className="px-6 py-2.5 bg-[#FAF6ED] border-b border-[#E5D6BD] flex flex-wrap items-center justify-between gap-3 text-xs font-mono">
          <div className="flex items-center gap-2">
            <Zap className="w-3.5 h-3.5 text-[#6E4928]" />
            <span className="font-bold text-[#6E4928] uppercase tracking-wider text-[11px]">
              Live Key Sensor:
            </span>
            {pressedKeys.length > 0 ? (
              <div className="flex items-center gap-1">
                {pressedKeys.map((k) => (
                  <kbd
                    key={k}
                    className="px-2 py-0.5 rounded bg-[#381E0B] text-white font-bold text-[11px] shadow-xs animate-pulse"
                  >
                    {k}
                  </kbd>
                ))}
              </div>
            ) : (
              <span className="text-[#8A6440] text-[11px] italic">
                Press any shortcut key on your keyboard to trigger actions
              </span>
            )}
          </div>
          <span className="text-[10px] text-[#8A6440]">
            Press <kbd className="px-1.5 py-0.5 rounded bg-white border border-[#D7CEBD] text-[#381E0B] font-bold">?</kbd> anywhere to toggle this panel
          </span>
        </div>

        {/* Toolbar: Category Filters & Search */}
        <div className="p-4 border-b border-[#E5D6BD] bg-[#FDF9F0] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { id: "all", label: "All Shortcuts" },
              { id: "pipeline", label: "Pipeline Automation" },
              { id: "console", label: "Time-Travel & Console" },
              { id: "navigation", label: "Stage Navigation" },
            ].map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setActiveCategory(cat.id)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                  activeCategory === cat.id
                    ? "bg-[#381E0B] text-white shadow-xs font-bold"
                    : "bg-white text-[#6E4928] hover:text-[#2B1607] hover:bg-[#F3EBD9] border border-[#D7CEBD]"
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[#8A6440] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search hotkeys..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-8 pr-3 py-1.5 bg-white border border-[#D7CEBD] focus:border-[#6E4928] rounded-xl text-xs text-[#2B1607] placeholder-[#A07850]/60 focus:outline-none w-full sm:w-56 shadow-2xs"
            />
          </div>
        </div>

        {/* Shortcuts Grid List */}
        <div className="flex-1 p-6 overflow-y-auto space-y-3 bg-[#FAF6ED]">
          {filteredShortcuts.length === 0 ? (
            <div className="py-12 text-center text-[#8A6440] space-y-2 bg-white rounded-2xl border border-[#E5D6BD] p-8">
              <Keyboard className="w-8 h-8 mx-auto text-[#8A6440]" />
              <p className="text-sm font-semibold text-[#2B1607]">No shortcuts match your search.</p>
              <p className="text-xs text-[#8A6440]">Try clearing your search query or picking another category.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {filteredShortcuts.map((s) => {
                const isExecuted = lastExecutedId === s.id;
                return (
                  <div
                    key={s.id}
                    className={`p-4 rounded-2xl border transition-all duration-200 bg-white flex flex-col justify-between gap-3 ${
                      isExecuted
                        ? "border-[#10B981] bg-[#ECFDF5] shadow-md scale-[1.01]"
                        : "border-[#E5D6BD] hover:border-[#6E4928] shadow-xs"
                    }`}
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-[#2B1607] flex items-center gap-1.5">
                          {s.category === "pipeline" && <Zap className="w-3.5 h-3.5 text-[#6E4928]" />}
                          {s.category === "console" && <Play className="w-3.5 h-3.5 text-[#047857]" />}
                          {s.category === "navigation" && <Layers className="w-3.5 h-3.5 text-[#8A6440]" />}
                          <span>{s.name}</span>
                        </span>

                        {/* Keyboard Badge Cap */}
                        <div className="flex items-center gap-1">
                          {s.keys.map((k, idx) =>
                            k === "then" || k === "or" ? (
                              <span key={idx} className="text-[10px] text-[#8A6440] font-mono italic px-0.5">
                                {k}
                              </span>
                            ) : (
                              <kbd
                                key={idx}
                                className="px-2 py-0.5 rounded-lg bg-[#F3EBD9] border border-[#D7CEBD] text-[11px] font-mono font-bold text-[#381E0B] shadow-2xs"
                              >
                                {k}
                              </kbd>
                            )
                          )}
                        </div>
                      </div>

                      <p className="text-[11px] text-[#8A6440] leading-relaxed">
                        {s.description}
                      </p>
                    </div>

                    {/* Action Run Trigger */}
                    <div className="flex items-center justify-between pt-2 border-t border-[#E5D6BD]">
                      <span className="text-[10px] font-mono text-[#8A6440] uppercase tracking-wider">
                        Action: <strong className="text-[#2B1607]">{s.actionType}</strong>
                      </span>

                      <Button
                        variant={isExecuted ? "primary" : "secondary"}
                        size="sm"
                        onClick={() => handleRun(s)}
                        className={`h-7 px-3 text-[11px] font-mono font-bold flex items-center gap-1.5 transition-all ${
                          isExecuted
                            ? "bg-[#10B981] hover:bg-[#059669] text-white"
                            : "text-[#6E4928] hover:text-[#2B1607] bg-[#FDF9F0] border-[#D7CEBD]"
                        }`}
                      >
                        {isExecuted ? (
                          <>
                            <Check className="w-3 h-3" />
                            <span>Executed!</span>
                          </>
                        ) : (
                          <>
                            <Zap className="w-3 h-3" />
                            <span>Run Now</span>
                          </>
                        )}
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-[#E5D6BD] bg-[#FDF9F0] flex flex-wrap items-center justify-between gap-3 text-xs">
          <span className="text-[#8A6440]">
            <strong>Tip:</strong> Short sequence shortcuts (like <kbd className="px-1.5 py-0.5 rounded bg-white border border-[#D7CEBD] text-[#381E0B] font-mono font-bold">G</kbd> then <kbd className="px-1.5 py-0.5 rounded bg-white border border-[#D7CEBD] text-[#381E0B] font-mono font-bold">K</kbd>) work anytime you are not typing in a text field.
          </span>
          <Button variant="secondary" size="sm" onClick={onClose} className="text-xs">
            Close Control Center
          </Button>
        </div>
      </div>
    </div>
  );
}
