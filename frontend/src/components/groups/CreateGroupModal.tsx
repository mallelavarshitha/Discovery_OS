"use client";

import React, { useState } from "react";
import { Users, X, Building, BookOpen, Sparkles, Plus, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { fetchApi } from "@/lib/api";
import { ResearchGroup, CreateGroupPayload } from "@/types/group";
import { useToast } from "@/components/common/Toast";

interface CreateGroupModalProps {
  isOpen: boolean;
  onClose: () => void;
  onGroupCreated: (group: ResearchGroup) => void;
}

export function CreateGroupModal({ isOpen, onClose, onGroupCreated }: CreateGroupModalProps) {
  const toast = useToast();
  const [name, setName] = useState("");
  const [institution, setInstitution] = useState("");
  const [department, setDepartment] = useState("");
  const [description, setDescription] = useState("");
  const [domainInput, setDomainInput] = useState("");
  const [domains, setDomains] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  if (!isOpen) return null;

  const handleAddDomain = () => {
    const trimmed = domainInput.trim();
    if (trimmed && !domains.includes(trimmed)) {
      setDomains([...domains, trimmed]);
      setDomainInput("");
    }
  };

  const handleRemoveDomain = (toRemove: string) => {
    setDomains(domains.filter((d) => d !== toRemove));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError("Group name is required.");
      return;
    }

    setSubmitting(true);
    setError("");
    try {
      const payload: CreateGroupPayload = {
        name: name.trim(),
        institution: institution.trim(),
        department: department.trim(),
        description: description.trim(),
        research_domains: domains,
      };

      const newGroup = await fetchApi<ResearchGroup>("/api/groups/", {
        method: "POST",
        body: JSON.stringify(payload),
      });

      toast.success("Research Group Created", `"${newGroup.name}" workspace is now active.`);
      onGroupCreated(newGroup);
      onClose();
    } catch (err: any) {
      setError(err?.detail || err?.message || "Failed to create research group.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs animate-fade-in overflow-y-auto">
      <Card className="max-w-lg w-full p-6 bg-[#FFFFFF] border border-[#EDE9FE] shadow-2xl my-8 space-y-5">
        {/* Header */}
        <div className="flex items-start justify-between pb-3 border-b border-[#EDE9FE]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#EDE9FE] border border-[#DDD6FE] text-[#4C1D95] flex items-center justify-center shrink-0">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-[#0F172A] tracking-tight">
                Create Research Group
              </h3>
              <p className="text-xs text-[#475569]">
                Establish a collaborative lab workspace with shared literature, gaps, and hypotheses.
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
          {/* Group Name */}
          <div className="space-y-1">
            <label className="text-xs font-semibold text-[#1E293B]">
              Group / Lab Name <span className="text-[#DC2626]">*</span>
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Stanford Neuro-Genomics Lab"
              className="w-full bg-[#FFFFFF] border border-[#CBD5E1] focus:border-[#4C1D95] text-[#0F172A] text-xs rounded-xl px-3.5 py-2.5 focus:outline-none placeholder:text-[#94A3B8]"
            />
          </div>

          {/* Institution & Department */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#1E293B] flex items-center gap-1">
                <Building className="w-3.5 h-3.5 text-[#64748B]" />
                Institution / University
              </label>
              <input
                type="text"
                value={institution}
                onChange={(e) => setInstitution(e.target.value)}
                placeholder="e.g., Stanford University"
                className="w-full bg-[#FFFFFF] border border-[#CBD5E1] focus:border-[#4C1D95] text-[#0F172A] text-xs rounded-xl px-3.5 py-2.5 focus:outline-none placeholder:text-[#94A3B8]"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#1E293B]">
                Department / Division
              </label>
              <input
                type="text"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                placeholder="e.g., Dept. of Bioengineering"
                className="w-full bg-[#FFFFFF] border border-[#CBD5E1] focus:border-[#4C1D95] text-[#0F172A] text-xs rounded-xl px-3.5 py-2.5 focus:outline-none placeholder:text-[#94A3B8]"
              />
            </div>
          </div>

          {/* Description */}
          <div className="space-y-1">
            <label className="text-xs font-semibold text-[#1E293B]">
              Lab Mission & Research Focus
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the research scope, primary therapeutic goals, or assay methodologies..."
              className="w-full bg-[#FFFFFF] border border-[#CBD5E1] focus:border-[#4C1D95] text-[#0F172A] text-xs rounded-xl p-3 focus:outline-none placeholder:text-[#94A3B8]"
            />
          </div>

          {/* Research Domains Tags */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[#1E293B]">
              Domain Tags (Optional)
            </label>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={domainInput}
                onChange={(e) => setDomainInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleAddDomain();
                  }
                }}
                placeholder="e.g., Oncology, CRISPR, Nanobodies"
                className="flex-1 bg-[#FFFFFF] border border-[#CBD5E1] focus:border-[#4C1D95] text-[#0F172A] text-xs rounded-xl px-3.5 py-2 focus:outline-none placeholder:text-[#94A3B8]"
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleAddDomain}
                leftIcon={<Plus className="w-3.5 h-3.5" />}
              >
                Add
              </Button>
            </div>

            {domains.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {domains.map((dom) => (
                  <span
                    key={dom}
                    className="inline-flex items-center gap-1 text-[11px] font-mono px-2.5 py-0.5 rounded-lg bg-[#F5F3FF] border border-[#DDD6FE] text-[#4C1D95]"
                  >
                    {dom}
                    <button
                      type="button"
                      onClick={() => handleRemoveDomain(dom)}
                      className="hover:text-[#2E1065] font-bold ml-1"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            )}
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
              leftIcon={<Sparkles className="w-3.5 h-3.5 text-white" />}
            >
              Establish Group Workspace
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
