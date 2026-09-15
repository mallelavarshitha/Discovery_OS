"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import {
  LayoutDashboard,
  Lightbulb,
  BookOpen,
  GitPullRequestDraft,
  FlaskConical,
  TestTube2,
  FileText,
  Settings,
  LogOut,
  Layers,
  Search,
  Bell,
  Menu,
  X,
  ChevronRight,
  ShieldCheck,
  User,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";

interface NavItem {
  label: string;
  href: string;
  icon: React.ReactNode;
  badge?: string;
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems: NavItem[] = [
    {
      label: "Dashboard",
      href: "/dashboard",
      icon: <LayoutDashboard className="w-5 h-5" />,
    },
    {
      label: "New Idea",
      href: "/dashboard/ideas",
      icon: <Lightbulb className="w-5 h-5" />,
      badge: "AI",
    },
    {
      label: "Knowledge Base",
      href: "/dashboard/knowledge",
      icon: <BookOpen className="w-5 h-5" />,
    },
    {
      label: "Research Gaps",
      href: "/dashboard/gaps",
      icon: <GitPullRequestDraft className="w-5 h-5" />,
    },
    {
      label: "Hypotheses",
      href: "/dashboard/hypotheses",
      icon: <FlaskConical className="w-5 h-5" />,
    },
    {
      label: "Experiments",
      href: "/dashboard/experiments",
      icon: <TestTube2 className="w-5 h-5" />,
    },
    {
      label: "Patents",
      href: "/dashboard/patents",
      icon: <FileText className="w-5 h-5" />,
    },
    {
      label: "Settings",
      href: "/dashboard/settings",
      icon: <Settings className="w-5 h-5" />,
    },
  ];

  const handleLogout = async () => {
    await logout();
    router.push("/login");
  };

  const currentPage = navItems.find(
    (item) => item.href === pathname || (item.href !== "/dashboard" && pathname.startsWith(item.href))
  );

  return (
    <div className="min-h-screen bg-navy-950 text-slate-100 flex flex-col md:flex-row antialiased">
      {/* Mobile Top Bar */}
      <div className="md:hidden flex items-center justify-between px-4 py-3 bg-navy-900 border-b border-slate-800">
        <div className="flex items-center gap-2.5">
          <div className="p-1.5 rounded-lg bg-electric-600/20 text-electric-400 border border-electric-500/30">
            <Layers className="w-5 h-5" />
          </div>
          <span className="font-bold text-base tracking-tight bg-gradient-to-r from-white to-slate-300 bg-clip-text text-transparent">
            DiscoveryOS
          </span>
        </div>
        <button
          onClick={() => setMobileOpen(!mobileOpen)}
          className="p-2 rounded-lg text-slate-400 hover:text-white bg-navy-800 border border-slate-700"
          aria-label="Toggle navigation"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Sidebar Navigation */}
      <aside
        className={`fixed md:sticky top-0 left-0 z-40 h-screen w-64 bg-navy-900/95 border-r border-slate-800 flex flex-col justify-between backdrop-blur-xl transition-transform duration-300 ${
          mobileOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"
        }`}
      >
        {/* Sidebar Header */}
        <div className="p-5 border-b border-slate-800/80">
          <Link
            href="/dashboard"
            className="flex items-center gap-3 group"
            onClick={() => setMobileOpen(false)}
          >
            <div className="p-2.5 rounded-xl bg-electric-600/20 text-electric-400 border border-electric-500/30 group-hover:shadow-glow-sm transition-all duration-200">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-extrabold text-base tracking-tight text-white">
                  DiscoveryOS
                </span>
                <span className="w-1.5 h-1.5 rounded-full bg-electric-400 shadow-glow-sm animate-pulse" />
              </div>
              <p className="text-[10px] text-slate-400 font-mono tracking-wider uppercase">
                Innovation Engine
              </p>
            </div>
          </Link>
        </div>

        {/* Sidebar Navigation Links */}
        <div className="flex-1 py-4 px-3 space-y-1 overflow-y-auto">
          <div className="px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
            Workspaces & Modules
          </div>

          {navItems.map((item) => {
            const isActive =
              item.href === pathname ||
              (item.href !== "/dashboard" && pathname.startsWith(item.href));

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 group ${
                  isActive
                    ? "bg-electric-600/20 text-white border-l-[3px] border-l-electric-500 border border-slate-800 shadow-glow-sm font-semibold"
                    : "text-slate-400 hover:text-slate-100 hover:bg-navy-800/70 border border-transparent"
                }`}
              >
                <div className="flex items-center gap-3">
                  <span
                    className={`${
                      isActive
                        ? "text-electric-400"
                        : "text-slate-400 group-hover:text-electric-400 transition-colors"
                    }`}
                  >
                    {item.icon}
                  </span>
                  <span>{item.label}</span>
                </div>
                {item.badge && (
                  <Badge variant="primary" size="sm">
                    {item.badge}
                  </Badge>
                )}
              </Link>
            );
          })}
        </div>

        {/* Sidebar User Footer */}
        <div className="p-3 border-t border-slate-800/80 bg-navy-950/60">
          <div className="p-2.5 rounded-xl bg-navy-850/80 border border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-electric-600/20 text-electric-400 border border-electric-500/30 flex items-center justify-center font-bold text-xs flex-shrink-0">
                {user?.first_name ? user.first_name[0] : <User className="w-4 h-4" />}
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-slate-200 truncate">
                  {user?.first_name ? `${user.first_name} ${user.last_name || ""}` : user?.username || "Researcher"}
                </p>
                <p className="text-[10px] text-slate-400 truncate font-mono">
                  {user?.profile?.role || user?.email || "Lead Investigator"}
                </p>
              </div>
            </div>

            <button
              onClick={handleLogout}
              className="p-1.5 text-slate-400 hover:text-rose-400 hover:bg-navy-800 rounded-lg transition-colors"
              title="Log out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top Header */}
        <header className="hidden md:flex items-center justify-between px-8 py-4 bg-navy-900/60 border-b border-slate-800/80 backdrop-blur-md sticky top-0 z-30">
          {/* Breadcrumb / Title */}
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <Link href="/dashboard" className="hover:text-slate-200 transition-colors">
              DiscoveryOS
            </Link>
            <ChevronRight className="w-3.5 h-3.5 text-slate-600" />
            <span className="font-semibold text-slate-200">
              {currentPage?.label || "Workspace"}
            </span>
          </div>

          {/* Search & Actions */}
          <div className="flex items-center gap-4">
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
              <input
                type="text"
                placeholder="Search literature, patents, hypotheses..."
                className="w-72 bg-navy-950 border border-slate-700/60 rounded-lg pl-9 pr-3.5 py-1.5 text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-electric-500 focus:ring-1 focus:ring-electric-500"
              />
            </div>

            <Badge variant="primary" size="sm" dot>
              AI Engine Online
            </Badge>

            <div className="flex items-center gap-2 border-l border-slate-800 pl-4">
              <button className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-navy-800 transition-colors relative">
                <Bell className="w-4 h-4" />
                <span className="w-1.5 h-1.5 rounded-full bg-electric-400 absolute top-1 right-1" />
              </button>
            </div>
          </div>
        </header>

        {/* Page View Body */}
        <main className="flex-1 p-6 sm:p-8 md:p-10 overflow-y-auto max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
