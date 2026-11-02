"use client";

import React, { useState, useEffect } from "react";
import { Zap, Sparkles } from "lucide-react";

export interface AutomationHudEvent {
  message: string;
  keys: string;
  timestamp: number;
}

export function AutomationHud() {
  const [currentEvent, setCurrentEvent] = useState<AutomationHudEvent | null>(null);

  useEffect(() => {
    function handleAutomation(e: Event) {
      const customEvent = e as CustomEvent<{ action: string; payload: any }>;
      // If needed, we can listen directly
    }

    function handleCustomHud(e: Event) {
      const customEvent = e as CustomEvent<AutomationHudEvent>;
      if (customEvent.detail) {
        setCurrentEvent(customEvent.detail);
        const timer = setTimeout(() => {
          setCurrentEvent(null);
        }, 2200);
        return () => clearTimeout(timer);
      }
    }

    window.addEventListener("discoveryos:hud", handleCustomHud);
    return () => window.removeEventListener("discoveryos:hud", handleCustomHud);
  }, []);

  if (!currentEvent) return null;

  return (
    <div className="fixed bottom-6 right-6 z-50 animate-bounce-short pointer-events-none">
      <div className="flex items-center gap-2.5 px-4 py-2.5 rounded-2xl bg-[#7C3F00] text-white border border-[#FAF7F2]/20 shadow-2xl backdrop-blur-md">
        <div className="p-1 rounded-lg bg-white/20 text-[#FAF7F2]">
          <Zap className="w-4 h-4 text-[#87A96B]" />
        </div>
        <div className="flex items-center gap-2 font-mono text-xs">
          <span className="font-extrabold text-white">
            {currentEvent.message}
          </span>
          <kbd className="px-2 py-0.5 rounded bg-black/30 border border-white/20 text-[10px] text-[#FAF7F2] font-bold">
            {currentEvent.keys}
          </kbd>
        </div>
      </div>
    </div>
  );
}
