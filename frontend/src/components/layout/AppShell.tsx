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
  Award,
  Rocket,
  Bot,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { ProfileDropdown } from "@/components/layout/ProfileDropdown";
import { ChatbotDrawer } from "@/components/common/ChatbotDrawer";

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
      label: "Patent Radar",
      badge: "CHECKER",
      href: "/dashboard/patents",
      icon: <FileText className="w-5 h-5" />,
    },
    {
      label: "Startup Builder",
      badge: "NEW",
      href: "/dashboard/startup",
      icon: <Rocket className="w-5 h-5" />,
    },
    {
      label: "Grant Proposals",
      href: "/dashboard/proposals",
      icon: <Award className="w-5 h-5" />,
    },
    {
      label: "Graphical Abstract",
      href: "/dashboard/graphical-abstract",
      icon: <Layers className="w-5 h-5" />,
      badge: "NEW",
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
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex flex-col md:flex-row antialiased">
      {/* Mobile Top Bar */}
      <div className="md:hidden flex items-center justify-between px-4 py-3 bg-[#FFFFFF] border-b border-[#EDE9FE]">
        <div className="flex items-center gap-2.5">
          <div className="p-1.5 rounded-lg bg-[#F5F3FF] text-[#4C1D95] border border-[#EDE9FE]">
            <Layers className="w-5 h-5" />
          </div>
          <span className="font-bold text-base tracking-tight text-[#1E1B4B]">
            DiscoveryOS
          </span>
        </div>
        <div className="flex items-center gap-2">
          <ProfileDropdown variant="header" />
          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="p-2 rounded-lg text-[#334155] hover:text-[#0F172A] bg-[#F1F5F9] border border-[#CBD5E1]"
            aria-label="Toggle navigation"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Sidebar Navigation */}
      <aside
        className={`fixed md:sticky top-0 left-0 z-40 h-screen w-64 bg-[#FFFFFF] border-r border-[#EDE9FE] flex flex-col justify-between shadow-xs transition-transform duration-300 print:hidden ${
          mobileOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"
        }`}
      >
        {/* Sidebar Header */}
        <div className="p-5 border-b border-[#EDE9FE] bg-[#FFFFFF]">
          <Link
            href="/dashboard"
            className="flex items-center gap-3 group"
            onClick={() => setMobileOpen(false)}
          >
            <div className="p-2.5 rounded-xl bg-[#F5F3FF] text-[#4C1D95] border border-[#EDE9FE] group-hover:bg-[#EDE9FE] transition-colors duration-200">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-extrabold text-base tracking-tight text-[#1E1B4B]">
                  DiscoveryOS
                </span>
                <span className="w-1.5 h-1.5 rounded-full bg-[#4C1D95]" />
              </div>
              <p className="text-[10px] text-[#64748B] font-mono tracking-wider uppercase font-semibold">
                Innovation Engine
              </p>
            </div>
          </Link>
        </div>

        {/* Sidebar Navigation Links */}
        <div className="flex-1 py-4 px-3 space-y-1 overflow-y-auto">
          <div className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-[#64748B]">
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
                    ? "bg-[#F5F3FF] text-[#4C1D95] border-l-[3.5px] border-l-[#4C1D95] border border-[#EDE9FE] shadow-xs font-bold"
                    : "text-[#475569] hover:text-[#1E1B4B] hover:bg-[#F8FAFC] border border-transparent"
                }`}
              >
                <div className="flex items-center gap-3">
                  <span
                    className={`${
                      isActive
                        ? "text-[#4C1D95]"
                        : "text-[#64748B] group-hover:text-[#4C1D95] transition-colors"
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
        <div className="p-3 border-t border-[#EDE9FE] bg-[#FAF8FF]">
          <div className="p-2.5 rounded-xl bg-[#FFFFFF] border border-[#EDE9FE] flex items-center justify-between shadow-xs">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-[#F5F3FF] text-[#4C1D95] border border-[#EDE9FE] flex items-center justify-center font-bold text-xs flex-shrink-0">
                {user?.first_name ? user.first_name[0] : <User className="w-4 h-4" />}
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold text-[#1E1B4B] truncate">
                  {user?.first_name ? `${user.first_name} ${user.last_name || ""}` : user?.username || "Researcher"}
                </p>
                <p className="text-[10px] text-[#64748B] truncate font-mono">
                  {user?.profile?.role || user?.email || "Lead Investigator"}
                </p>
              </div>
            </div>

            <button
              onClick={handleLogout}
              className="p-1.5 text-[#64748B] hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
              title="Log out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden print:overflow-visible print:h-auto print:block">
        {/* Top Header */}
        <header className="hidden md:flex items-center justify-between px-8 py-3.5 bg-[#FFFFFF]/90 border-b border-[#EDE9FE] backdrop-blur-md sticky top-0 z-30 print:hidden">
          {/* Breadcrumb / Title */}
          <div className="flex items-center gap-2 text-xs text-[#64748B]">
            <Link href="/dashboard" className="hover:text-[#1E1B4B] font-medium transition-colors">
              DiscoveryOS
            </Link>
            <ChevronRight className="w-3.5 h-3.5 text-[#94A3B8]" />
            <span className="font-bold text-[#1E1B4B]">
              {currentPage?.label || "Workspace"}
            </span>
          </div>

          {/* Search & Actions */}
          <div className="flex items-center gap-4">
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-2.5 text-[#94A3B8]" />
              <input
                type="text"
                placeholder="Search literature, patents, hypotheses..."
                className="w-72 bg-[#F8FAFC] border border-[#CBD5E1] rounded-lg pl-9 pr-3.5 py-1.5 text-xs text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#4C1D95] focus:ring-1 focus:ring-[#4C1D95]"
              />
            </div>

            <button
              onClick={() => {
                window.dispatchEvent(new KeyboardEvent("keydown", { key: "c", altKey: true }));
              }}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#FAF5FF] hover:bg-[#EDE9FE] text-[#4C1D95] border border-[#DDD6FE] text-xs font-bold transition-all shadow-2xs cursor-pointer hover:scale-105"
              title="Toggle Raja AI Research Co-Pilot (Alt+C)"
            >
              <Bot className="w-3.5 h-3.5" />
              <span>Ask Raja</span>
              <kbd className="hidden lg:inline text-[9px] font-mono px-1 py-0.2 rounded bg-[#EDE9FE] text-[#4C1D95]">
                Alt+C
              </kbd>
            </button>

            <Badge variant="primary" size="sm" dot>
              AI Engine Online
            </Badge>

            <div className="flex items-center gap-2 border-l border-[#EDE9FE] pl-4">
              <button className="p-1.5 rounded-lg text-[#64748B] hover:text-[#1E1B4B] hover:bg-[#F1F5F9] transition-colors relative cursor-pointer">
                <Bell className="w-4 h-4" />
                <span className="w-1.5 h-1.5 rounded-full bg-[#4C1D95] absolute top-1 right-1" />
              </button>
              <ProfileDropdown variant="header" />
            </div>
          </div>
        </header>

        {/* Page View Body */}
        <main className="flex-1 p-6 sm:p-8 md:p-10 overflow-y-auto max-w-7xl w-full mx-auto print:p-0 print:m-0 print:overflow-visible print:max-w-none print:w-full print:block">
          {children}
        </main>
      </div>

      {/* Autonomous Scientific Co-Pilot Drawer */}
      <ChatbotDrawer />
    </div>
  );
}
