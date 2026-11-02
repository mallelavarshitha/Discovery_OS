"use client";

import React from "react";
import {
  ShieldCheck,
  CheckCircle2,
  X,
  Lock,
  Database,
  KeyRound,
  FileText,
  UserCheck,
  Shield,
} from "lucide-react";
import { Button } from "@/components/ui/Button";

interface SecurityPolicyModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAccept?: () => void;
}

export const SECURITY_POLICIES = [
  {
    id: "lockout",
    icon: ShieldCheck,
    title: "Brute-Force & Account Lockout Defense",
    category: "Authentication",
    desc: "Accounts are automatically locked for 15 minutes after 5 consecutive failed login attempts to prevent credential stuffing and brute-force attacks.",
    badge: "5-Attempt Lockout",
  },
  {
    id: "password",
    icon: Lock,
    title: "NIST 800-63B Password Standards",
    category: "Authentication",
    desc: "Passwords must be at least 8 characters long with a combination of uppercase letters, lowercase letters, numeric digits, and special characters.",
    badge: "NIST Compliant",
  },
  {
    id: "isolation",
    icon: Database,
    title: "Strict Data Isolation & Private Workspaces",
    category: "Data Privacy",
    desc: "All researcher research workspaces, uploaded literature, synthesized insights, and personal knowledge graphs are isolated and exclusively accessible to the owner account.",
    badge: "Multi-Tenant Isolation",
  },
  {
    id: "token",
    icon: KeyRound,
    title: "Cryptographic JWT Session Protection",
    category: "Security",
    desc: "Authentication uses signed HMAC-SHA256 JWT tokens with automatic rotation, secure headers, and immediate token invalidation on logout.",
    badge: "HMAC-SHA256 / JWT",
  },
  {
    id: "audit",
    icon: FileText,
    title: "Security Telemetry & Audit Trail",
    category: "Governance",
    desc: "Platform authentication activities, IP addresses, client agents, and authorization events are logged to maintain an immutable compliance trail.",
    badge: "Audit Logging",
  },
  {
    id: "rbac",
    icon: UserCheck,
    title: "Role-Based Access Control (RBAC)",
    category: "Access Control",
    desc: "Fine-grained permission enforcement across roles (Student, Professor, Lab Assistant, Independent Scholar, Journalist, and System Admin) verified at every API boundary.",
    badge: "RBAC Enforced",
  },
];

export function SecurityPolicyModal({
  isOpen,
  onClose,
  onAccept,
}: SecurityPolicyModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1C1917]/50 backdrop-blur-xs">
      <div className="bg-[#FFFFFF] border border-[#E7E5E4] rounded-2xl max-w-xl w-full p-6 shadow-2xl space-y-5 animate-in fade-in zoom-in-95 duration-200 text-[#1C1917] max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#E7E5E4] pb-4 flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-[#F5F5F4] text-[#78350F] border border-[#E7E5E4] shadow-2xs">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-[#1C1917]">
                DiscoveryOS Enterprise Security Policies
              </h3>
              <p className="text-xs text-[#78716C]">
                Platform governance, authentication safeguards & compliance rules
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700 hover:bg-[#F5F5F4] transition-colors cursor-pointer"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Policy List */}
        <div className="space-y-3 overflow-y-auto pr-1.5 flex-1 max-h-[58vh]">
          {SECURITY_POLICIES.map((p) => {
            const IconComponent = p.icon;
            return (
              <div
                key={p.id}
                className="p-3.5 rounded-xl bg-[#F5F5F4]/70 border border-[#E7E5E4] hover:border-[#78350F]/40 hover:bg-[#F5F5F4] transition-all space-y-1.5 group"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <div className="p-1 rounded-md bg-[#FFFFFF] text-[#78350F] border border-[#E7E5E4] group-hover:border-[#78350F]/30">
                      <IconComponent className="w-3.5 h-3.5" />
                    </div>
                    <h4 className="text-xs font-bold text-[#1C1917]">
                      {p.title}
                    </h4>
                  </div>
                  <span className="text-[10px] font-mono font-medium px-2 py-0.5 rounded-md bg-[#FFFFFF] text-[#78350F] border border-[#E7E5E4] flex-shrink-0">
                    {p.badge}
                  </span>
                </div>
                <p className="text-[11px] text-[#78716C] leading-relaxed pl-7">
                  {p.desc}
                </p>
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div className="pt-3 border-t border-[#E7E5E4] flex items-center justify-between flex-shrink-0">
          <div className="flex items-center gap-1.5 text-[11px] text-[#78716C]">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            <span>Fully compliant with ISO 27001 & NIST guidelines</span>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={onClose}>
              Close
            </Button>
            {onAccept && (
              <Button
                variant="primary"
                size="sm"
                onClick={() => {
                  onAccept();
                  onClose();
                }}
              >
                I Agree to Policies
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
