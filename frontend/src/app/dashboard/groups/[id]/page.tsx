"use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  Users,
  Building,
  BookOpen,
  Plus,
  ShieldCheck,
  ChevronRight,
  FolderKanban,
  Award,
  ArrowLeft,
  Mail,
  UserPlus,
  Trash2,
  Calendar,
  Lock,
  Globe,
  Sparkles,
  User,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { fetchApi } from "@/lib/api";
import { ResearchGroup, GroupMembership, GroupRole } from "@/types/group";
import { InviteMemberModal } from "@/components/groups/InviteMemberModal";
import { EmptyState } from "@/components/common/EmptyState";
import { SkeletonCard } from "@/components/common/Skeleton";
import { useToast } from "@/components/common/Toast";

export default function GroupDetailPage() {
  const params = useParams();
  const router = useRouter();
  const groupId = params.id as string;
  const toast = useToast();

  const [group, setGroup] = useState<ResearchGroup | null>(null);
  const [projects, setProjects] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"PROJECTS" | "MEMBERS" | "KNOWLEDGE">("PROJECTS");
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [updatingRoleFor, setUpdatingRoleFor] = useState<string | null>(null);

  const fetchGroupData = useCallback(async () => {
    if (!groupId) return;
    setLoading(true);
    try {
      const [groupData, projectsData] = await Promise.all([
        fetchApi<ResearchGroup>(`/api/groups/${groupId}/`),
        fetchApi<any[]>(`/api/groups/${groupId}/projects/`),
      ]);
      setGroup(groupData);
      setProjects(Array.isArray(projectsData) ? projectsData : []);
    } catch (err: any) {
      console.error("Failed to load group details", err);
      toast.error("Error loading group", err?.detail || "Could not fetch lab workspace.");
    } finally {
      setLoading(false);
    }
  }, [groupId]);

  useEffect(() => {
    fetchGroupData();
  }, [fetchGroupData]);

  const handleRoleChange = async (membershipId: string, newRole: GroupRole) => {
    setUpdatingRoleFor(membershipId);
    try {
      await fetchApi(`/api/groups/${groupId}/members/${membershipId}/`, {
        method: "PATCH",
        body: JSON.stringify({ role: newRole }),
      });
      toast.success("Role updated", `Member role changed to ${newRole}.`);
      await fetchGroupData();
    } catch (err: any) {
      toast.error("Update failed", err?.detail || "Could not change role.");
    } finally {
      setUpdatingRoleFor(null);
    }
  };

  const handleRemoveMember = async (membershipId: string, username: string) => {
    if (!window.confirm(`Are you sure you want to remove ${username} from this lab?`)) {
      return;
    }

    try {
      await fetchApi(`/api/groups/${groupId}/members/${membershipId}/`, {
        method: "DELETE",
      });
      toast.success("Member removed", `${username} was removed from the lab.`);
      await fetchGroupData();
    } catch (err: any) {
      toast.error("Removal failed", err?.detail || "Could not remove member.");
    }
  };

  const isLeadOrAdmin =
    group?.current_user_role === "ADMIN" || group?.current_user_role === "LEAD";
  const isAdmin = group?.current_user_role === "ADMIN";

  if (loading) {
    return (
      <div className="space-y-6 animate-fade-in text-[#0F172A]">
        <div className="h-8 w-48 bg-[#E2E8F0] rounded-lg animate-pulse" />
        <SkeletonCard />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </div>
      </div>
    );
  }

  if (!group) {
    return (
      <div className="text-center py-16 space-y-4">
        <h2 className="text-xl font-bold text-[#0F172A]">Research Group Not Found</h2>
        <p className="text-sm text-[#475569]">
          The lab workspace you requested could not be located or you lack permissions.
        </p>
        <Link href="/dashboard/groups">
          <Button variant="glow" size="md">
            Return to Groups
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in text-[#0F172A]">
      {/* Top Breadcrumbs & Actions */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-3 border-b border-[#EDE9FE]">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs text-[#64748B] font-mono">
            <Link href="/dashboard/groups" className="hover:text-[#0F172A] transition-colors">
              Research Groups
            </Link>
            <ChevronRight className="w-3.5 h-3.5" />
            <span className="text-[#0F172A] font-semibold truncate max-w-[200px]">{group.name}</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#0F172A] tracking-tight">
            {group.name}
          </h1>
          {(group.institution || group.department) && (
            <div className="flex items-center gap-2 text-xs text-[#64748B]">
              <Building className="w-3.5 h-3.5 text-[#94A3B8]" />
              <span>{[group.institution, group.department].filter(Boolean).join(" • ")}</span>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link href="/dashboard/groups">
            <Button variant="secondary" size="sm" leftIcon={<ArrowLeft className="w-4 h-4" />}>
              All Groups
            </Button>
          </Link>

          {isLeadOrAdmin && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowInviteModal(true)}
              leftIcon={<UserPlus className="w-4 h-4 text-[#4C1D95]" />}
            >
              Invite Researcher
            </Button>
          )}

          <Link href="/dashboard/ideas">
            <Button
              variant="glow"
              size="sm"
              leftIcon={<Plus className="w-4 h-4" />}
            >
              New Group Project
            </Button>
          </Link>
        </div>
      </div>

      {/* Lab Overview Banner Card */}
      <Card accentBorder="purple" className="p-6 bg-[#FFFFFF] border border-[#EDE9FE] shadow-xs">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-center">
          <div className="lg:col-span-2 space-y-3">
            <div className="flex items-center gap-2">
              <Badge variant="primary" size="sm">
                Shared Lab Workspace
              </Badge>
              {group.current_user_role && (
                <Badge variant="warning" size="sm">
                  Your Role: {group.current_user_role}
                </Badge>
              )}
            </div>

            <p className="text-xs sm:text-sm text-[#334155] leading-relaxed">
              {group.description || "Active collaborative scientific discovery environment."}
            </p>

            {group.research_domains && group.research_domains.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {group.research_domains.map((dom) => (
                  <span
                    key={dom}
                    className="text-[11px] font-mono px-2.5 py-0.5 rounded-lg bg-[#F5F3FF] border border-[#DDD6FE] text-[#3B0764] font-medium"
                  >
                    #{dom}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Quick Metrics */}
          <div className="grid grid-cols-2 gap-3 bg-[#F8FAFC] p-4 rounded-2xl border border-[#E2E8F0] text-center">
            <div className="p-2 space-y-0.5">
              <span className="text-[10px] font-mono uppercase text-[#64748B] block font-semibold">
                Active Members
              </span>
              <span className="text-xl font-bold font-mono text-[#4C1D95]">
                {group.memberships?.length || 1}
              </span>
            </div>
            <div className="p-2 space-y-0.5">
              <span className="text-[10px] font-mono uppercase text-[#64748B] block font-semibold">
                Discovery Projects
              </span>
              <span className="text-xl font-bold font-mono text-[#059669]">
                {projects.length}
              </span>
            </div>
          </div>
        </div>
      </Card>

      {/* Navigation Tabs */}
      <div className="flex items-center gap-2 border-b border-[#EDE9FE] pb-2">
        <button
          onClick={() => setActiveTab("PROJECTS")}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
            activeTab === "PROJECTS"
              ? "bg-[#4C1D95] text-white shadow-xs"
              : "text-[#475569] hover:text-[#0F172A] hover:bg-[#F1F5F9]"
          }`}
        >
          <FolderKanban className="w-4 h-4" />
          <span>Group Projects ({projects.length})</span>
        </button>

        <button
          onClick={() => setActiveTab("MEMBERS")}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
            activeTab === "MEMBERS"
              ? "bg-[#4C1D95] text-white shadow-xs"
              : "text-[#475569] hover:text-[#0F172A] hover:bg-[#F1F5F9]"
          }`}
        >
          <Users className="w-4 h-4" />
          <span>Team Members ({group.memberships?.length || 1})</span>
        </button>

        <button
          onClick={() => setActiveTab("KNOWLEDGE")}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
            activeTab === "KNOWLEDGE"
              ? "bg-[#4C1D95] text-white shadow-xs"
              : "text-[#475569] hover:text-[#0F172A] hover:bg-[#F1F5F9]"
          }`}
        >
          <BookOpen className="w-4 h-4" />
          <span>Shared Knowledge Cache</span>
        </button>
      </div>

      {/* Tab Content */}
      {activeTab === "PROJECTS" ? (
        /* Projects List */
        <div className="space-y-4">
          {projects.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {projects.map((proj) => (
                <Card
                  key={proj.id}
                  accentBorder="purple"
                  className="p-5 bg-[#FFFFFF] border border-[#EDE9FE] flex flex-col justify-between hover:border-[#4C1D95]/50 transition-all shadow-xs group"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="text-base font-bold text-[#0F172A] group-hover:text-[#4C1D95] transition-colors line-clamp-1">
                        {proj.title}
                      </h4>
                      <Badge variant="primary" size="sm">
                        {proj.workflow_stage_display}
                      </Badge>
                    </div>

                    <p className="text-xs text-[#475569] line-clamp-2 leading-relaxed">
                      {proj.description || "Discovery OS multi-agent research workspace."}
                    </p>

                    <div className="flex items-center gap-2 text-[11px] font-mono text-[#64748B] pt-1">
                      <User className="w-3.5 h-3.5 text-[#94A3B8]" />
                      <span>{proj.owner_username}</span>
                    </div>
                  </div>

                  <div className="pt-4 mt-4 border-t border-[#F1F5F9] flex items-center justify-between">
                    <span className="text-[10px] font-mono text-[#64748B]">
                      Updated {new Date(proj.updated_at).toLocaleDateString()}
                    </span>

                    <Link href={`/dashboard/projects/${proj.id}`}>
                      <Button
                        variant="glow"
                        size="sm"
                        rightIcon={<ChevronRight className="w-3.5 h-3.5" />}
                      >
                        Open Workspace
                      </Button>
                    </Link>
                  </div>
                </Card>
              ))}
            </div>
          ) : (
            <EmptyState
              icon={FolderKanban}
              title="No Group Projects Yet"
              description="Initiate a collaborative project to begin multi-agent literature collection, hypothesis generation, and patent intelligence under this lab."
              actionText="Create Project in this Lab"
              actionHref="/dashboard/ideas"
            />
          )}
        </div>
      ) : activeTab === "MEMBERS" ? (
        /* Team Members Table / Cards */
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#0F172A]">
              Lab Researchers & Permission Matrix
            </h3>
            {isLeadOrAdmin && (
              <Button
                variant="glow"
                size="sm"
                onClick={() => setShowInviteModal(true)}
                leftIcon={<UserPlus className="w-4 h-4" />}
              >
                Add Member
              </Button>
            )}
          </div>

          <Card accentBorder="purple" className="bg-[#FFFFFF] border border-[#EDE9FE] overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#64748B] uppercase font-mono text-[10px] font-bold">
                    <th className="px-5 py-3.5">Researcher</th>
                    <th className="px-5 py-3.5">Assigned Role</th>
                    <th className="px-5 py-3.5">Status</th>
                    <th className="px-5 py-3.5">Joined Date</th>
                    {isAdmin && <th className="px-5 py-3.5 text-right">Admin Actions</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1F5F9]">
                  {group.memberships?.map((membership) => {
                    const isCreator = membership.user === group.created_by;
                    const username = membership.user_details?.username || membership.invited_email || "Unknown";
                    const email = membership.user_details?.email || membership.invited_email || "";

                    return (
                      <tr key={membership.id} className="hover:bg-[#F8FAFC] transition-colors">
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-[#F5F3FF] text-[#4C1D95] font-bold flex items-center justify-center font-mono border border-[#DDD6FE]">
                              {username.slice(0, 2).toUpperCase()}
                            </div>
                            <div>
                              <span className="font-bold text-[#0F172A] block">
                                {username} {isCreator && <span className="text-[#4C1D95] text-[10px] font-mono">(Founding PI)</span>}
                              </span>
                              {email && <span className="text-[11px] text-[#64748B] block">{email}</span>}
                            </div>
                          </div>
                        </td>

                        <td className="px-5 py-4">
                          {isAdmin && !isCreator ? (
                            <select
                              value={membership.role}
                              disabled={updatingRoleFor === membership.id}
                              onChange={(e) => handleRoleChange(membership.id, e.target.value as GroupRole)}
                              className="bg-[#FFFFFF] border border-[#CBD5E1] text-[#0F172A] text-xs rounded-lg px-2.5 py-1.5 focus:border-[#4C1D95] focus:outline-none"
                            >
                              <option value="CONTRIBUTOR">Contributor</option>
                              <option value="LEAD">Lead Investigator</option>
                              <option value="ADMIN">Lab Administrator</option>
                            </select>
                          ) : (
                            <Badge variant={membership.role === "ADMIN" ? "warning" : "primary"} size="sm">
                              {membership.role}
                            </Badge>
                          )}
                        </td>

                        <td className="px-5 py-4">
                          <Badge variant={membership.status === "ACTIVE" ? "success" : "warning"} size="sm">
                            {membership.status_display || membership.status}
                          </Badge>
                        </td>

                        <td className="px-5 py-4 text-[#64748B] font-mono text-[11px]">
                          {membership.joined_at ? new Date(membership.joined_at).toLocaleDateString() : "Pending"}
                        </td>

                        {isAdmin && (
                          <td className="px-5 py-4 text-right">
                            {!isCreator && (
                              <button
                                onClick={() => handleRemoveMember(membership.id, username)}
                                className="text-[#B91C1C] hover:text-[#991B1B] text-xs font-mono px-2 py-1 rounded hover:bg-[#FEF2F2] transition-colors"
                              >
                                Remove
                              </button>
                            )}
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      ) : (
        /* Shared Knowledge Cache Info */
        <Card accentBorder="purple" className="p-8 bg-[#FFFFFF] border border-[#EDE9FE] space-y-4 shadow-xs">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-2xl bg-[#F5F3FF] border border-[#DDD6FE] text-[#4C1D95]">
              <BookOpen className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base font-bold text-[#0F172A]">
                Shared Lab Vector Store & Literature Cache
              </h3>
              <p className="text-xs text-[#475569]">
                Scientific literature and prior-art patents fetched across projects in this lab are indexed in the shared ChromaDB space.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4">
            <div className="p-4 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-1">
              <span className="text-[10px] font-mono text-[#64748B] uppercase font-bold block">
                Federated Databases
              </span>
              <p className="text-xs text-[#334155]">
                OpenAlex, Crossref, Semantic Scholar, Europe PMC, arXiv
              </p>
            </div>
            <div className="p-4 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-1">
              <span className="text-[10px] font-mono text-[#64748B] uppercase font-bold block">
                Vector Indexing
              </span>
              <p className="text-xs text-[#334155]">
                ChromaDB Cosine Embeddings with Automated De-duplication
              </p>
            </div>
            <div className="p-4 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-1">
              <span className="text-[10px] font-mono text-[#64748B] uppercase font-bold block">
                Lineage Tracking
              </span>
              <p className="text-xs text-[#334155]">
                100% Deterministic Evidence Lineage to Hypotheses
              </p>
            </div>
          </div>
        </Card>
      )}

      {/* Invite Modal */}
      {showInviteModal && (
        <InviteMemberModal
          groupId={group.id}
          groupName={group.name}
          isOpen={showInviteModal}
          onClose={() => setShowInviteModal(false)}
          onMemberInvited={() => {
            fetchGroupData();
          }}
        />
      )}
    </div>
  );
}
