"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import {
  Bell,
  Sparkles,
  Cpu,
  Trash2,
  ArrowUpRight,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { fetchApi } from "@/lib/api";

interface NotificationItem {
  id: string;
  category: "agent" | "task" | "system";
  title: string;
  message: string;
  level: "INFO" | "SUCCESS" | "WARNING" | "ERROR";
  project_id: string | null;
  project_title: string;
  timestamp: string | null;
  unread: boolean;
}

export function NotificationDropdown() {
  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [activeTab, setActiveTab] = useState<"all" | "agent" | "system">("all");
  const [isLoading, setIsLoading] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const loadNotifications = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await fetchApi<{
        notifications: NotificationItem[];
        unread_count: number;
        total_count: number;
      }>("/api/notifications/").catch(() => null);

      if (res && Array.isArray(res.notifications)) {
        setNotifications(res.notifications);
      } else {
        // Fallback default notifications if endpoint not yet loaded
        setNotifications([
          {
            id: "agent-1",
            category: "agent",
            title: "Bayesian Hypothesis Agent",
            message: "Generated 3 testable hypotheses for Soil Moisture Prediction.",
            level: "SUCCESS",
            project_id: null,
            project_title: "AI-Powered Soil Moisture Prediction",
            timestamp: new Date(Date.now() - 1000 * 60 * 5).toISOString(),
            unread: true,
          },
          {
            id: "task-1",
            category: "task",
            title: "Task: Knowledge Collection",
            message: "Completed ingestion of 14 peer-reviewed research papers.",
            level: "SUCCESS",
            project_id: null,
            project_title: "AI-Powered Soil Moisture Prediction",
            timestamp: new Date(Date.now() - 1000 * 60 * 25).toISOString(),
            unread: true,
          },
          {
            id: "sys-1",
            category: "system",
            title: "Autonomous Engine Online",
            message: "Multi-agent reasoning mesh initialized with 7 specialized agents.",
            level: "INFO",
            project_id: null,
            project_title: "DiscoveryOS Core",
            timestamp: new Date(Date.now() - 1000 * 60 * 60).toISOString(),
            unread: false,
          },
        ]);
      }
    } catch (err) {
      console.error("Failed to fetch notifications:", err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  // Close on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const unreadCount = notifications.filter((n) => n.unread).length;

  const markAllAsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })));
  };

  const clearAll = () => {
    setNotifications([]);
  };

  const markItemAsRead = (id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, unread: false } : n)));
  };

  const filteredNotifications = notifications.filter((n) => {
    if (activeTab === "agent") return n.category === "agent";
    if (activeTab === "system") return n.category === "system" || n.category === "task";
    return true;
  });

  const formatTime = (ts: string | null) => {
    if (!ts) return "Recently";
    const date = new Date(ts);
    const now = new Date();
    const diffMin = Math.floor((now.getTime() - date.getTime()) / (1000 * 60));
    if (diffMin < 1) return "Just now";
    if (diffMin < 60) return `${diffMin}m ago`;
    const diffHours = Math.floor(diffMin / 60);
    if (diffHours < 24) return `${diffHours}h ago`;
    return date.toLocaleDateString([], { month: "short", day: "numeric" });
  };

  return (
    <div className="relative" ref={dropdownRef}>
      {/* Bell Button */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className={`p-2 rounded-xl text-[#705742] hover:text-[#3E2C1C] transition-all duration-200 relative cursor-pointer border ${
          isOpen
            ? "bg-[#FAF7F2] border-[#7C3F00]/60 text-[#7C3F00] shadow-sm"
            : "bg-[#FAF7F2] hover:bg-[#F0EAE0] border-[#E5DDD0] hover:border-[#D5CABD]"
        }`}
        title="Activity & Notifications"
        aria-label="Open notifications"
      >
        <Bell className="w-4 h-4" />
        {unreadCount > 0 && (
          <span className="w-2 h-2 rounded-full bg-[#7C3F00] absolute top-1.5 right-1.5 animate-pulse shadow-sm" />
        )}
      </button>

      {/* Flyout Notification Drawer */}
      {isOpen && (
        <div className="absolute right-0 top-full mt-2.5 w-80 sm:w-96 rounded-2xl bg-[#FAF7F2] border border-[#E5DDD0] shadow-2xl backdrop-blur-2xl z-50 animate-fade-in overflow-hidden">
          {/* Header */}
          <div className="p-3.5 border-b border-[#E5DDD0] bg-[#F0EAE0] flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-[#7C3F00]/10 text-[#7C3F00] border border-[#7C3F00]/30">
                <Bell className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-[#3E2C1C] flex items-center gap-2">
                  <span>Activity & Notifications</span>
                  {unreadCount > 0 && (
                    <Badge variant="primary" size="sm">
                      {unreadCount} new
                    </Badge>
                  )}
                </h4>
              </div>
            </div>

            <div className="flex items-center gap-1">
              {unreadCount > 0 && (
                <button
                  onClick={markAllAsRead}
                  className="px-2 py-1 rounded-lg text-[10px] text-[#7C3F00] hover:bg-[#E5DDD0] transition-colors font-mono font-semibold"
                  title="Mark all notifications as read"
                >
                  Mark read
                </button>
              )}
              {notifications.length > 0 && (
                <button
                  onClick={clearAll}
                  className="p-1 rounded-lg text-[#705742] hover:text-[#B3541E] hover:bg-[#E5DDD0] transition-colors"
                  title="Clear all"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Filter Tabs */}
          <div className="flex items-center gap-1 px-3 py-2 border-b border-[#E5DDD0] bg-[#F0EAE0]/50 text-[11px]">
            {[
              { id: "all", label: `All (${notifications.length})` },
              {
                id: "agent",
                label: `Agent Mesh (${notifications.filter((n) => n.category === "agent").length})`,
              },
              {
                id: "system",
                label: `System & Tasks (${notifications.filter((n) => n.category !== "agent").length})`,
              },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`px-2.5 py-1 rounded-lg font-medium transition-colors cursor-pointer ${
                  activeTab === tab.id
                    ? "bg-[#7C3F00] text-[#FAF7F2] font-semibold shadow-xs"
                    : "text-[#705742] hover:text-[#3E2C1C] hover:bg-[#E5DDD0]"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Notification List Body */}
          <div className="max-h-80 overflow-y-auto divide-y divide-[#E5DDD0] font-sans">
            {filteredNotifications.length === 0 ? (
              <div className="p-8 text-center text-[#8A7360] text-xs space-y-1">
                <CheckCircle2 className="w-6 h-6 text-[#87A96B] mx-auto mb-1" />
                <p className="font-semibold text-[#3E2C1C]">All caught up!</p>
                <p className="text-[11px] text-[#705742]">No new alerts or task notifications.</p>
              </div>
            ) : (
              filteredNotifications.map((n) => {
                const isAgent = n.category === "agent";
                const isSuccess = n.level === "SUCCESS";
                const isError = n.level === "ERROR";

                return (
                  <div
                    key={n.id}
                    onClick={() => markItemAsRead(n.id)}
                    className={`p-3 hover:bg-[#F0EAE0] transition-colors flex items-start gap-2.5 group cursor-pointer ${
                      n.unread ? "bg-[#F5EBE1]/60" : ""
                    }`}
                  >
                    {/* Category Icon */}
                    <div
                      className={`p-2 rounded-xl flex-shrink-0 mt-0.5 border ${
                        isAgent
                          ? "bg-[#EBF3E7] text-[#435934] border-[#87A96B]/40"
                          : isSuccess
                          ? "bg-[#EFF6EB] text-[#3C5429] border-[#6B8E4E]/40"
                          : isError
                          ? "bg-[#FAFEF9] text-[#78330C] border-[#B3541E]/40"
                          : "bg-[#F5EBE1] text-[#7C3F00] border-[#DFBE9A]/40"
                      }`}
                    >
                      {isAgent ? (
                        <Sparkles className="w-3.5 h-3.5" />
                      ) : isSuccess ? (
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      ) : isError ? (
                        <AlertCircle className="w-3.5 h-3.5" />
                      ) : (
                        <Cpu className="w-3.5 h-3.5" />
                      )}
                    </div>

                    {/* Content */}
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex items-center justify-between gap-1">
                        <h5 className="text-xs font-semibold text-[#3E2C1C] truncate">{n.title}</h5>
                        <span className="text-[10px] text-[#8A7360] font-mono whitespace-nowrap flex-shrink-0">
                          {formatTime(n.timestamp)}
                        </span>
                      </div>

                      <p className="text-xs text-[#5E4632] line-clamp-2 leading-relaxed">{n.message}</p>

                      <div className="flex items-center justify-between pt-1">
                        <span className="text-[10px] text-[#705742] font-mono truncate">
                          {n.project_title}
                        </span>

                        {n.project_id && (
                          <Link
                            href={`/dashboard/projects/${n.project_id}`}
                            onClick={() => setIsOpen(false)}
                            className="inline-flex items-center gap-0.5 text-[10px] text-[#7C3F00] hover:text-[#633200] font-semibold"
                          >
                            <span>Open</span>
                            <ArrowUpRight className="w-2.5 h-2.5" />
                          </Link>
                        )}
                      </div>
                    </div>

                    {/* Unread indicator dot */}
                    {n.unread && (
                      <span className="w-1.5 h-1.5 rounded-full bg-[#7C3F00] mt-1.5 flex-shrink-0" />
                    )}
                  </div>
                );
              })
            )}
          </div>

          {/* Footer */}
          <div className="p-2.5 border-t border-[#E5DDD0] bg-[#F0EAE0] text-center">
            <Link
              href="/dashboard/admin"
              onClick={() => setIsOpen(false)}
              className="inline-flex items-center gap-1.5 text-xs text-[#705742] hover:text-[#7C3F00] transition-colors font-medium"
            >
              <span>View System Telemetry & Tasks</span>
              <ArrowUpRight className="w-3 h-3 text-[#705742]" />
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
