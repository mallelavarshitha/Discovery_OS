"use client";

import React, { useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { Loader2 } from "lucide-react";

export function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      const redirectUrl = encodeURIComponent(pathname || "/dashboard");
      router.push(`/login?next=${redirectUrl}`);
    }
  }, [isAuthenticated, isLoading, router, pathname]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex flex-col items-center justify-center space-y-4">
        <div className="relative">
          <div className="w-12 h-12 rounded-full border-2 border-[#EDE9FE] border-t-[#4C1D95] animate-spin" />
          <div className="absolute inset-0 flex items-center justify-center text-[#4C1D95]">
            <Loader2 className="w-5 h-5 animate-spin" />
          </div>
        </div>
        <p className="text-xs text-[#475569] font-mono tracking-wider uppercase font-semibold animate-pulse">
          Authenticating DiscoveryOS Session...
        </p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  return <>{children}</>;
}
