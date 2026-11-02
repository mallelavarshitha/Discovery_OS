"use client";

import React, { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import {
  User as UserIcon,
  ShieldCheck,
  FlaskConical,
  LogOut,
  Settings,
  ChevronDown,
  ArrowLeftRight,
  Check,
  Sparkles,
  RefreshCw,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";

interface AccountOption {
  username: string;
  name: string;
  email: string;
  role: string;
  org: string;
  isAdmin: boolean;
  avatarColor: string;
}

const AVAILABLE_ACCOUNTS: AccountOption[] = [
  {
    username: "varshitha",
    name: "Varshitha Mallela",
    email: "mallelavarshitha4@gmail.com",
    role: "System Administrator & PI",
    org: "Discovery OS Core Lab",
    isAdmin: true,
    avatarColor: "from-[#78350F] to-[#5C3110]",
  },
  {
    username: "chinni",
    name: "Chinni",
    email: "chinni@discoveryos.ai",
    role: "Lead Research Scientist",
    org: "Discovery Lab Network",
    isAdmin: false,
    avatarColor: "from-[#B45309] to-[#78350F]",
  },
  {
    username: "rajasekharan",
    name: "Rajasekharan",
    email: "rajasekharan@discoveryos.ai",
    role: "Associate Professor",
    org: "King's Discovery Institute",
    isAdmin: false,
    avatarColor: "from-[#15803D] to-[#166534]",
  },
];

export interface ProfileDropdownProps {
  variant?: "header" | "sidebar";
  onSelectAction?: () => void;
}

export function ProfileDropdown({ variant = "header", onSelectAction }: ProfileDropdownProps) {
  const { user, logout, switchAccount } = useAuth();
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [switchingUser, setSwitchingUser] = useState<string | null>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const isAdmin = user?.is_staff || user?.is_superuser;
  const currentUsername = user?.username?.toLowerCase() || "";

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

  const handleSwitch = async (targetUsername: string) => {
    if (targetUsername.toLowerCase() === currentUsername) {
      setIsOpen(false);
      return;
    }
    setSwitchingUser(targetUsername);
    try {
      await switchAccount(targetUsername);
      setIsOpen(false);
      if (onSelectAction) onSelectAction();
      router.push("/dashboard");
      router.refresh();
    } catch (err) {
      console.error("Failed to switch account:", err);
    } finally {
      setSwitchingUser(null);
    }
  };

  const handleLogout = async () => {
    setIsOpen(false);
    if (onSelectAction) onSelectAction();
    await logout();
    router.push("/login");
  };

  // Compute initials or icon
  const displayName = user?.first_name
    ? `${user.first_name} ${user.last_name || ""}`.trim()
    : user?.username || "Researcher";
  const initial = user?.first_name ? user.first_name[0].toUpperCase() : user?.username?.[0]?.toUpperCase() || "U";

  return (
    <div className={`relative ${variant === "sidebar" ? "w-full" : ""}`} ref={dropdownRef}>
      {/* Trigger Button: Sidebar vs Header variant */}
      {variant === "sidebar" ? (
        <button
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          className={`w-full p-2.5 rounded-xl border transition-all duration-200 flex items-center justify-between group cursor-pointer text-left ${
            isOpen
              ? "bg-[#EFE8DE] border-[#D8CEBE] shadow-xs"
              : "bg-[#FDFBF7] hover:bg-[#EFE8DE] border-[#E6DED5] hover:border-[#D8CEBE]"
          }`}
          aria-label="User profile and account switcher"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="relative flex-shrink-0">
              <div
                className={`w-8 h-8 rounded-lg flex items-center justify-center font-extrabold text-xs text-white shadow-xs bg-gradient-to-br ${
                  isAdmin
                    ? "from-[#78350F] to-[#5C3110] ring-2 ring-[#78350F]/20"
                    : "from-[#B45309] to-[#78350F] ring-2 ring-[#B45309]/20"
                }`}
              >
                {initial}
              </div>
              <span className="w-2 h-2 rounded-full bg-[#15803D] border-2 border-white absolute -bottom-0.5 -right-0.5" />
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <p className="text-xs font-bold text-[#1C1917] truncate group-hover:text-[#78350F] transition-colors">
                  {displayName}
                </p>
                {isAdmin ? (
                  <span className="text-[9px] font-mono font-bold px-1.5 py-0.2 rounded bg-[#EFE8DE] text-[#78350F] border border-[#D8CEBE]">
                    ADMIN
                  </span>
                ) : (
                  <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-[#FDF8F3] text-[#B45309] border border-[#E6DED5] font-medium">
                    USER
                  </span>
                )}
              </div>
              <p className="text-[10px] text-[#78716C] truncate font-mono">
                {user?.profile?.role || user?.email || "Lead Investigator"}
              </p>
            </div>
          </div>

          <ChevronDown
            className={`w-4 h-4 text-[#A89F91] group-hover:text-[#1C1917] transition-transform duration-200 flex-shrink-0 ml-1 ${
              isOpen ? "rotate-180 text-[#78350F]" : ""
            }`}
          />
        </button>
      ) : (
        <button
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          className={`flex items-center gap-1.5 p-1 rounded-xl border transition-all duration-200 group cursor-pointer ${
            isOpen
              ? "bg-[#EFE8DE] border-[#D8CEBE] shadow-xs"
              : "bg-[#FDFBF7] hover:bg-[#EFE8DE] border-[#E6DED5] hover:border-[#D8CEBE]"
          }`}
          aria-label="Profile and account menu"
          title={`${displayName} (${isAdmin ? "Admin" : "Researcher"})`}
        >
          {/* Compact Avatar with Ring */}
          <div className="relative flex-shrink-0">
            <div
              className={`w-8 h-8 rounded-lg flex items-center justify-center font-extrabold text-xs text-white shadow-xs bg-gradient-to-br ${
                isAdmin
                  ? "from-[#78350F] to-[#5C3110] ring-2 ring-[#78350F]/20"
                  : "from-[#B45309] to-[#78350F] ring-2 ring-[#B45309]/20"
              }`}
            >
              {initial}
            </div>
            {/* Online green dot */}
            <span className="w-2 h-2 rounded-full bg-[#15803D] border-2 border-white absolute -bottom-0.5 -right-0.5" />
          </div>

          <ChevronDown
            className={`w-3.5 h-3.5 text-[#A89F91] group-hover:text-[#1C1917] transition-transform duration-200 mr-1 ${
              isOpen ? "rotate-180 text-[#78350F]" : ""
            }`}
          />
        </button>
      )}

      {/* Flyout Dropdown Menu */}
      {isOpen && (
        <div
          className={`absolute rounded-2xl bg-[#FDFBF7] border border-[#E6DED5] shadow-xl backdrop-blur-2xl z-50 animate-fade-in overflow-hidden ${
            variant === "sidebar"
              ? "bottom-full mb-2.5 left-0 w-80 sm:w-84"
              : "right-0 top-full mt-2 w-80 sm:w-88"
          }`}
        >
          {/* Header Identity Card */}
          <div className="p-4 border-b border-[#E6DED5] bg-[#F5EFEB]">
            <div className="flex items-center gap-3">
              <div
                className={`w-11 h-11 rounded-xl flex items-center justify-center font-black text-sm text-white shadow-sm bg-gradient-to-br ${
                  isAdmin
                    ? "from-[#78350F] to-[#5C3110] ring-2 ring-[#78350F]/20"
                    : "from-[#B45309] to-[#78350F] ring-2 ring-[#B45309]/20"
                }`}
              >
                {initial}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <h4 className="text-sm font-bold text-[#1C1917] truncate">{displayName}</h4>
                  {isAdmin ? (
                    <Badge variant="warning" size="sm">
                      Admin
                    </Badge>
                  ) : (
                    <Badge variant="secondary" size="sm">
                      Researcher
                    </Badge>
                  )}
                </div>
                <p className="text-xs text-[#78716C] truncate">{user?.email}</p>
                <p className="text-[11px] text-[#A89F91] font-mono mt-0.5 truncate">
                  {user?.profile?.role || "Lead Investigator"} • {user?.profile?.organization || "Discovery Lab Network"}
                </p>
              </div>
            </div>
          </div>

          {/* Account Switcher Section */}
          <div className="p-3 border-b border-[#E6DED5]">
            <div className="flex items-center justify-between px-2 py-1 mb-1.5">
              <span className="text-[10px] font-mono uppercase tracking-wider text-[#78716C] font-bold flex items-center gap-1.5">
                <ArrowLeftRight className="w-3.5 h-3.5 text-[#78350F]" />
                <span>Switch Account</span>
              </span>
              <span className="text-[10px] text-[#A89F91] font-mono">
                {switchingUser ? "Switching..." : "Instant RBAC"}
              </span>
            </div>

            <div className="space-y-1.5">
              {AVAILABLE_ACCOUNTS.map((acc) => {
                const isActive = acc.username.toLowerCase() === currentUsername;
                const isThisSwitching = switchingUser === acc.username;

                return (
                  <button
                    key={acc.username}
                    type="button"
                    disabled={isThisSwitching}
                    onClick={() => handleSwitch(acc.username)}
                    className={`w-full text-left p-2.5 rounded-xl border transition-all duration-150 flex items-center justify-between group cursor-pointer ${
                      isActive
                        ? "bg-[#EFE8DE] border-[#D8CEBE] shadow-2xs"
                        : "bg-[#FDFBF7] hover:bg-[#EFE8DE] border-[#E6DED5] hover:border-[#D8CEBE]"
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className={`w-8 h-8 rounded-lg bg-gradient-to-br ${acc.avatarColor} text-white flex items-center justify-center font-bold text-xs flex-shrink-0 shadow-2xs`}
                      >
                        {acc.name[0]}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <p className="text-xs font-semibold text-[#1C1917] truncate group-hover:text-[#78350F] transition-colors">
                            {acc.name}
                          </p>
                          {acc.isAdmin ? (
                            <span className="text-[8px] font-mono px-1 py-0.2 rounded bg-[#EFE8DE] text-[#78350F] border border-[#D8CEBE] font-bold">
                              ADMIN
                            </span>
                          ) : (
                            <span className="text-[8px] font-mono px-1 py-0.2 rounded bg-[#FDF8F3] text-[#B45309] border border-[#E6DED5]">
                              USER
                            </span>
                          )}
                        </div>
                        <p className="text-[10px] text-[#78716C] font-mono truncate">
                          @{acc.username} • {acc.role}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center ml-2 flex-shrink-0">
                      {isThisSwitching ? (
                        <RefreshCw className="w-4 h-4 text-[#78350F] animate-spin" />
                      ) : isActive ? (
                        <div className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#ECFDF5] border border-[#A7F3D0] text-[#065F46] text-[10px] font-mono font-semibold">
                          <Check className="w-3 h-3 text-[#15803D]" />
                          <span>Active</span>
                        </div>
                      ) : (
                        <span className="text-[10px] font-mono text-[#A89F91] group-hover:text-[#78350F] transition-colors font-medium">
                          Switch →
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Quick Nav Links */}
          <div className="p-2 space-y-0.5 border-b border-[#E6DED5] text-xs">
            {isAdmin && (
              <Link
                href="/dashboard/admin"
                onClick={() => {
                  setIsOpen(false);
                  if (onSelectAction) onSelectAction();
                }}
                className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-[#1C1917] hover:bg-[#EFE8DE] hover:text-[#78350F] transition-colors"
              >
                <ShieldCheck className="w-4 h-4 text-[#C2410C]" />
                <span className="font-semibold text-[#78350F]">Admin Governance Portal</span>
              </Link>
            )}

            <Link
              href="/dashboard/settings"
              onClick={() => {
                setIsOpen(false);
                if (onSelectAction) onSelectAction();
              }}
              className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-[#1C1917] hover:bg-[#EFE8DE] hover:text-[#78350F] transition-colors"
            >
              <Settings className="w-4 h-4 text-[#78716C]" />
              <span>Workspace & Profile Settings</span>
            </Link>

            <Link
              href="/dashboard/ideas"
              onClick={() => {
                setIsOpen(false);
                if (onSelectAction) onSelectAction();
              }}
              className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-[#1C1917] hover:bg-[#EFE8DE] hover:text-[#78350F] transition-colors"
            >
              <Sparkles className="w-4 h-4 text-[#D97706]" />
              <span>Formulate New Research Idea</span>
            </Link>
          </div>

          {/* Sign Out Action */}
          <div className="p-2 bg-[#F5EFEB]">
            <button
              type="button"
              onClick={handleLogout}
              className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs text-rose-800 hover:bg-[#FEE2E2] border border-transparent hover:border-rose-300 transition-colors font-semibold cursor-pointer"
            >
              <div className="flex items-center gap-2">
                <LogOut className="w-4 h-4 text-rose-700" />
                <span>Sign Out of DiscoveryOS</span>
              </div>
              <span className="text-[10px] font-mono text-rose-700">End Session</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
