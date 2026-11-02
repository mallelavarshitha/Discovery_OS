"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function AdminRedirectPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace("/dashboard/admin");
  }, [router]);

  return (
    <div className="flex items-center justify-center min-h-screen bg-[#F8FAFC] text-[#0F172A]">
      <div className="text-center space-y-2">
        <div className="w-8 h-8 border-2 border-[#4C1D95] border-t-transparent rounded-full animate-spin mx-auto" />
        <p className="text-xs font-mono text-[#64748B]">Redirecting to Admin Portal...</p>
      </div>
    </div>
  );
}
