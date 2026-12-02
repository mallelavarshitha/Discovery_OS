"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ShieldCheck,
  ShieldAlert,
  Users,
  Activity,
  Database,
  Lock,
  Unlock,
  RefreshCw,
  Search,
  Filter,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Server,
  Layers,
  Lightbulb,
  TestTube2,
  FileText,
  FlaskConical,
  BookOpen,
  ArrowUpRight,
  UserCheck,
  UserX,
  Sparkles,
  Clock,
  Cpu,
  Zap,
  TrendingUp,
  AlertOctagon,
  Eye,
  GitPullRequestDraft,
  Trash2,
  Archive,
  RotateCcw,
  Play,
  Globe,
  Radio,
  ExternalLink,
  Check,
  X,
  ChevronDown,
} from "lucide-react";
import { Card, CardHeader, CardContent } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { useAuth, User } from "@/contexts/AuthContext";
import { fetchApi, API_BASE_URL } from "@/lib/api";

interface AdminStats {
  telemetry: {
    system_status: string;
    version: string;
    api_health: string;
    database_health: string;
    auth_engine: string;
    rate_limiter: string;
    last_sync: string;
  };
  user_stats: {
    total_users: number;
    active_users: number;
    staff_users: number;
    locked_accounts: number;
    failed_attempts_24h: number;
    lockout_events_24h: number;
  };
  research_stats: {
    total_projects: number;
    completed_projects: number;
    active_projects: number;
    archived_projects: number;
    projects_by_stage: Record<string, number>;
    projects_created_30d: Array<{ date: string; count: number }>;
    stage_velocity_hours: Record<string, number>;
    total_papers: number;
    total_gaps: number;
    total_hypotheses: number;
    total_experiments: number;
    total_patents: number;
    flagged_gaps_count: number;
    flagged_gaps_unreviewed: number;
    flagged_hypotheses_count: number;
    flagged_hypotheses_unreviewed: number;
  };
  task_health: {
    total_tasks: number;
    success_count: number;
    failure_count: number;
    pending_count: number;
    success_rate: number;
  };
}

interface TaskLogItem {
  id: string;
  task_name: string;
  task_id: string;
  project_id: string | null;
  project_title: string;
  status: "PENDING" | "RUNNING" | "SUCCESS" | "FAILURE" | "RETRY";
  duration_seconds: number;
  error_message: string;
  metadata: Record<string, any>;
  started_at: string;
  finished_at: string | null;
}

interface ApiHealthService {
  service_name: string;
  status: "OK" | "RATE_LIMITED" | "ERROR";
  status_code: number;
  latency_ms: number;
  endpoint: string;
  error_message: string;
  last_checked: string;
}

interface FlaggedGap {
  id: string;
  project_id: string;
  project_title: string;
  gap_title: string;
  description: string;
  gap_type: string;
  confidence: string;
  impact_score: number;
  suggested_direction: string;
  reviewed: boolean;
  created_at: string;
}

interface FlaggedHypothesis {
  id: string;
  project_id: string;
  project_title: string;
  gap_id: string | null;
  gap_title: string;
  hypothesis_text: string;
  rationale: string;
  testability: string;
  confidence_score: number;
  falsification_criteria: string;
  is_selected: boolean;
  reviewed: boolean;
  created_at: string;
}

interface FlaggedOutputData {
  flagged_gaps: FlaggedGap[];
  flagged_hypotheses: FlaggedHypothesis[];
  total_flagged_count: number;
}

interface AuditLog {
  id: number;
  user: number | null;
  username_attempted: string;
  ip_address: string;
  user_agent: string;
  status: "SUCCESS" | "FAILED" | "LOCKED" | "BLOCKED";
  failure_reason: string;
  timestamp: string;
}

interface GlobalProject {
  id: string;
  title: string;
  description: string;
  workflow_stage: string;
  workflow_stage_display: string;
  archived: boolean;
  owner_username: string;
  owner_email: string;
  papers_count: number;
  gaps_count: number;
  hypotheses_count: number;
  experiments_count: number;
  patents_count: number;
  created_at: string;
  updated_at: string;
}

export default function AdminDashboardPage() {
  const router = useRouter();
  const { user, isLoading: authLoading } = useAuth();

  const [activeTab, setActiveTab] = useState<
    "overview" | "projects" | "tasks" | "flagged" | "users" | "audit"
  >("overview");

  const [stats, setStats] = useState<AdminStats | null>(null);
  const [tasksData, setTasksData] = useState<{ summary: any; tasks: TaskLogItem[] }>({
    summary: {},
    tasks: [],
  });
  const [apiHealthServices, setApiHealthServices] = useState<ApiHealthService[]>([]);
  const [flaggedData, setFlaggedData] = useState<FlaggedOutputData>({
    flagged_gaps: [],
    flagged_hypotheses: [],
    total_flagged_count: 0,
  });
  const [usersList, setUsersList] = useState<User[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [projectsList, setProjectsList] = useState<GlobalProject[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  // Filters & State
  const [userSearch, setUserSearch] = useState("");
  const [userFilter, setUserFilter] = useState("all");
  const [taskFilter, setTaskFilter] = useState("all");
  const [taskSearch, setTaskSearch] = useState("");
  const [auditFilter, setAuditFilter] = useState("all");
  const [auditSearch, setAuditSearch] = useState("");
  const [expandedTaskId, setExpandedTaskId] = useState<string | null>(null);

  // Project Management Filters
  const [projectSearch, setProjectSearch] = useState("");
  const [projectStageFilter, setProjectStageFilter] = useState("all");
  const [projectArchiveFilter, setProjectArchiveFilter] = useState("all");
  const [retriggeringProjectId, setRetriggeringProjectId] = useState<string | null>(null);
  const [deletingProject, setDeletingProject] = useState<GlobalProject | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Flagged QC Queue Filter
  const [flaggedReviewFilter, setFlaggedReviewFilter] = useState<"all" | "unreviewed" | "reviewed">("all");
  const [reviewingItemId, setReviewingItemId] = useState<string | null>(null);

  const isStaff = user?.is_staff || user?.is_superuser;
  const isSuperuser = user?.is_superuser;

  const loadAdminData = useCallback(async () => {
    if (!isStaff) return;
    setLoading(true);
    setActionMessage(null);
    setActionError(null);
    try {
      const [statsRes, tasksRes, apiHealthRes, flaggedRes, usersRes, logsRes, projRes] = await Promise.all([
        fetchApi<AdminStats>("/api/accounts/admin/stats/").catch(() => null),
        fetchApi<any>("/api/accounts/admin/task-health/").catch(() => ({ summary: {}, tasks: [] })),
        fetchApi<{ services: ApiHealthService[] }>("/api/accounts/admin/api-health/").catch(() => ({ services: [] })),
        fetchApi<FlaggedOutputData>("/api/accounts/admin/flagged-output/").catch(() => ({
          flagged_gaps: [],
          flagged_hypotheses: [],
          total_flagged_count: 0,
        })),
        fetchApi<any>("/api/accounts/admin/users/").catch(() => []),
        fetchApi<any>("/api/accounts/admin/audit-logs/").catch(() => []),
        fetchApi<any>("/api/accounts/admin/projects/").catch(() => []),
      ]);

      setStats(statsRes);
      setTasksData(tasksRes);
      setApiHealthServices(apiHealthRes.services || []);
      setFlaggedData(flaggedRes);
      setUsersList(Array.isArray(usersRes) ? usersRes : usersRes?.results || []);
      setAuditLogs(Array.isArray(logsRes) ? logsRes : logsRes?.results || []);
      setProjectsList(Array.isArray(projRes) ? projRes : projRes?.results || []);
    } catch (err: any) {
      console.error("Failed to load admin telemetry:", err);
    } finally {
      setLoading(false);
    }
  }, [isStaff]);

  useEffect(() => {
    if (!authLoading && isStaff) {
      loadAdminData();
    }
  }, [authLoading, isStaff, loadAdminData]);

  // Handle user management actions
  const handleUserAction = async (userId: string | number, action: string) => {
    setActionMessage(null);
    setActionError(null);
    try {
      const res = await fetchApi<{ message: string }>(`/api/accounts/admin/users/${userId}/`, {
        method: "PATCH",
        body: JSON.stringify({ action }),
      });
      setActionMessage(res.message);
      const [updatedUsers, updatedStats] = await Promise.all([
        fetchApi<User[]>("/api/accounts/admin/users/"),
        fetchApi<AdminStats>("/api/accounts/admin/stats/"),
      ]);
      setUsersList(updatedUsers);
      setStats(updatedStats);
      setTimeout(() => setActionMessage(null), 4000);
    } catch (err: any) {
      setActionError(err.detail || err.error || "User action failed.");
      setTimeout(() => setActionError(null), 5000);
    }
  };

  // Handle Project Actions (Archive toggle, Retrigger Task, Delete)
  const handleProjectAction = async (projectId: string, action: "archive" | "retrigger") => {
    setActionMessage(null);
    setActionError(null);
    if (action === "retrigger") setRetriggeringProjectId(projectId);

    try {
      const res = await fetchApi<{ message: string }>(`/api/accounts/admin/projects/`, {
        method: "POST",
        body: JSON.stringify({ project_id: projectId, action }),
      });
      setActionMessage(res.message);

      // Refresh project list and stats
      const [updatedProjs, updatedStats, updatedTasks] = await Promise.all([
        fetchApi<GlobalProject[]>("/api/accounts/admin/projects/"),
        fetchApi<AdminStats>("/api/accounts/admin/stats/"),
        fetchApi<any>("/api/accounts/admin/task-health/"),
      ]);
      setProjectsList(updatedProjs);
      setStats(updatedStats);
      setTasksData(updatedTasks);
      setTimeout(() => setActionMessage(null), 4000);
    } catch (err: any) {
      setActionError(err.detail || err.error || `Project ${action} failed.`);
      setTimeout(() => setActionError(null), 5000);
    } finally {
      if (action === "retrigger") setRetriggeringProjectId(null);
    }
  };

  const handleHardDeleteProject = async () => {
    if (!deletingProject) return;
    setIsDeleting(true);
    setActionMessage(null);
    setActionError(null);

    try {
      const res = await fetchApi<{ message: string }>(`/api/accounts/admin/projects/`, {
        method: "DELETE",
        body: JSON.stringify({ project_id: deletingProject.id }),
      });
      setActionMessage(res.message);
      setDeletingProject(null);

      // Refresh projects and stats
      const [updatedProjs, updatedStats] = await Promise.all([
        fetchApi<GlobalProject[]>("/api/accounts/admin/projects/"),
        fetchApi<AdminStats>("/api/accounts/admin/stats/"),
      ]);
      setProjectsList(updatedProjs);
      setStats(updatedStats);
      setTimeout(() => setActionMessage(null), 4000);
    } catch (err: any) {
      setActionError(err.detail || err.error || "Project deletion failed.");
      setTimeout(() => setActionError(null), 5000);
    } finally {
      setIsDeleting(false);
    }
  };

  // Handle Flagged Output Review Toggle
  const handleToggleReviewed = async (itemType: "gap" | "hypothesis", itemId: string, currentReviewed: boolean) => {
    setReviewingItemId(itemId);
    setActionMessage(null);
    setActionError(null);

    try {
      const res = await fetchApi<{ message: string; reviewed: boolean }>(`/api/accounts/admin/flagged-output/`, {
        method: "POST",
        body: JSON.stringify({ item_type: itemType, item_id: itemId, reviewed: !currentReviewed }),
      });
      setActionMessage(res.message);

      // Update local state smoothly
      setFlaggedData((prev) => {
        if (itemType === "gap") {
          return {
            ...prev,
            flagged_gaps: prev.flagged_gaps.map((g) => (g.id === itemId ? { ...g, reviewed: res.reviewed } : g)),
          };
        } else {
          return {
            ...prev,
            flagged_hypotheses: prev.flagged_hypotheses.map((h) =>
              h.id === itemId ? { ...h, reviewed: res.reviewed } : h
            ),
          };
        }
      });

      // Update stats counts
      const updatedStats = await fetchApi<AdminStats>("/api/accounts/admin/stats/").catch(() => null);
      if (updatedStats) setStats(updatedStats);

      setTimeout(() => setActionMessage(null), 3000);
    } catch (err: any) {
      setActionError(err.detail || err.error || "Failed to update review status.");
      setTimeout(() => setActionError(null), 4000);
    } finally {
      setReviewingItemId(null);
    }
  };

  // Handle maintenance actions
  const handleMaintenance = async (action: "clear_cache" | "verify_integrity") => {
    setActionMessage(null);
    setActionError(null);
    try {
      const res = await fetchApi<{ message: string }>(`/api/accounts/admin/maintenance/`, {
        method: "POST",
        body: JSON.stringify({ action }),
      });
      setActionMessage(res.message);
      setTimeout(() => setActionMessage(null), 4000);
    } catch (err: any) {
      setActionError("Maintenance command failed.");
      setTimeout(() => setActionError(null), 4000);
    }
  };

  if (authLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <RefreshCw className="w-8 h-8 text-[#4C1D95] animate-spin" />
      </div>
    );
  }

  // Access Denied Screen for non-staff
  if (!isStaff) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-4 text-center">
        <div className="p-4 rounded-2xl bg-[#FEF2F2] border border-[#FECACA] text-[#DC2626] shadow-sm">
          <ShieldAlert className="w-12 h-12 mx-auto" />
        </div>
        <h2 className="text-xl font-bold text-[#0F172A] tracking-tight">
          Staff Administrator Privileges Required
        </h2>
        <p className="text-sm text-[#64748B] max-w-md">
          Access to the DiscoveryOS Admin Governance and Telemetry Portal is strictly restricted to platform administrators and staff investigators.
        </p>
        <div className="pt-2">
          <Button variant="outline" size="md" onClick={() => router.push("/dashboard")}>
            Return to Dashboard
          </Button>
        </div>
      </div>
    );
  }

  // Filter users
  const safeUsers = Array.isArray(usersList) ? usersList : [];
  const filteredUsers = safeUsers.filter((u) => {
    const matchesSearch =
      !userSearch ||
      u.username?.toLowerCase().includes(userSearch.toLowerCase()) ||
      u.email?.toLowerCase().includes(userSearch.toLowerCase()) ||
      (u.first_name && u.first_name.toLowerCase().includes(userSearch.toLowerCase())) ||
      (u.profile?.organization && u.profile.organization.toLowerCase().includes(userSearch.toLowerCase()));

    if (!matchesSearch) return false;
    if (userFilter === "locked") return u.profile?.is_locked;
    if (userFilter === "staff") return u.is_staff;
    if (userFilter === "inactive") return u.is_active === false;
    return true;
  });

  // Filter task logs
  const safeTasks = Array.isArray(tasksData.tasks) ? tasksData.tasks : [];
  const filteredTasks = safeTasks.filter((t) => {
    const matchesFilter = taskFilter === "all" || t.status.toLowerCase() === taskFilter.toLowerCase();
    const matchesSearch =
      !taskSearch ||
      t.task_name.toLowerCase().includes(taskSearch.toLowerCase()) ||
      t.project_title?.toLowerCase().includes(taskSearch.toLowerCase()) ||
      t.error_message?.toLowerCase().includes(taskSearch.toLowerCase());
    return matchesFilter && matchesSearch;
  });

  // Filter audit logs
  const safeLogs = Array.isArray(auditLogs) ? auditLogs : [];
  const filteredLogs = safeLogs.filter((log) => {
    const matchesFilter = auditFilter === "all" || log.status?.toLowerCase() === auditFilter.toLowerCase();
    const matchesSearch =
      !auditSearch ||
      log.username_attempted?.toLowerCase().includes(auditSearch.toLowerCase()) ||
      (log.ip_address && log.ip_address.includes(auditSearch)) ||
      (log.failure_reason && log.failure_reason.toLowerCase().includes(auditSearch.toLowerCase()));
    return matchesFilter && matchesSearch;
  });

  // Filter projects
  const safeProjects = Array.isArray(projectsList) ? projectsList : [];
  const filteredProjects = safeProjects.filter((p) => {
    const matchesSearch =
      !projectSearch ||
      p.title?.toLowerCase().includes(projectSearch.toLowerCase()) ||
      p.description?.toLowerCase().includes(projectSearch.toLowerCase()) ||
      p.owner_username?.toLowerCase().includes(projectSearch.toLowerCase()) ||
      p.owner_email?.toLowerCase().includes(projectSearch.toLowerCase());

    const matchesStage = projectStageFilter === "all" || p.workflow_stage === projectStageFilter;
    const matchesArchive =
      projectArchiveFilter === "all" ||
      (projectArchiveFilter === "active" && !p.archived) ||
      (projectArchiveFilter === "archived" && p.archived);

    return matchesSearch && matchesStage && matchesArchive;
  });

  // Filter Flagged AI Output
  const filteredGaps = flaggedData.flagged_gaps.filter((g) => {
    if (flaggedReviewFilter === "unreviewed") return !g.reviewed;
    if (flaggedReviewFilter === "reviewed") return g.reviewed;
    return true;
  });

  const filteredHypotheses = flaggedData.flagged_hypotheses.filter((h) => {
    if (flaggedReviewFilter === "unreviewed") return !h.reviewed;
    if (flaggedReviewFilter === "reviewed") return h.reviewed;
    return true;
  });

  const totalUnreviewedCount =
    (stats?.research_stats.flagged_gaps_unreviewed ?? 0) +
    (stats?.research_stats.flagged_hypotheses_unreviewed ?? 0);

  // Helper for 30-day max count
  const max30dCount = Math.max(
    1,
    ...(stats?.research_stats.projects_created_30d?.map((d) => d.count) || [1])
  );

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Top Banner Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#EDE9FE] pb-6">
        <div>
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-[#EDE9FE] text-[#4C1D95] border border-[#DDD6FE] shadow-xs">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2.5">
                <h1 className="text-2xl font-black tracking-tight text-[#0F172A]">
                  Admin Governance & Operations Dashboard
                </h1>
                <Badge variant="primary" size="sm" dot>
                  {isSuperuser ? "Superuser" : "Staff Admin"}
                </Badge>
              </div>
              <p className="text-xs text-[#64748B] font-mono mt-0.5">
                Multi-User Telemetry • Celery Health • External API Status • Flagged AI Spot-Check • RBAC
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="sm"
            onClick={loadAdminData}
            isLoading={loading}
            leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
          >
            Refresh Telemetry
          </Button>
          <a
            href={`${API_BASE_URL}/admin/`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F1F5F9] hover:bg-[#E2E8F0] text-[#334155] hover:text-[#0F172A] text-xs font-semibold border border-[#CBD5E1] transition-colors shadow-sm"
          >
            <Server className="w-3.5 h-3.5 text-amber-600" />
            <span>Django Admin</span>
            <ExternalLink className="w-3 h-3 text-[#64748B]" />
          </a>
        </div>
      </div>

      {/* Action Notification Message */}
      {actionMessage && (
        <div className="p-3.5 rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] text-xs text-[#065F46] flex items-center justify-between animate-fade-in shadow-sm">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#059669] shrink-0" />
            <span className="font-medium">{actionMessage}</span>
          </div>
          <button onClick={() => setActionMessage(null)} className="text-[#059669] hover:text-[#065F46] text-xs">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Action Error Message */}
      {actionError && (
        <div className="p-3.5 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#991B1B] flex items-center justify-between animate-fade-in shadow-sm">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-[#DC2626] shrink-0" />
            <span className="font-medium">{actionError}</span>
          </div>
          <button onClick={() => setActionError(null)} className="text-[#DC2626] hover:text-[#991B1B] text-xs">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Primary KPI Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card accentBorder="blue" className="bg-[#FFFFFF] border border-[#EDE9FE] shadow-xs">
          <CardContent className="p-5 flex items-center justify-between">
            <div className="space-y-1">
              <p className="text-xs text-[#64748B] font-medium uppercase tracking-wider">Total Users</p>
              <h3 className="text-2xl font-black text-[#0F172A]">{stats?.user_stats.total_users || 0}</h3>
              <p className="text-[11px] text-[#059669] flex items-center gap-1 font-semibold">
                <CheckCircle2 className="w-3 h-3" />
                {stats?.user_stats.active_users || 0} active ({stats?.user_stats.staff_users || 0} staff)
              </p>
            </div>
            <div className="p-3 rounded-xl bg-[#EDE9FE] text-[#4C1D95] border border-[#DDD6FE] shadow-xs">
              <Users className="w-6 h-6" />
            </div>
          </CardContent>
        </Card>

        <Card accentBorder="purple" className="bg-[#FFFFFF] border border-[#EDE9FE] shadow-xs">
          <CardContent className="p-5 flex items-center justify-between">
            <div className="space-y-1">
              <p className="text-xs text-[#64748B] font-medium uppercase tracking-wider">Research Projects</p>
              <h3 className="text-2xl font-black text-[#0F172A]">{stats?.research_stats.total_projects || 0}</h3>
              <p className="text-[11px] text-[#64748B]">
                {stats?.research_stats.completed_projects || 0} completed • {stats?.research_stats.archived_projects || 0} archived
              </p>
            </div>
            <div className="p-3 rounded-xl bg-[#F5F3FF] text-[#4C1D95] border border-[#DDD6FE]">
              <Layers className="w-6 h-6" />
            </div>
          </CardContent>
        </Card>

        <Card accentBorder="emerald" className="bg-[#FFFFFF] border border-[#EDE9FE] shadow-xs">
          <CardContent className="p-5 flex items-center justify-between">
            <div className="space-y-1">
              <p className="text-xs text-[#64748B] font-medium uppercase tracking-wider">Celery Task Health</p>
              <h3 className="text-2xl font-black text-[#0F172A]">
                {stats?.task_health.success_rate ?? 100}%
              </h3>
              <p className="text-[11px] text-[#64748B]">
                {stats?.task_health.success_count || 0} ok • {stats?.task_health.failure_count || 0} fails • {stats?.task_health.pending_count || 0} active
              </p>
            </div>
            <div className="p-3 rounded-xl bg-[#ECFDF5] text-[#059669] border border-[#A7F3D0]">
              <Cpu className="w-6 h-6" />
            </div>
          </CardContent>
        </Card>

        <Card accentBorder="amber" className="bg-[#FFFFFF] border border-[#EDE9FE] shadow-xs">
          <CardContent className="p-5 flex items-center justify-between">
            <div className="space-y-1">
              <p className="text-xs text-[#64748B] font-medium uppercase tracking-wider">Spot-Check Queue</p>
              <h3 className="text-2xl font-black text-[#0F172A]">
                {flaggedData.total_flagged_count}
              </h3>
              <p className="text-[11px] text-amber-600 flex items-center gap-1 font-semibold">
                <AlertOctagon className="w-3 h-3" />
                {totalUnreviewedCount} unreviewed items
              </p>
            </div>
            <div className="p-3 rounded-xl bg-[#FFFBEB] text-[#D97706] border border-[#FDE68A]">
              <Eye className="w-6 h-6" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Navigation Tabs Header */}
      <div className="border-b border-[#EDE9FE] flex items-center gap-2 overflow-x-auto pb-px">
        {[
          { id: "overview", label: "Analytics & Telemetry", icon: Activity },
          { id: "projects", label: `Project Management (${projectsList.length})`, icon: Layers },
          { id: "tasks", label: `Task & API Health (${tasksData.summary.total_tasks || 0})`, icon: Cpu },
          { id: "flagged", label: `Flagged Output Queue (${totalUnreviewedCount} unreviewed)`, icon: AlertOctagon },
          { id: "users", label: `User Governance (${usersList.length})`, icon: Users },
          { id: "audit", label: `Security Audit Logs (${auditLogs.length})`, icon: ShieldAlert },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`flex items-center gap-2 py-3 px-4 border-b-2 text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                isActive
                  ? "border-[#4C1D95] text-[#4C1D95] bg-[#F5F3FF]"
                  : "border-transparent text-[#64748B] hover:text-[#1E293B] hover:bg-[#F8FAFC] border border-[#E2E8F0]"
              }`}
            >
              <Icon className={`w-4 h-4 ${isActive ? "text-[#4C1D95]" : "text-[#64748B]"}`} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: Analytics, Velocity & 30-Day Trend */}
      {activeTab === "overview" && (
        <div className="space-y-6 animate-fade-in">
          {/* 30-Day Project Creation Trendline Chart */}
          <Card accentBorder="blue" className="bg-[#FFFFFF] border border-[#EDE9FE] shadow-xs">
            <CardHeader
              title="30-Day Project Creation Velocity"
              subtitle="Daily volume of new research dossiers initialized across researchers"
            />
            <CardContent className="pt-2">
              <div className="h-44 w-full flex items-end gap-1.5 sm:gap-2 pt-6 pb-2 px-1 border-b border-[#EDE9FE]">
                {(stats?.research_stats.projects_created_30d || []).map((day, idx) => {
                  const heightPct = Math.max(8, Math.round((day.count / max30dCount) * 100));
                  const isToday = idx === (stats?.research_stats.projects_created_30d.length || 0) - 1;

                  return (
                    <div
                      key={day.date}
                      className="flex-1 flex flex-col items-center gap-1 group relative h-full justify-end"
                    >
                      {/* Tooltip */}
                      <div className="absolute -top-10 opacity-0 group-hover:opacity-100 transition-opacity bg-[#F8FAFC] text-[#1E293B] border border-[#CBD5E1] text-[10px] font-mono px-2 py-1 rounded shadow-xl pointer-events-none whitespace-nowrap z-20">
                        {day.date}: <span className="font-bold text-[#4C1D95]">{day.count} projects</span>
                      </div>

                      {/* Bar */}
                      <div
                        style={{ height: `${heightPct}%` }}
                        className={`w-full rounded-t transition-all duration-300 ${
                          day.count > 0
                            ? isToday
                              ? "bg-gradient-to-t from-[#4C1D95] to-[#6D28D9] shadow-xs"
                              : "bg-[#C4B5FD] hover:bg-[#4C1D95]"
                            : "bg-[#E2E8F0] hover:bg-[#CBD5E1]"
                        }`}
                      />
                    </div>
                  );
                })}
              </div>

              <div className="flex justify-between text-[11px] text-slate-500 font-mono pt-2 px-1">
                <span>
                  {stats?.research_stats.projects_created_30d?.[0]?.date || "30 days ago"}
                </span>
                <span>
                  Total 30-Day Dossiers:{" "}
                  <strong className="text-[#334155]">
                    {stats?.research_stats.projects_created_30d?.reduce((acc, d) => acc + d.count, 0) || 0}
                  </strong>
                </span>
                <span>Today ({stats?.research_stats.projects_created_30d?.slice(-1)[0]?.date || "now"})</span>
              </div>
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Pipeline Stage Distribution Bar Chart */}
            <Card accentBorder="blue" className="bg-[#FFFFFF] border border-[#EDE9FE] shadow-xs">
              <CardHeader
                title="Project Stage Distribution"
                subtitle="Active research initiatives categorized by workflow lifecycle"
              />
              <CardContent className="space-y-3.5 pt-2">
                {Object.entries({
                  IDEA_GENERATION: "1. Idea Generation",
                  KNOWLEDGE_COLLECTION: "2. Knowledge Collection",
                  GAP_ANALYSIS: "3. Gap Analysis",
                  HYPOTHESIS_GENERATION: "4. Hypothesis Generation",
                  EXPERIMENT_DESIGN: "5. Experiment Design",
                  PATENT_CHECK: "6. Patent Check",
                  COMPLETED: "7. Completed Dossiers",
                }).map(([key, label]) => {
                  const count = stats?.research_stats.projects_by_stage?.[key] || 0;
                  const total = stats?.research_stats.total_projects || 1;
                  const pct = Math.round((count / (total || 1)) * 100);

                  return (
                    <div key={key} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="text-[#334155] font-medium">{label}</span>
                        <span className="font-mono text-[#64748B] font-semibold">
                          {count} project{count !== 1 ? "s" : ""} ({pct}%)
                        </span>
                      </div>
                      <div className="h-2 w-full bg-[#F8FAFC] rounded-full overflow-hidden border border-[#EDE9FE]">
                        <div
                          className="h-full bg-gradient-to-r from-[#06B6D4] via-[#4C1D95] to-[#4C1D95] rounded-full transition-all duration-500"
                          style={{ width: `${Math.max(pct, count > 0 ? 4 : 0)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </CardContent>
            </Card>

            {/* Stage Velocity Benchmarks */}
            <Card accentBorder="purple" className="bg-[#FFFFFF] border border-[#EDE9FE] shadow-xs">
              <CardHeader
                title="Stage Velocity & Latency Metrics"
                subtitle="Average elapsed hours recorded across pipeline transitions (ProjectStageHistory)"
              />
              <CardContent className="space-y-2.5 pt-2">
                {[
                  {
                    stage: "Stage 1: Idea Generation",
                    key: "IDEA_GENERATION",
                    icon: Lightbulb,
                    color: "text-amber-600",
                  },
                  {
                    stage: "Stage 2: Knowledge Ingestion",
                    key: "KNOWLEDGE_COLLECTION",
                    icon: BookOpen,
                    color: "text-cyan-600",
                  },
                  {
                    stage: "Stage 3: Research Gap Analysis",
                    key: "GAP_ANALYSIS",
                    icon: GitPullRequestDraft,
                    color: "text-indigo-600",
                  },
                  {
                    stage: "Stage 4: Hypothesis Generation",
                    key: "HYPOTHESIS_GENERATION",
                    icon: FlaskConical,
                    color: "text-purple-900",
                  },
                  {
                    stage: "Stage 5: Experiment Design",
                    key: "EXPERIMENT_DESIGN",
                    icon: TestTube2,
                    color: "text-emerald-600",
                  },
                  {
                    stage: "Stage 6: Patent Intelligence",
                    key: "PATENT_CHECK",
                    icon: FileText,
                    color: "text-rose-600",
                  },
                ].map((item, idx) => {
                  const Icon = item.icon;
                  const velocityHours = stats?.research_stats.stage_velocity_hours?.[item.key] ?? 0.5;

                  return (
                    <div
                      key={idx}
                      className="p-2.5 rounded-xl border bg-[#F8FAFC] border-[#EDE9FE] flex items-center justify-between"
                    >
                      <div className="flex items-center gap-2.5">
                        <div className={`p-1.5 rounded-lg bg-[#FFFFFF] ${item.color}`}>
                          <Icon className="w-4 h-4" />
                        </div>
                        <span className="text-xs text-[#334155] font-medium">{item.stage}</span>
                      </div>
                      <span className="text-xs font-mono font-bold text-[#4C1D95]">
                        {velocityHours.toFixed(1)} hrs
                      </span>
                    </div>
                  );
                })}

                {/* Total Pipeline Velocity */}
                <div className="p-3 rounded-xl border bg-[#F5F3FF] border-[#DDD6FE] flex items-center justify-between shadow-xs mt-1">
                  <div className="flex items-center gap-2.5">
                    <div className="p-1.5 rounded-lg bg-[#EDE9FE] text-[#4C1D95]">
                      <TrendingUp className="w-4 h-4" />
                    </div>
                    <span className="text-xs font-bold text-[#0F172A]">Full Discovery Cycle Average</span>
                  </div>
                  <span className="text-xs font-mono font-bold text-[#0284C7]">
                    {(
                      Object.values(stats?.research_stats.stage_velocity_hours || {}).reduce(
                        (a, b) => a + b,
                        0
                      ) || 5.0
                    ).toFixed(1)}{" "}
                    hrs
                  </span>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* System Services and Maintenance */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card accentBorder="emerald" className="bg-[#FFFFFF] border border-[#EDE9FE] shadow-xs">
              <CardHeader title="System Service Matrix" subtitle="Core daemon processes and telemetry engines" />
              <CardContent className="space-y-2.5 pt-2">
                {[
                  { name: "Django REST Gateway", status: "ONLINE", icon: Server, detail: "Port 8000 (Django / Gunicorn)" },
                  { name: "Celery Distributed Worker", status: "ACTIVE", icon: Cpu, detail: "Redis Distributed Message Queue" },
                  { name: "ChromaDB Vector Store", status: "CONNECTED", icon: Database, detail: "Dense Semantic Indexing" },
                  { name: "Security Audit Guard", status: "ACTIVE", icon: ShieldCheck, detail: "Brute-force lockout enabled" },
                ].map((s, idx) => {
                  const Icon = s.icon;
                  return (
                    <div key={idx} className="p-3 rounded-xl bg-[#F8FAFC] border border-[#EDE9FE] flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="p-2 rounded-lg bg-[#FFFFFF] text-[#334155]">
                          <Icon className="w-4 h-4" />
                        </div>
                        <div>
                          <p className="text-xs font-semibold text-[#0F172A]">{s.name}</p>
                          <p className="text-[10px] text-[#64748B]">{s.detail}</p>
                        </div>
                      </div>
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#ECFDF5] text-[#065F46] border border-[#A7F3D0] font-semibold">
                        {s.status}
                      </span>
                    </div>
                  );
                })}
              </CardContent>
            </Card>

            <Card className="bg-[#FFFFFF] border border-[#EDE9FE] shadow-xs border-[#EDE9FE]">
              <CardHeader title="Staff Platform Maintenance" subtitle="Trigger cache clearance or relational consistency validation" />
              <CardContent className="pt-2 space-y-4">
                <p className="text-xs text-[#64748B] leading-relaxed">
                  Platform administrators can purge Redis cache layers or verify database relational integrity across projects, gaps, hypotheses, and task logs.
                </p>
                <div className="flex flex-wrap gap-3">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleMaintenance("clear_cache")}
                    leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
                  >
                    Clear System Cache
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleMaintenance("verify_integrity")}
                    leftIcon={<ShieldCheck className="w-3.5 h-3.5" />}
                  >
                    Verify Database Integrity
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {/* TAB 2: Global Project Management & Moderation */}
      {activeTab === "projects" && (
        <div className="space-y-4 animate-fade-in">
          {/* Project Filters & Search */}
          <div className="flex flex-col md:flex-row gap-3 items-center justify-between">
            <div className="relative w-full md:w-80">
              <Search className="w-4 h-4 absolute left-3 top-2.5 text-[#64748B]" />
              <input
                type="text"
                value={projectSearch}
                onChange={(e) => setProjectSearch(e.target.value)}
                placeholder="Search by title, owner, description..."
                className="w-full bg-[#FFFFFF] border border-[#CBD5E1] rounded-lg pl-9 pr-3.5 py-2 text-xs text-[#1E293B] placeholder:text-slate-500 focus:outline-none focus:border-electric-500"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
              {/* Stage Filter */}
              <select
                value={projectStageFilter}
                onChange={(e) => setProjectStageFilter(e.target.value)}
                className="bg-[#FFFFFF] border border-[#CBD5E1] rounded-lg px-3 py-2 text-xs text-[#1E293B] focus:outline-none focus:border-electric-500"
              >
                <option value="all">All Stages ({projectsList.length})</option>
                <option value="IDEA_GENERATION">1. Idea Generation</option>
                <option value="KNOWLEDGE_COLLECTION">2. Knowledge Collection</option>
                <option value="GAP_ANALYSIS">3. Gap Analysis</option>
                <option value="HYPOTHESIS_GENERATION">4. Hypothesis Generation</option>
                <option value="EXPERIMENT_DESIGN">5. Experiment Design</option>
                <option value="PATENT_CHECK">6. Patent Check</option>
                <option value="COMPLETED">7. Completed</option>
              </select>

              {/* Archive Status Filter */}
              <div className="flex items-center gap-1 bg-[#FFFFFF] p-1 rounded-lg border border-[#EDE9FE]">
                {[
                  { id: "all", label: "All" },
                  { id: "active", label: "Active" },
                  { id: "archived", label: "Archived" },
                ].map((st) => (
                  <button
                    key={st.id}
                    onClick={() => setProjectArchiveFilter(st.id)}
                    className={`px-2.5 py-1 rounded text-xs font-semibold capitalize transition-colors ${
                      projectArchiveFilter === st.id
                        ? "bg-[#4C1D95] text-white shadow-xs"
                        : "text-[#475569] hover:text-[#0F172A] hover:bg-[#F1F5F9]"
                    }`}
                  >
                    {st.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Projects Table */}
          <div className="rounded-xl border border-[#EDE9FE] overflow-hidden bg-[#FFFFFF] border border-[#EDE9FE] shadow-xs shadow-xl">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[#EDE9FE] bg-[#F8FAFC] text-[#64748B] uppercase font-mono text-[10px] tracking-wider">
                    <th className="py-3 px-4">Project & Dossier</th>
                    <th className="py-3 px-4">Owner / Researcher</th>
                    <th className="py-3 px-4">Current Stage</th>
                    <th className="py-3 px-4">Pipeline Assets</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Moderation Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1F5F9]">
                  {filteredProjects.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-slate-500 font-sans text-xs">
                        No research projects matched the current search and filter criteria.
                      </td>
                    </tr>
                  ) : (
                    filteredProjects.map((p) => {
                      const isRetriggering = retriggeringProjectId === p.id;

                      return (
                        <tr key={p.id} className="hover:bg-[#F8FAFC] transition-colors">
                          <td className="py-3.5 px-4 max-w-xs">
                            <Link
                              href={`/dashboard/projects/${p.id}`}
                              className="font-bold text-[#1E293B] hover:text-[#4C1D95] flex items-center gap-1.5 transition-colors"
                            >
                              <span className="truncate">{p.title}</span>
                              <ArrowUpRight className="w-3 h-3 text-slate-500 shrink-0" />
                            </Link>
                            {p.description && (
                              <p className="text-[11px] text-[#64748B] truncate mt-0.5">{p.description}</p>
                            )}
                          </td>

                          <td className="py-3.5 px-4">
                            <p className="text-[#334155] font-medium">{p.owner_username}</p>
                            <p className="text-[11px] text-slate-500 font-mono">{p.owner_email}</p>
                          </td>

                          <td className="py-3.5 px-4">
                            <Badge variant="secondary" size="sm">
                              {p.workflow_stage_display || p.workflow_stage.replace(/_/g, " ")}
                            </Badge>
                          </td>

                          <td className="py-3.5 px-4 text-[11px] text-[#64748B] font-mono">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span title="Papers Ingested">{p.papers_count} papers</span>
                              <span>•</span>
                              <span title="Gaps">{p.gaps_count} gaps</span>
                              <span>•</span>
                              <span title="Hypotheses">{p.hypotheses_count} hypos</span>
                              <span>•</span>
                              <span title="Experiments">{p.experiments_count} exps</span>
                            </div>
                          </td>

                          <td className="py-3.5 px-4">
                            {p.archived ? (
                              <span className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded bg-[#F1F5F9] text-[#64748B] border border-[#E2E8F0] font-mono uppercase">
                                <Archive className="w-3 h-3" /> Archived
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded bg-[#ECFDF5] text-[#065F46] border border-[#A7F3D0] font-mono uppercase">
                                Active
                              </span>
                            )}
                          </td>

                          <td className="py-3.5 px-4 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              {/* Re-trigger Task Button */}
                              <button
                                onClick={() => handleProjectAction(p.id, "retrigger")}
                                disabled={isRetriggering}
                                className="px-2 py-1 rounded bg-[#EDE9FE] hover:bg-[#DDD6FE] text-[#4C1D95] border border-[#C4B5FD] text-[11px] font-semibold flex items-center gap-1 transition-colors disabled:opacity-50"
                                title="Re-run Celery agent task for current workflow stage"
                              >
                                <Play className={`w-3 h-3 ${isRetriggering ? "animate-spin" : ""}`} />
                                <span>{isRetriggering ? "Dispatching..." : "Re-run Task"}</span>
                              </button>

                              {/* Soft Archive / Unarchive Toggle */}
                              <button
                                onClick={() => handleProjectAction(p.id, "archive")}
                                className={`px-2 py-1 rounded text-[11px] font-semibold border transition-colors flex items-center gap-1 ${
                                  p.archived
                                    ? "bg-[#ECFDF5] hover:bg-[#D1FAE5] text-[#065F46] border border-[#A7F3D0]"
                                    : "bg-[#F1F5F9] hover:bg-[#E2E8F0] text-[#334155] border-[#CBD5E1]"
                                }`}
                                title={p.archived ? "Restore project from archive" : "Soft-archive project"}
                              >
                                <Archive className="w-3 h-3" />
                                <span>{p.archived ? "Unarchive" : "Archive"}</span>
                              </button>

                              {/* Hard Delete Button */}
                              <button
                                onClick={() => setDeletingProject(p)}
                                className="p-1.5 rounded bg-[#FEF2F2] hover:bg-[#FEE2E2] text-[#DC2626] border border-[#FECACA] transition-colors"
                                title="Permanently delete project and vector collections"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Delete Confirmation Modal */}
          {deletingProject && (
            <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
              <div className="bg-[#FFFFFF] border border-rose-800/80 rounded-2xl p-6 max-w-md w-full shadow-2xl space-y-4 animate-scale-in">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-xl bg-[#FEF2F2] text-[#DC2626] border border-[#FECACA]">
                    <AlertTriangle className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-[#0F172A]">Permanently Delete Project?</h3>
                    <p className="text-xs text-[#DC2626] font-mono">This action is irreversible.</p>
                  </div>
                </div>

                <p className="text-xs text-[#334155] leading-relaxed">
                  Are you sure you want to permanently delete project <strong className="text-[#0F172A] font-bold">&ldquo;{deletingProject.title}&rdquo;</strong>?
                  All associated research papers, gaps, hypotheses, experiment protocols, and ChromaDB vector embeddings will be destroyed.
                </p>

                <div className="flex items-center justify-end gap-3 pt-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setDeletingProject(null)}
                    disabled={isDeleting}
                  >
                    Cancel
                  </Button>
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={handleHardDeleteProject}
                    isLoading={isDeleting}
                    leftIcon={<Trash2 className="w-4 h-4" />}
                  >
                    Permanently Delete
                  </Button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: Celery Task Health & External API Health Monitoring */}
      {activeTab === "tasks" && (
        <div className="space-y-6 animate-fade-in">
          {/* External API Health Panel */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#334155] font-mono flex items-center gap-2">
                <Globe className="w-4 h-4 text-cyan-600" />
                <span>External API & Dependency Live Health Matrix</span>
              </h3>
              <span className="text-[11px] text-[#64748B] font-mono">Real-time status monitoring</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {apiHealthServices.map((api, idx) => {
                const isOk = api.status === "OK";
                const isRateLimited = api.status === "RATE_LIMITED";
                const isError = api.status === "ERROR";

                return (
                  <Card key={idx} accentBorder={isOk ? "emerald" : isRateLimited ? "amber" : "rose"} className="bg-[#FFFFFF] border border-[#EDE9FE] shadow-xs p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className={`w-2 h-2 rounded-full ${isOk ? "bg-emerald-500 animate-pulse" : isRateLimited ? "bg-amber-500" : "bg-rose-500"}`} />
                          <h4 className="text-xs font-bold text-[#0F172A]">{api.service_name}</h4>
                        </div>
                        <p className="text-[11px] text-[#64748B] font-mono truncate max-w-[200px]">{api.endpoint}</p>
                      </div>

                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase border ${
                          isOk
                            ? "bg-[#ECFDF5] text-[#065F46] border border-[#A7F3D0]"
                            : isRateLimited
                            ? "bg-[#FFFBEB] text-[#92400E] border border-[#FDE68A]"
                            : "bg-[#FEF2F2] text-[#991B1B] border border-[#FECACA]"
                        }`}
                      >
                        {api.status}
                      </span>
                    </div>

                    <div className="mt-3 pt-3 border-t border-[#EDE9FE] flex items-center justify-between text-[11px] font-mono text-[#64748B]">
                      <span>Latency: <strong className="text-[#1E293B]">{api.latency_ms.toFixed(1)} ms</strong></span>
                      <span>HTTP {api.status_code}</span>
                    </div>

                    {api.error_message && (
                      <p className="mt-2 text-[10px] text-[#991B1B] bg-[#FEF2F2] p-1.5 rounded border border-[#FECACA] font-mono truncate">
                        {api.error_message}
                      </p>
                    )}
                  </Card>
                );
              })}
            </div>
          </div>

          {/* Health Summary Metric Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
            <div className="p-4 rounded-xl bg-[#FFFFFF] border border-[#EDE9FE] shadow-xs border border-[#EDE9FE] space-y-1">
              <p className="text-[10px] uppercase font-mono text-[#64748B]">Total Task Runs</p>
              <p className="text-xl font-bold text-[#0F172A]">{tasksData.summary.total_tasks || 0}</p>
            </div>
            <div className="p-4 rounded-xl bg-[#FFFFFF] border border-[#EDE9FE] shadow-xs border border-emerald-800/40 space-y-1">
              <p className="text-[10px] uppercase font-mono text-[#059669] font-bold">Successful Tasks</p>
              <p className="text-xl font-black text-[#047857]">{tasksData.summary.success_count || 0}</p>
            </div>
            <div className="p-4 rounded-xl bg-[#FFFFFF] border border-[#EDE9FE] shadow-xs border border-rose-800/40 space-y-1">
              <p className="text-[10px] uppercase font-mono text-[#DC2626] font-bold">Failed Tasks</p>
              <p className="text-xl font-black text-[#B91C1C]">{tasksData.summary.failure_count || 0}</p>
            </div>
            <div className="p-4 rounded-xl bg-[#FFFFFF] border border-[#EDE9FE] shadow-xs border border-amber-800/40 space-y-1">
              <p className="text-[10px] uppercase font-mono text-amber-600">Pending / Retry</p>
              <p className="text-xl font-black text-[#B45309]">{tasksData.summary.pending_count || 0}</p>
            </div>
          </div>

          {/* Task Filter & Search Bar */}
          <div className="flex flex-col sm:flex-row gap-3 items-center justify-between">
            <div className="relative w-full sm:w-80">
              <Search className="w-4 h-4 absolute left-3 top-2.5 text-[#64748B]" />
              <input
                type="text"
                value={taskSearch}
                onChange={(e) => setTaskSearch(e.target.value)}
                placeholder="Search by task name, project, error..."
                className="w-full bg-[#FFFFFF] border border-[#CBD5E1] rounded-lg pl-9 pr-3.5 py-2 text-xs text-[#1E293B] placeholder:text-slate-500 focus:outline-none focus:border-electric-500"
              />
            </div>

            <div className="flex items-center gap-1 bg-[#FFFFFF] p-1 rounded-lg border border-[#EDE9FE]">
              {["all", "success", "failure", "retry"].map((st) => (
                <button
                  key={st}
                  onClick={() => setTaskFilter(st)}
                  className={`px-3 py-1 rounded text-xs font-semibold capitalize transition-colors ${
                    taskFilter === st ? "bg-[#4C1D95] text-white shadow-xs" : "text-[#475569] hover:text-[#0F172A] hover:bg-[#F1F5F9]"
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          {/* Task Logs Table */}
          <div className="rounded-xl border border-[#EDE9FE] overflow-hidden bg-[#FFFFFF] border border-[#EDE9FE] shadow-xs shadow-xl">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[#EDE9FE] bg-[#F8FAFC] text-[#64748B] uppercase font-mono text-[10px] tracking-wider">
                    <th className="py-3 px-4">Task Name & ID</th>
                    <th className="py-3 px-4">Associated Project</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Duration</th>
                    <th className="py-3 px-4">Timestamp</th>
                    <th className="py-3 px-4 text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1F5F9] font-mono text-[11px]">
                  {filteredTasks.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-slate-500 font-sans text-xs">
                        No Celery task execution logs matched the filter.
                      </td>
                    </tr>
                  ) : (
                    filteredTasks.map((t) => {
                      const isExpanded = expandedTaskId === t.id;
                      const isSuccess = t.status === "SUCCESS";
                      const isFail = t.status === "FAILURE";
                      const isRetry = t.status === "RETRY";

                      return (
                        <React.Fragment key={t.id}>
                          <tr className="hover:bg-[#F8FAFC] transition-colors">
                            <td className="py-3.5 px-4 font-semibold text-[#1E293B]">
                              <p className="truncate max-w-xs">{t.task_name}</p>
                              <p className="text-[10px] text-slate-500 font-normal">{t.task_id}</p>
                            </td>

                            <td className="py-3.5 px-4 font-sans text-xs">
                              {t.project_id ? (
                                <Link
                                  href={`/dashboard/projects/${t.project_id}`}
                                  className="text-[#334155] hover:text-[#4C1D95] flex items-center gap-1 transition-colors"
                                >
                                  <span className="truncate max-w-[200px]">{t.project_title}</span>
                                  <ArrowUpRight className="w-3 h-3 text-slate-500 shrink-0" />
                                </Link>
                              ) : (
                                <span className="text-slate-500">Global System Task</span>
                              )}
                            </td>

                            <td className="py-3.5 px-4">
                              <span
                                className={`px-2 py-0.5 rounded text-[10px] font-bold border uppercase ${
                                  isSuccess
                                    ? "bg-[#ECFDF5] text-[#065F46] border border-[#A7F3D0]"
                                    : isFail
                                    ? "bg-[#FEF2F2] text-[#991B1B] border border-[#FECACA]"
                                    : isRetry
                                    ? "bg-[#FFFBEB] text-[#92400E] border border-[#FDE68A]"
                                    : "bg-[#F1F5F9] text-[#64748B] border border-[#E2E8F0]"
                                }`}
                              >
                                {t.status}
                              </span>
                            </td>

                            <td className="py-3.5 px-4 text-[#334155]">
                              {t.duration_seconds > 0 ? `${t.duration_seconds}s` : "—"}
                            </td>

                            <td className="py-3.5 px-4 text-[#64748B]">
                              {t.started_at ? new Date(t.started_at).toLocaleTimeString() : "—"}
                            </td>

                            <td className="py-3.5 px-4 text-right">
                              <button
                                onClick={() => setExpandedTaskId(isExpanded ? null : t.id)}
                                className="px-2 py-1 rounded bg-[#F1F5F9] hover:bg-[#E2E8F0] text-[#334155] text-[10px] border border-[#CBD5E1] transition-colors"
                              >
                                {isExpanded ? "Hide" : "Inspect"}
                              </button>
                            </td>
                          </tr>

                          {isExpanded && (
                            <tr className="bg-[#F8FAFC]">
                              <td colSpan={6} className="p-4 space-y-2">
                                {t.error_message && (
                                  <div className="p-3 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-[#991B1B] text-xs font-sans">
                                    <span className="font-bold">Error / Traceback: </span>
                                    {t.error_message}
                                  </div>
                                )}
                                <div className="p-3 rounded-lg bg-[#FFFFFF] border border-[#EDE9FE] text-xs text-[#334155]">
                                  <span className="font-bold text-[#64748B]">Task Metadata: </span>
                                  <pre className="mt-1 text-[11px] text-[#334155] overflow-x-auto">
                                    {JSON.stringify(t.metadata, null, 2)}
                                  </pre>
                                </div>
                              </td>
                            </tr>
                          )}
                        </React.Fragment>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: Flagged AI Output Spot-Checking Queue */}
      {activeTab === "flagged" && (
        <div className="space-y-6 animate-fade-in">
          <Card accentBorder="amber" className="bg-[#FFFFFF] border border-[#EDE9FE] shadow-xs p-5">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="p-2.5 rounded-xl bg-[#FFFBEB] text-[#D97706] border border-[#FDE68A] mt-0.5">
                  <AlertOctagon className="w-6 h-6" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-base font-bold text-[#0F172A]">AI Output Quality Review & Spot-Checking Queue</h3>
                  <p className="text-xs text-[#64748B] leading-relaxed max-w-2xl">
                    Lists low-confidence Research Gaps and low-testability Hypotheses automatically flagged by Bayesian reasoning agents. Staff investigators can audit scientific grounding, inspect rationale, or mark items as reviewed.
                  </p>
                </div>
              </div>

              {/* Review Filter Buttons */}
              <div className="flex items-center gap-1 bg-[#F8FAFC] p-1 rounded-lg border border-[#EDE9FE] shrink-0">
                {[
                  { id: "all", label: "All Items" },
                  { id: "unreviewed", label: "Unreviewed Only" },
                  { id: "reviewed", label: "Reviewed" },
                ].map((f) => (
                  <button
                    key={f.id}
                    onClick={() => setFlaggedReviewFilter(f.id as any)}
                    className={`px-3 py-1.5 rounded text-xs font-semibold capitalize transition-colors ${
                      flaggedReviewFilter === f.id
                        ? "bg-[#D97706] text-white shadow-xs"
                        : "text-[#475569] hover:text-[#0F172A] hover:bg-[#F1F5F9]"
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>
          </Card>

          {/* Section 1: Flagged Research Gaps */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#334155] font-mono flex items-center gap-2">
                <GitPullRequestDraft className="w-4 h-4 text-amber-600" />
                <span>Flagged Low-Confidence Research Gaps ({filteredGaps.length})</span>
              </h3>
            </div>

            <div className="grid grid-cols-1 gap-3">
              {filteredGaps.length === 0 ? (
                <div className="p-8 text-center text-slate-500 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl border border-[#EDE9FE] text-xs">
                  No research gaps found matching the current review filter.
                </div>
              ) : (
                filteredGaps.map((gap) => {
                  const isBusy = reviewingItemId === gap.id;

                  return (
                    <Card key={gap.id} accentBorder={gap.reviewed ? "emerald" : "amber"} className="bg-[#FFFFFF] border border-[#EDE9FE] shadow-xs p-4">
                      <div className="flex flex-col sm:flex-row items-start justify-between gap-4">
                        <div className="space-y-2 max-w-3xl">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#FEF2F2] text-[#991B1B] border border-[#FECACA] font-mono uppercase">
                              Confidence: {gap.confidence}
                            </span>
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#F8FAFC] text-[#334155] border border-[#EDE9FE] font-mono">
                              Impact: {gap.impact_score}/10
                            </span>
                            {gap.reviewed ? (
                              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#ECFDF5] text-[#065F46] border border-[#A7F3D0] flex items-center gap-1 font-mono">
                                <CheckCircle2 className="w-3 h-3" /> Reviewed by Staff
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#FFFBEB] text-[#92400E] border border-[#FDE68A] font-mono">
                                Needs Staff Review
                              </span>
                            )}
                            <span className="text-xs text-[#64748B] font-mono">
                              Project: <span className="text-[#1E293B]">{gap.project_title}</span>
                            </span>
                          </div>

                          <h4 className="text-sm font-bold text-[#0F172A]">{gap.gap_title}</h4>
                          <p className="text-xs text-[#334155] leading-relaxed">{gap.description}</p>

                          {gap.suggested_direction && (
                            <p className="text-[11px] text-[#92400E] font-mono bg-[#FFFBEB] p-2 rounded border border-[#EDE9FE]">
                              Suggested Direction: {gap.suggested_direction}
                            </p>
                          )}
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          {/* Toggle Reviewed Button */}
                          <button
                            onClick={() => handleToggleReviewed("gap", gap.id, gap.reviewed)}
                            disabled={isBusy}
                            className={`px-3 py-1.5 rounded-lg text-xs font-semibold border flex items-center gap-1.5 transition-colors ${
                              gap.reviewed
                                ? "bg-[#F1F5F9] hover:bg-[#E2E8F0] text-[#334155] border-[#CBD5E1]"
                                : "bg-[#059669] hover:bg-[#047857] text-white border-[#059669] shadow-xs"
                            }`}
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>{gap.reviewed ? "Mark Unreviewed" : "Mark Reviewed"}</span>
                          </button>

                          <Link
                            href={`/dashboard/projects/${gap.project_id}`}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#EDE9FE] hover:bg-[#DDD6FE] text-[#4C1D95] text-xs font-semibold border border-[#C4B5FD] transition-colors"
                          >
                            <span>Inspect Project</span>
                            <ArrowUpRight className="w-3.5 h-3.5" />
                          </Link>
                        </div>
                      </div>
                    </Card>
                  );
                })
              )}
            </div>
          </div>

          {/* Section 2: Flagged Hypotheses */}
          <div className="space-y-3 pt-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#334155] font-mono flex items-center gap-2">
                <FlaskConical className="w-4 h-4 text-[#4C1D95]" />
                <span>Flagged Low-Testability Hypotheses ({filteredHypotheses.length})</span>
              </h3>
            </div>

            <div className="grid grid-cols-1 gap-3">
              {filteredHypotheses.length === 0 ? (
                <div className="p-8 text-center text-slate-500 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl border border-[#EDE9FE] text-xs">
                  No hypotheses found matching the current review filter.
                </div>
              ) : (
                filteredHypotheses.map((hypo) => {
                  const isBusy = reviewingItemId === hypo.id;

                  return (
                    <Card key={hypo.id} accentBorder={hypo.reviewed ? "emerald" : "purple"} className="bg-[#FFFFFF] border border-[#EDE9FE] shadow-xs p-4">
                      <div className="flex flex-col sm:flex-row items-start justify-between gap-4">
                        <div className="space-y-2 max-w-3xl">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#FFFBEB] text-[#92400E] border border-[#FDE68A] font-mono uppercase">
                              Testability: {hypo.testability}
                            </span>
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#F8FAFC] text-[#334155] border border-[#EDE9FE] font-mono">
                              Score: {hypo.confidence_score}/10
                            </span>
                            {hypo.reviewed ? (
                              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#ECFDF5] text-[#065F46] border border-[#A7F3D0] flex items-center gap-1 font-mono">
                                <CheckCircle2 className="w-3 h-3" /> Reviewed by Staff
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#FFFBEB] text-[#92400E] border border-[#FDE68A] font-mono">
                                Needs Staff Review
                              </span>
                            )}
                            <span className="text-xs text-[#64748B] font-mono">
                              Project: <span className="text-[#1E293B]">{hypo.project_title}</span>
                            </span>
                          </div>

                          <h4 className="text-xs sm:text-sm font-semibold text-[#0F172A] leading-relaxed">
                            &ldquo;{hypo.hypothesis_text}&rdquo;
                          </h4>
                          <p className="text-xs text-[#64748B]">{hypo.rationale}</p>

                          {hypo.falsification_criteria && (
                            <p className="text-[11px] text-[#991B1B] font-mono bg-[#FEF2F2] p-2 rounded border border-[#EDE9FE]">
                              Falsification: {hypo.falsification_criteria}
                            </p>
                          )}
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          {/* Toggle Reviewed Button */}
                          <button
                            onClick={() => handleToggleReviewed("hypothesis", hypo.id, hypo.reviewed)}
                            disabled={isBusy}
                            className={`px-3 py-1.5 rounded-lg text-xs font-semibold border flex items-center gap-1.5 transition-colors ${
                              hypo.reviewed
                                ? "bg-[#F1F5F9] hover:bg-[#E2E8F0] text-[#334155] border-[#CBD5E1]"
                                : "bg-[#4C1D95] hover:bg-[#3B0764] text-white border-[#4C1D95] shadow-xs"
                            }`}
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>{hypo.reviewed ? "Mark Unreviewed" : "Mark Reviewed"}</span>
                          </button>

                          <Link
                            href={`/dashboard/projects/${hypo.project_id}`}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#EDE9FE] hover:bg-[#DDD6FE] text-[#4C1D95] text-xs font-semibold border border-[#C4B5FD] transition-colors"
                          >
                            <span>Inspect Project</span>
                            <ArrowUpRight className="w-3.5 h-3.5" />
                          </Link>
                        </div>
                      </div>
                    </Card>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: User Governance & RBAC */}
      {activeTab === "users" && (
        <div className="space-y-4 animate-fade-in">
          {/* Filter / Search Bar */}
          <div className="flex flex-col sm:flex-row gap-3 items-center justify-between">
            <div className="relative w-full sm:w-80">
              <Search className="w-4 h-4 absolute left-3 top-2.5 text-[#64748B]" />
              <input
                type="text"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder="Search by username, email, org..."
                className="w-full bg-[#FFFFFF] border border-[#CBD5E1] rounded-lg pl-9 pr-3.5 py-2 text-xs text-[#1E293B] placeholder:text-slate-500 focus:outline-none focus:border-electric-500"
              />
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              <Filter className="w-4 h-4 text-[#64748B]" />
              <select
                value={userFilter}
                onChange={(e) => setUserFilter(e.target.value)}
                className="bg-[#FFFFFF] border border-[#CBD5E1] rounded-lg px-3 py-2 text-xs text-[#1E293B] focus:outline-none focus:border-electric-500"
              >
                <option value="all">All Accounts ({usersList.length})</option>
                <option value="staff">Staff / Admin Only</option>
                <option value="locked">Locked Out Accounts</option>
                <option value="inactive">Deactivated Accounts</option>
              </select>
            </div>
          </div>

          {/* User Table */}
          <div className="rounded-xl border border-[#EDE9FE] overflow-hidden bg-[#FFFFFF] border border-[#EDE9FE] shadow-xs shadow-xl">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[#EDE9FE] bg-[#F8FAFC] text-[#64748B] uppercase font-mono text-[10px] tracking-wider">
                    <th className="py-3 px-4">Researcher & Email</th>
                    <th className="py-3 px-4">Discipline & Org</th>
                    <th className="py-3 px-4">Projects</th>
                    <th className="py-3 px-4">Role Privileges</th>
                    <th className="py-3 px-4">Account Status</th>
                    <th className="py-3 px-4">Signup Date</th>
                    <th className="py-3 px-4 text-right">Governance Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1F5F9]">
                  {filteredUsers.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-slate-500">
                        No user accounts matched the filter.
                      </td>
                    </tr>
                  ) : (
                    filteredUsers.map((u: any) => {
                      const isLocked = u.profile?.is_locked;
                      const isCurrentUser = u.id === user?.id;

                      return (
                        <tr key={u.id} className="hover:bg-[#F8FAFC] transition-colors">
                          <td className="py-3.5 px-4">
                            <div className="flex items-center gap-3">
                              <div className="w-8 h-8 rounded-lg bg-[#EDE9FE] text-[#4C1D95] border border-[#DDD6FE] flex items-center justify-center font-bold text-xs flex-shrink-0">
                                {u.first_name ? u.first_name[0] : u.username[0]?.toUpperCase()}
                              </div>
                              <div>
                                <p className="font-semibold text-[#1E293B]">
                                  {u.first_name ? `${u.first_name} ${u.last_name || ""}` : u.username}
                                </p>
                                <p className="text-[11px] text-[#64748B] font-mono">{u.email}</p>
                              </div>
                            </div>
                          </td>

                          <td className="py-3.5 px-4">
                            <p className="text-[#334155]">{u.profile?.role || "Researcher"}</p>
                            <p className="text-[11px] text-slate-500">{u.profile?.organization || "Independent"}</p>
                          </td>

                          <td className="py-3.5 px-4 font-mono text-[#1E293B] font-bold">
                            <span className="px-2 py-0.5 rounded bg-[#F8FAFC] border border-[#EDE9FE]">
                              {u.project_count ?? 0}
                            </span>
                          </td>

                          <td className="py-3.5 px-4">
                            {u.is_superuser ? (
                              <Badge variant="primary" size="sm">
                                Superuser
                              </Badge>
                            ) : u.is_staff ? (
                              <Badge variant="secondary" size="sm">
                                Staff Admin
                              </Badge>
                            ) : (
                              <span className="text-[#64748B] text-xs">Researcher</span>
                            )}
                          </td>

                          <td className="py-3.5 px-4">
                            {isLocked ? (
                              <div className="space-y-0.5">
                                <span className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded bg-[#FEF2F2] text-[#991B1B] border border-[#FECACA]/80 font-semibold">
                                  <Lock className="w-3 h-3" /> Locked Out
                                </span>
                                <p className="text-[10px] text-[#DC2626] font-mono">5/5 Failed Attempts</p>
                              </div>
                            ) : u.is_active ? (
                              <span className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded bg-[#ECFDF5] text-[#065F46] border border-[#A7F3D0]/80">
                                <CheckCircle2 className="w-3 h-3" /> Active
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded bg-[#F1F5F9] text-[#64748B] border border-[#E2E8F0]">
                                <XCircle className="w-3 h-3" /> Deactivated
                              </span>
                            )}
                          </td>

                          <td className="py-3.5 px-4 text-[#64748B] font-mono text-[11px]">
                            {u.date_joined ? new Date(u.date_joined).toLocaleDateString() : "—"}
                          </td>

                          <td className="py-3.5 px-4 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              {isLocked && (
                                <button
                                  onClick={() => handleUserAction(u.id, "unlock")}
                                  className="px-2.5 py-1 text-[11px] rounded-lg bg-[#FFFBEB] hover:bg-[#FEF3C7] text-[#92400E] border border-[#FDE68A] flex items-center gap-1 transition-colors"
                                  title="Clear lockout and reset failed attempts"
                                >
                                  <Unlock className="w-3 h-3" /> Unlock
                                </button>
                              )}

                              {!isCurrentUser && (
                                <>
                                  {/* Staff Promotion Toggle: Allowed only for superusers */}
                                  <button
                                    onClick={() => handleUserAction(u.id, "toggle_staff")}
                                    disabled={!isSuperuser}
                                    className={`px-2 py-1 text-[11px] rounded-lg border transition-colors ${
                                      !isSuperuser
                                        ? "bg-[#F8FAFC] border border-[#E2E8F0] text-slate-600 border-[#EDE9FE] cursor-not-allowed"
                                        : "bg-[#F1F5F9] hover:bg-[#E2E8F0] text-[#334155] border-[#CBD5E1]"
                                    }`}
                                    title={
                                      !isSuperuser
                                        ? "Superuser permission required to modify staff privileges"
                                        : u.is_staff
                                        ? "Revoke Staff Privileges"
                                        : "Grant Staff Privileges"
                                    }
                                  >
                                    {u.is_staff ? "Demote" : "Make Staff"}
                                  </button>

                                  {/* Soft Deactivate / Reactivate Toggle */}
                                  <button
                                    onClick={() => handleUserAction(u.id, "toggle_active")}
                                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors flex items-center gap-1 ${
                                      u.is_active
                                        ? "bg-[#FEF2F2] hover:bg-[#FEE2E2] text-[#DC2626] border border-[#FECACA]"
                                        : "bg-[#ECFDF5] hover:bg-[#D1FAE5] text-[#059669] border border-[#A7F3D0]"
                                    }`}
                                    title={u.is_active ? "Soft-deactivate User" : "Reactivate User"}
                                  >
                                    {u.is_active ? (
                                      <>
                                        <UserX className="w-3 h-3" /> Deactivate
                                      </>
                                    ) : (
                                      <>
                                        <UserCheck className="w-3 h-3" /> Reactivate
                                      </>
                                    )}
                                  </button>
                                </>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 6: Security Audit Log Explorer */}
      {activeTab === "audit" && (
        <div className="space-y-4 animate-fade-in">
          {/* Audit Filters */}
          <div className="flex flex-col sm:flex-row gap-3 items-center justify-between">
            <div className="relative w-full sm:w-80">
              <Search className="w-4 h-4 absolute left-3 top-2.5 text-[#64748B]" />
              <input
                type="text"
                value={auditSearch}
                onChange={(e) => setAuditSearch(e.target.value)}
                placeholder="Filter by user, IP address, or reason..."
                className="w-full bg-[#FFFFFF] border border-[#CBD5E1] rounded-lg pl-9 pr-3.5 py-2 text-xs text-[#1E293B] placeholder:text-slate-500 focus:outline-none focus:border-electric-500"
              />
            </div>

            <div className="flex items-center gap-1 bg-[#FFFFFF] p-1 rounded-lg border border-[#EDE9FE]">
              {["all", "success", "failed", "locked"].map((st) => (
                <button
                  key={st}
                  onClick={() => setAuditFilter(st)}
                  className={`px-3 py-1 rounded text-xs font-semibold capitalize transition-colors ${
                    auditFilter === st ? "bg-[#4C1D95] text-white shadow-xs" : "text-[#475569] hover:text-[#0F172A] hover:bg-[#F1F5F9]"
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          {/* Audit Logs Table */}
          <div className="rounded-xl border border-[#EDE9FE] overflow-hidden bg-[#FFFFFF] border border-[#EDE9FE] shadow-xs shadow-xl">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[#EDE9FE] bg-[#F8FAFC] text-[#64748B] uppercase font-mono text-[10px] tracking-wider">
                    <th className="py-3 px-4">Timestamp</th>
                    <th className="py-3 px-4">Attempted User</th>
                    <th className="py-3 px-4">Event Status</th>
                    <th className="py-3 px-4">Client IP</th>
                    <th className="py-3 px-4">Event Details / Reason</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1F5F9] font-mono text-[11px]">
                  {filteredLogs.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-slate-500 font-sans text-xs">
                        No security audit logs found for this filter.
                      </td>
                    </tr>
                  ) : (
                    filteredLogs.map((log) => {
                      const badgeMap = {
                        SUCCESS: "bg-[#ECFDF5] text-[#065F46] border border-[#A7F3D0]",
                        FAILED: "bg-[#FFFBEB] text-[#92400E] border border-[#FDE68A]",
                        LOCKED: "bg-[#FEF2F2] text-[#991B1B] border border-[#FECACA]",
                        BLOCKED: "bg-[#F5F3FF] text-[#3B0764] border border-[#DDD6FE]",
                      };

                      return (
                        <tr key={log.id} className="hover:bg-[#F8FAFC] transition-colors">
                          <td className="py-3 px-4 text-[#64748B]">
                            {new Date(log.timestamp).toLocaleString()}
                          </td>

                          <td className="py-3 px-4 font-semibold text-[#1E293B]">
                            {log.username_attempted}
                          </td>

                          <td className="py-3 px-4">
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-bold border uppercase ${
                                badgeMap[log.status] || badgeMap.FAILED
                              }`}
                            >
                              {log.status}
                            </span>
                          </td>

                          <td className="py-3 px-4 text-[#4C1D95] font-semibold">
                            {log.ip_address || "127.0.0.1"}
                          </td>

                          <td className="py-3 px-4 text-[#334155] font-sans text-xs max-w-xs truncate">
                            {log.failure_reason || "Authentication validated."}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
