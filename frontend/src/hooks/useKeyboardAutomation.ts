"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { useRouter, usePathname } from "next/navigation";

export interface AutomationShortcut {
  id: string;
  category: "pipeline" | "console" | "navigation" | "system";
  name: string;
  description: string;
  keys: string[];
  actionType: string;
  actionPayload?: any;
}

export const AUTOMATION_SHORTCUTS: AutomationShortcut[] = [
  // Pipeline Automation
  {
    id: "run-pipeline",
    category: "pipeline",
    name: "Run Full Discovery Pipeline",
    description: "Triggers the complete 7-stage autonomous AI research pipeline for the active project.",
    keys: ["Alt", "R"],
    actionType: "pipeline:run_all",
  },
  {
    id: "run-gaps",
    category: "pipeline",
    name: "Run Gap Analysis",
    description: "Triggers Stage 3 Literature Whitespace & Gap Reasoning Agent.",
    keys: ["Alt", "G"],
    actionType: "pipeline:run_gaps",
  },
  {
    id: "run-hypotheses",
    category: "pipeline",
    name: "Synthesize Hypotheses",
    description: "Triggers Stage 4 Bayesian Hypothesis Generator Agent.",
    keys: ["Alt", "H"],
    actionType: "pipeline:run_hypotheses",
  },
  {
    id: "run-protocols",
    category: "pipeline",
    name: "Generate Protocols",
    description: "Triggers Stage 5 In Silico Protocol Architect Agent.",
    keys: ["Alt", "P"],
    actionType: "pipeline:run_protocols",
  },
  {
    id: "run-patents",
    category: "pipeline",
    name: "Screen Patent Prior-Art",
    description: "Triggers Stage 6 Patent Claim & FTO Examiner Agent.",
    keys: ["Alt", "C"],
    actionType: "pipeline:run_patents",
  },

  // Console & Time-Travel Player
  {
    id: "step-jump-step1",
    category: "console",
    name: "Jump to Step 1 (Rewind)",
    description: "Instantly jumps to Step 1 in the Agent Console / Time-Travel Player.",
    keys: ["0"],
    actionType: "console:step1",
  },
  {
    id: "step-play-pause",
    category: "console",
    name: "Play / Pause Time-Travel",
    description: "Toggles auto-play replay of agent decisions in the Time-Travel player.",
    keys: ["Space"],
    actionType: "console:playpause",
  },
  {
    id: "step-prev",
    category: "console",
    name: "Previous Step",
    description: "Moves back 1 step in the time-travel replay sequence.",
    keys: ["[", "or", "←"],
    actionType: "console:prev",
  },
  {
    id: "step-next",
    category: "console",
    name: "Next Step",
    description: "Advances 1 step forward in the time-travel replay sequence.",
    keys: ["]", "or", "→"],
    actionType: "console:next",
  },
  {
    id: "mode-flow",
    category: "console",
    name: "Switch to Flow Cards Mode",
    description: "Changes the console layout to Structured Flow Cards.",
    keys: ["Shift", "F"],
    actionType: "console:view_cards",
  },
  {
    id: "mode-stepper",
    category: "console",
    name: "Switch to Time-Travel Player",
    description: "Switches to the Step-by-Step interactive replay player.",
    keys: ["Shift", "P"],
    actionType: "console:view_stepper",
  },
  {
    id: "mode-stages",
    category: "console",
    name: "Switch to Pipeline Stages Mode",
    description: "Groups agent activity into Stage 2-7 accordions.",
    keys: ["Shift", "S"],
    actionType: "console:view_stages",
  },
  {
    id: "mode-table",
    category: "console",
    name: "Switch to Structured Table Grid",
    description: "Switches the console to the high-contrast tabular telemetry grid.",
    keys: ["Shift", "T"],
    actionType: "console:view_table",
  },
  {
    id: "export-audit",
    category: "console",
    name: "Export Markdown Audit Log",
    description: "Downloads the full multi-agent execution audit log as a Markdown file.",
    keys: ["Shift", "E"],
    actionType: "console:export_log",
  },

  // Quick Navigation
  {
    id: "nav-dashboard",
    category: "navigation",
    name: "Go to Dashboard",
    description: "Navigates to the main DiscoveryOS project overview.",
    keys: ["G", "then", "D"],
    actionType: "nav:/dashboard",
  },
  {
    id: "nav-ideas",
    category: "navigation",
    name: "Go to Idea Generator",
    description: "Navigates to Stage 1 New Idea & Inception generator.",
    keys: ["G", "then", "I"],
    actionType: "nav:/dashboard/ideas",
  },
  {
    id: "nav-knowledge",
    category: "navigation",
    name: "Go to Knowledge Base",
    description: "Navigates to Stage 2 Literature & Knowledge Graph explorer.",
    keys: ["G", "then", "K"],
    actionType: "nav:/dashboard/knowledge",
  },
  {
    id: "nav-gaps",
    category: "navigation",
    name: "Go to Research Gaps",
    description: "Navigates to Stage 3 Research Gap identification.",
    keys: ["G", "then", "G"],
    actionType: "nav:/dashboard/gaps",
  },
  {
    id: "nav-hypotheses",
    category: "navigation",
    name: "Go to Hypotheses",
    description: "Navigates to Stage 4 Bayesian Hypotheses.",
    keys: ["G", "then", "H"],
    actionType: "nav:/dashboard/hypotheses",
  },
  {
    id: "nav-experiments",
    category: "navigation",
    name: "Go to Experiments",
    description: "Navigates to Stage 5 In Silico Protocol Architect.",
    keys: ["G", "then", "P"],
    actionType: "nav:/dashboard/experiments",
  },
  {
    id: "nav-patents",
    category: "navigation",
    name: "Go to Patents",
    description: "Navigates to Stage 6 Patent & Prior-Art screen.",
    keys: ["G", "then", "C"],
    actionType: "nav:/dashboard/patents",
  },
  {
    id: "nav-admin",
    category: "navigation",
    name: "Go to Admin Governance",
    description: "Navigates to System Security, Backups & Governance.",
    keys: ["G", "then", "A"],
    actionType: "nav:/dashboard/admin",
  },

  // System
  {
    id: "sys-search",
    category: "system",
    name: "Global Search & Command",
    description: "Opens the global project search and command palette.",
    keys: ["Ctrl", "K"],
    actionType: "sys:search",
  },
  {
    id: "sys-shortcuts",
    category: "system",
    name: "Keyboard Shortcuts Center",
    description: "Opens the interactive Automation Keyboard shortcuts modal.",
    keys: ["?"],
    actionType: "sys:shortcuts_modal",
  },
];

export function useKeyboardAutomation({
  onToggleShortcutsModal,
  onTriggerHud,
}: {
  onToggleShortcutsModal?: () => void;
  onTriggerHud?: (message: string, keys: string) => void;
} = {}) {
  const router = useRouter();
  const pathname = usePathname();
  const gSequencePendingRef = useRef(false);
  const gSequenceTimerRef = useRef<NodeJS.Timeout | null>(null);

  const dispatchAutomationEvent = useCallback(
    (actionType: string, actionPayload?: any, label?: string, keyText?: string) => {
      if (typeof window === "undefined") return;

      if (actionType.startsWith("nav:")) {
        const route = actionType.replace("nav:", "");
        router.push(route);
        if (onTriggerHud) {
          onTriggerHud(`Navigating to ${label || route}`, keyText || "G sequence");
        }
        return;
      }

      if (actionType === "sys:shortcuts_modal") {
        if (onToggleShortcutsModal) {
          onToggleShortcutsModal();
        }
        return;
      }

      // Dispatch global custom event for console / project controllers
      const event = new CustomEvent("discoveryos:automation", {
        detail: {
          action: actionType,
          payload: actionPayload,
          timestamp: Date.now(),
        },
      });
      window.dispatchEvent(event);

      if (onTriggerHud && label) {
        onTriggerHud(label, keyText || "Shortcut");
      }
    },
    [router, onToggleShortcutsModal, onTriggerHud]
  );

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      // Ignore keystrokes inside text inputs, textareas, contenteditable elements
      const target = e.target as HTMLElement;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }

      const key = e.key;

      // 1. Check for '?' to toggle Shortcuts Modal
      if (key === "?" && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        dispatchAutomationEvent("sys:shortcuts_modal", null, "Shortcuts Center", "?");
        return;
      }

      // 2. Check for Alt + R (Run Pipeline)
      if (e.altKey && (key === "r" || key === "R")) {
        e.preventDefault();
        dispatchAutomationEvent("pipeline:run_all", null, "Run Full Discovery Pipeline", "Alt+R");
        return;
      }

      // 3. Check for Alt + G (Run Gaps)
      if (e.altKey && (key === "g" || key === "G")) {
        e.preventDefault();
        dispatchAutomationEvent("pipeline:run_gaps", null, "Run Gap Analysis Agent", "Alt+G");
        return;
      }

      // 4. Check for Alt + H (Run Hypotheses)
      if (e.altKey && (key === "h" || key === "H")) {
        e.preventDefault();
        dispatchAutomationEvent("pipeline:run_hypotheses", null, "Run Bayesian Hypothesis Agent", "Alt+H");
        return;
      }

      // 5. Check for Alt + P (Run Protocols)
      if (e.altKey && (key === "p" || key === "P")) {
        e.preventDefault();
        dispatchAutomationEvent("pipeline:run_protocols", null, "Run Protocol Architect Agent", "Alt+P");
        return;
      }

      // 6. Check for Alt + C (Run Patents)
      if (e.altKey && (key === "c" || key === "C")) {
        e.preventDefault();
        dispatchAutomationEvent("pipeline:run_patents", null, "Run Patent Examiner Agent", "Alt+C");
        return;
      }

      // 7. Check for Shift + F (View Flow)
      if (e.shiftKey && !e.ctrlKey && !e.altKey && (key === "F" || key === "f")) {
        e.preventDefault();
        dispatchAutomationEvent("console:view_cards", null, "View Mode: Flow Cards", "Shift+F");
        return;
      }

      // 8. Check for Shift + P (View Stepper)
      if (e.shiftKey && !e.ctrlKey && !e.altKey && (key === "P" || key === "p")) {
        e.preventDefault();
        dispatchAutomationEvent("console:view_stepper", null, "View Mode: Step-by-Step Player", "Shift+P");
        return;
      }

      // 9. Check for Shift + S (View Stages)
      if (e.shiftKey && !e.ctrlKey && !e.altKey && (key === "S" || key === "s")) {
        e.preventDefault();
        dispatchAutomationEvent("console:view_stages", null, "View Mode: Pipeline Stages", "Shift+S");
        return;
      }

      // 10. Check for Shift + T (View Table)
      if (e.shiftKey && !e.ctrlKey && !e.altKey && (key === "T" || key === "t")) {
        e.preventDefault();
        dispatchAutomationEvent("console:view_table", null, "View Mode: Structured Table Grid", "Shift+T");
        return;
      }

      // 11. Check for Shift + E (Export Markdown Audit Log)
      if (e.shiftKey && !e.ctrlKey && !e.altKey && (key === "E" || key === "e")) {
        e.preventDefault();
        dispatchAutomationEvent("console:export_log", null, "Export Audit Log", "Shift+E");
        return;
      }

      // 12. Check for Space (Play / Pause Stepper)
      if (key === " " && !e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey) {
        e.preventDefault();
        dispatchAutomationEvent("console:playpause", null, "Play/Pause Time-Travel", "Space");
        return;
      }

      // 13. Check for '[' or ArrowLeft (Prev Step)
      if ((key === "[" || key === "ArrowLeft") && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        dispatchAutomationEvent("console:prev", null, "Step Backward", key === "[" ? "[" : "←");
        return;
      }

      // 14. Check for ']' or ArrowRight (Next Step)
      if ((key === "]" || key === "ArrowRight") && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        dispatchAutomationEvent("console:next", null, "Step Forward", key === "]" ? "]" : "→");
        return;
      }

      // 15. Check for '0' (Jump to Step 1)
      if (key === "0" && !e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey) {
        e.preventDefault();
        dispatchAutomationEvent("console:step1", null, "Jumped to Step 1 (Rewind)", "0");
        return;
      }

      // 16. Two-Key 'G' Navigation sequence ('G' then letter)
      if ((key === "g" || key === "G") && !e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey) {
        if (!gSequencePendingRef.current) {
          gSequencePendingRef.current = true;
          if (onTriggerHud) {
            onTriggerHud("Press D, I, K, G, H, P, C, or A", "G...");
          }
          if (gSequenceTimerRef.current) clearTimeout(gSequenceTimerRef.current);
          gSequenceTimerRef.current = setTimeout(() => {
            gSequencePendingRef.current = false;
          }, 1500);
          return;
        }
      }

      if (gSequencePendingRef.current) {
        gSequencePendingRef.current = false;
        if (gSequenceTimerRef.current) clearTimeout(gSequenceTimerRef.current);

        const lower = key.toLowerCase();
        if (lower === "d") {
          e.preventDefault();
          dispatchAutomationEvent("nav:/dashboard", null, "Dashboard", "G + D");
        } else if (lower === "i") {
          e.preventDefault();
          dispatchAutomationEvent("nav:/dashboard/ideas", null, "Idea Generator", "G + I");
        } else if (lower === "k") {
          e.preventDefault();
          dispatchAutomationEvent("nav:/dashboard/knowledge", null, "Knowledge Base", "G + K");
        } else if (lower === "g") {
          e.preventDefault();
          dispatchAutomationEvent("nav:/dashboard/gaps", null, "Research Gaps", "G + G");
        } else if (lower === "h") {
          e.preventDefault();
          dispatchAutomationEvent("nav:/dashboard/hypotheses", null, "Hypotheses", "G + H");
        } else if (lower === "p") {
          e.preventDefault();
          dispatchAutomationEvent("nav:/dashboard/experiments", null, "Experiments", "G + P");
        } else if (lower === "c") {
          e.preventDefault();
          dispatchAutomationEvent("nav:/dashboard/patents", null, "Patents", "G + C");
        } else if (lower === "a") {
          e.preventDefault();
          dispatchAutomationEvent("nav:/dashboard/admin", null, "Admin Governance", "G + A");
        }
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      if (gSequenceTimerRef.current) clearTimeout(gSequenceTimerRef.current);
    };
  }, [dispatchAutomationEvent, onTriggerHud]);

  return {
    shortcuts: AUTOMATION_SHORTCUTS,
    executeShortcut: (shortcut: AutomationShortcut) => {
      dispatchAutomationEvent(
        shortcut.actionType,
        shortcut.actionPayload,
        shortcut.name,
        shortcut.keys.join(" + ")
      );
    },
  };
}
