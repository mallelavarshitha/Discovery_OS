"use client";

import React, { useState } from "react";
import { UserPlus, X, Shield, Send, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { fetchApi } from "@/lib/api";
import { GroupRole, GroupMembership } from "@/types/group";
import { useToast } from "@/components/common/Toast";

interface InviteMemberModalProps {
  groupId: string;
  groupName: string;
  isOpen: boolean;
  onClose: () => void;
  onMemberInvited: (membership: GroupMembership) => void;
}

const ROLES: { key: GroupRole; label: string; desc: string }[] = [
  {
    key: "LEAD",
    label: "Lead Researcher",
    desc: "Can launch multi-agent discovery pipelines, edit protocols, and advance workflow stages.",
  },
  {
    key: "CONTRIBUTOR",
    label: "Contributor / Analyst",
    desc: "Can add papers, review hypotheses, and submit stage feedback.",
  },
  {
    key: "VIEWER",
    label: "Viewer / Reviewer",
    desc: "Read-only access to knowledge graphs, hypotheses, and exported PDF dossiers.",
  },
  {
    key: "ADMIN",
    label: "Group Admin / Co-PI",
    desc: "Full administrative control over group settings and member permissions.",
  },
];

export function InviteMemberModal({
  groupId,
  groupName,
  isOpen,
  onClose,
  onMemberInvited,
}: InviteMemberModalProps) {
  const toast = useToast();
  const [identifier, setIdentifier] = useState("");
  const [role, setRole] = useState<GroupRole>("CONTRIBUTOR");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!identifier.trim()) {
      setError("Please provide a username or email address.");
      return;
    }

    setSubmitting(true);
    setError("");
    try {
      const res = await fetchApi<{ message: string; membership: GroupMembership }>(
        `/api/groups/${groupId}/invite/`,
        {
          method: "POST",
          body: JSON.stringify({
            identifier: identifier.trim(),
            role,
          }),
        }
      );

      toast.success("Researcher Added", res.message || `Invitation sent to ${identifier}.`);
      onMemberInvited(res.membership);
      onClose();
    } catch (err: any) {
      setError(err?.detail || err?.message || "Failed to invite researcher.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs animate-fade-in overflow-y-auto">
      <Card className="max-w-md w-full p-6 bg-[#FFFFFF] border border-[#EDE9FE] shadow-2xl my-8 space-y-5">
        {/* Header */}
        <div className="flex items-start justify-between pb-3 border-b border-[#EDE9FE]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#EDE9FE] border border-[#DDD6FE] text-[#4C1D95] flex items-center justify-center shrink-0">
              <UserPlus className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-[#0F172A] tracking-tight">
                Invite Researcher to Lab
              </h3>
              <p className="text-xs text-[#475569] truncate max-w-[260px]">
                {groupName}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl hover:bg-[#F1F5F9] text-[#64748B] hover:text-[#0F172A] transition-colors focus:outline-none"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-[#991B1B] text-xs font-medium">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Username or Email Input */}
          <div className="space-y-1">
            <label className="text-xs font-semibold text-[#1E293B]">
              Researcher Username or Email <span className="text-[#DC2626]">*</span>
            </label>
            <input
              type="text"
              required
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="e.g. scientist_alex or alex@stanford.edu"
              className="w-full bg-[#FFFFFF] border border-[#CBD5E1] focus:border-[#4C1D95] text-[#0F172A] text-xs rounded-xl px-3.5 py-2.5 focus:outline-none placeholder:text-[#94A3B8]"
            />
          </div>

          {/* Role Selection */}
          <div className="space-y-2">
            <label className="text-xs font-semibold text-[#1E293B] flex items-center gap-1.5">
              <Shield className="w-3.5 h-3.5 text-[#4C1D95]" />
              Assigned Lab Role
            </label>
            <div className="space-y-2">
              {ROLES.map((r) => (
                <label
                  key={r.key}
                  className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition-all ${
                    role === r.key
                      ? "bg-[#F5F3FF] border-[#4C1D95] ring-1 ring-[#4C1D95]/20"
                      : "bg-[#FFFFFF] border-[#E2E8F0] hover:border-[#CBD5E1]"
                  }`}
                >
                  <input
                    type="radio"
                    name="group_role"
                    value={r.key}
                    checked={role === r.key}
                    onChange={() => setRole(r.key)}
                    className="mt-1 accent-[#4C1D95]"
                  />
                  <div>
                    <span className="text-xs font-bold text-[#0F172A] block">
                      {r.label}
                    </span>
                    <span className="text-[11px] text-[#475569] leading-tight block mt-0.5">
                      {r.desc}
                    </span>
                  </div>
                </label>
              ))}
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[#EDE9FE]">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onClose}
              disabled={submitting}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              isLoading={submitting}
              leftIcon={<Send className="w-3.5 h-3.5 text-white" />}
            >
              Send Lab Invite
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
