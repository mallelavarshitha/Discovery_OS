"use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import {
  Users,
  Plus,
  Building,
  BookOpen,
  Sparkles,
  ShieldCheck,
  ChevronRight,
  FolderKanban,
  Award,
  Search,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { fetchApi } from "@/lib/api";
import { ResearchGroup } from "@/types/group";
import { CreateGroupModal } from "@/components/groups/CreateGroupModal";
import { EmptyState } from "@/components/common/EmptyState";
import { SkeletonCard } from "@/components/common/Skeleton";
import { useToast } from "@/components/common/Toast";

export default function GroupsPage() {
  const [groups, setGroups] = useState<ResearchGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [showCreateModal, setShowCreateModal] = useState(false);
  const toast = useToast();

  const fetchGroups = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchApi<any>("/api/groups/");
      setGroups(Array.isArray(data) ? data : (data?.results || []));
    } catch (err: any) {
      console.error("Failed to load research groups", err);
      toast.error("Failed to load groups", err?.detail || "Could not fetch research groups.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchGroups();
  }, [fetchGroups]);

  const filteredGroups = groups.filter((g) => {
    const q = searchQuery.toLowerCase();
    return (
      g.name.toLowerCase().includes(q) ||
      g.institution?.toLowerCase().includes(q) ||
      g.department?.toLowerCase().includes(q) ||
      g.description?.toLowerCase().includes(q)
    );
  });

  const getRoleBadgeVariant = (role: string | null) => {
    switch (role) {
      case "ADMIN":
        return "warning";
      case "LEAD":
        return "primary";
      case "CONTRIBUTOR":
        return "success";
      default:
        return "default";
    }
  };

  return (
    <div className="space-y-6 animate-fade-in text-[#0F172A]">
      {/* Top Page Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-[#EDE9FE]">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-[#F5F3FF] text-[#4C1D95] border border-[#DDD6FE]">
              <Users className="w-4 h-4" />
            </div>
            <span className="text-xs font-mono uppercase tracking-wider text-[#64748B] font-semibold">
              Collaborative Labs
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#0F172A] tracking-tight">
            Research Groups & Labs
          </h1>
          <p className="text-xs text-[#475569]">
            Collaborate on shared discovery workflows, synchronized literature stores, and multi-agent hypotheses.
          </p>
        </div>

        <Button
          variant="glow"
          size="md"
          onClick={() => setShowCreateModal(true)}
          leftIcon={<Plus className="w-4 h-4" />}
        >
          Create Research Group
        </Button>
      </div>

      {/* Search & Filter Bar */}
      {groups.length > 0 && (
        <div className="flex items-center gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search groups by name, institution, or domain..."
              className="w-full bg-[#FFFFFF] border border-[#CBD5E1] focus:border-[#4C1D95] text-[#0F172A] text-xs rounded-xl pl-9 pr-3.5 py-2.5 focus:outline-none placeholder:text-[#94A3B8] shadow-xs transition-colors"
            />
          </div>
          <span className="text-xs font-mono text-[#64748B]">
            {filteredGroups.length} of {groups.length} Lab{groups.length === 1 ? "" : "s"}
          </span>
        </div>
      )}

      {/* Loading Skeleton */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : filteredGroups.length > 0 ? (
        /* Groups Grid */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredGroups.map((group) => (
            <Card
              key={group.id}
              accentBorder="purple"
              className="p-5 bg-[#FFFFFF] border border-[#EDE9FE] flex flex-col justify-between hover:border-[#4C1D95]/50 transition-all shadow-xs group"
            >
              <div className="space-y-3">
                {/* Header with Role Badge */}
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-0.5">
                    <h3 className="text-base font-bold text-[#0F172A] group-hover:text-[#4C1D95] transition-colors line-clamp-1">
                      {group.name}
                    </h3>
                    {(group.institution || group.department) && (
                      <div className="flex items-center gap-1.5 text-xs text-[#64748B]">
                        <Building className="w-3.5 h-3.5 text-[#94A3B8] shrink-0" />
                        <span className="truncate">
                          {[group.institution, group.department].filter(Boolean).join(" • ")}
                        </span>
                      </div>
                    )}
                  </div>

                  {group.current_user_role && (
                    <Badge variant={getRoleBadgeVariant(group.current_user_role)} size="sm">
                      {group.current_user_role}
                    </Badge>
                  )}
                </div>

                {/* Description */}
                <p className="text-xs text-[#475569] line-clamp-2 leading-relaxed">
                  {group.description || "Collaborative scientific workspace for shared discovery."}
                </p>

                {/* Domain Badges */}
                {group.research_domains && group.research_domains.length > 0 && (
                  <div className="flex flex-wrap gap-1 pt-1">
                    {group.research_domains.slice(0, 3).map((dom) => (
                      <span
                        key={dom}
                        className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-[#F1F5F9] border border-[#CBD5E1] text-[#334155] font-medium"
                      >
                        {dom}
                      </span>
                    ))}
                    {group.research_domains.length > 3 && (
                      <span className="text-[10px] font-mono text-[#64748B] px-1 py-0.5">
                        +{group.research_domains.length - 3}
                      </span>
                    )}
                  </div>
                )}
              </div>

              {/* Footer Stats & Open Button */}
              <div className="pt-4 mt-4 border-t border-[#F1F5F9] flex items-center justify-between">
                <div className="flex items-center gap-3 text-xs font-mono text-[#64748B]">
                  <span className="flex items-center gap-1">
                    <Users className="w-3.5 h-3.5 text-[#4C1D95]" />
                    <strong className="text-[#0F172A]">{group.member_count || 1}</strong>
                  </span>
                  <span>•</span>
                  <span className="flex items-center gap-1">
                    <FolderKanban className="w-3.5 h-3.5 text-[#059669]" />
                    <strong className="text-[#0F172A]">{group.project_count || 0}</strong>
                  </span>
                </div>

                <Link href={`/dashboard/groups/${group.id}`}>
                  <Button
                    variant="outline"
                    size="sm"
                    rightIcon={<ChevronRight className="w-3.5 h-3.5" />}
                  >
                    View Lab
                  </Button>
                </Link>
              </div>
            </Card>
          ))}
        </div>
      ) : (
        /* Empty State */
        <EmptyState
          icon={Users}
          title={searchQuery ? "No Matching Groups Found" : "No Research Groups Yet"}
          description={
            searchQuery
              ? `No research groups matched your search "${searchQuery}".`
              : "Form a collaborative research group to share literature indexing, coordinate multi-agent gap reasoning, and co-author assay protocols."
          }
          actionText="Create Research Group"
          onAction={() => setShowCreateModal(true)}
        />
      )}

      {/* Create Group Modal */}
      <CreateGroupModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onGroupCreated={(newGroup) => {
          setGroups((prev) => [newGroup, ...prev]);
        }}
      />
    </div>
  );
}
