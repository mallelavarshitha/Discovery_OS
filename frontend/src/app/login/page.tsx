"use client";

import React, { useState, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Layers, Lock, Mail, User, AlertCircle, ArrowRight, Sparkles, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Card, CardContent, CardFooter } from "@/components/ui/Card";
import { useAuth } from "@/contexts/AuthContext";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextUrl = searchParams.get("next") || "/dashboard";

  const { login } = useAuth();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!identifier || !password) {
      setError("Please fill in all fields.");
      return;
    }

    setError("");
    setLoading(true);

    try {
      await login(identifier, password);
      router.push(nextUrl);
    } catch (err: any) {
      const errorDetail =
        err?.non_field_errors?.[0] ||
        err?.detail ||
        err?.error ||
        "Invalid username/email or password. Please try again.";
      setError(errorDetail);
    } finally {
      setLoading(false);
    }
  };

  const handleQuickFill = () => {
    setIdentifier("test_researcher");
    setPassword("StrongPassword123!");
    setError("");
  };

  return (
    <Card className="bg-[#FFFFFF] border border-[#EDE9FE] shadow-lg rounded-2xl">
      <form onSubmit={handleSubmit}>
        <CardContent className="space-y-4 pt-6">
          {error && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5 text-rose-600" />
              <span>{error}</span>
            </div>
          )}

          <Input
            label="Username or Email"
            placeholder="name@organization.com or username"
            type="text"
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            leftIcon={<User className="w-4 h-4 text-[#64748B]" />}
            required
          />

          <Input
            label="Password"
            placeholder="••••••••"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            leftIcon={<Lock className="w-4 h-4 text-[#64748B]" />}
            required
          />

          <Button
            type="submit"
            variant="glow"
            size="md"
            className="w-full mt-2 font-semibold"
            isLoading={loading}
            rightIcon={<ArrowRight className="w-4 h-4" />}
          >
            Sign In to DiscoveryOS
          </Button>

          {/* Quick Fill for Demo/Testing */}
          <div className="pt-2">
            <button
              type="button"
              onClick={handleQuickFill}
              className="w-full py-2 px-3 rounded-lg border border-dashed border-[#DDD6FE] hover:border-[#4C1D95] bg-[#F5F3FF] hover:bg-[#EDE9FE] text-[11px] font-mono text-[#3B0764] flex items-center justify-center gap-1.5 transition-colors font-medium"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#4C1D95]" />
              <span>Auto-fill Demo Researcher Credentials</span>
            </button>
          </div>
        </CardContent>

        <CardFooter className="flex items-center justify-between text-xs text-[#475569] pt-4 border-t border-[#F1F5F9]">
          <span>Don't have an account?</span>
          <Link
            href="/signup"
            className="font-bold text-[#4C1D95] hover:text-[#3B0764] transition-colors"
          >
            Create Account →
          </Link>
        </CardFooter>
      </form>
    </Card>
  );
}

export default function LoginPage() {
  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex flex-col justify-center items-center p-4 sm:p-6 relative overflow-hidden">
      {/* Background Decorative subtle iris glow */}
      <div className="fixed inset-0 pointer-events-none bg-[radial-gradient(ellipse_70%_50%_at_50%_20%,rgba(76,29,149,0.07),rgba(248,250,252,0))]" />

      <div className="w-full max-w-md z-10 space-y-6">
        {/* Brand Header */}
        <div className="text-center space-y-2">
          <Link href="/" className="inline-flex items-center gap-2.5 group">
            <div className="p-2.5 rounded-xl bg-[#F5F3FF] text-[#4C1D95] border border-[#DDD6FE] group-hover:border-[#4C1D95] shadow-xs transition-all">
              <Layers className="w-6 h-6" />
            </div>
            <span className="text-2xl font-black tracking-tight text-[#1E1B4B]">
              Discovery<span className="text-[#4C1D95]">OS</span>
            </span>
          </Link>
          <h2 className="text-xl font-bold text-[#0F172A] tracking-tight">
            Welcome back, Researcher
          </h2>
          <p className="text-xs text-[#475569]">
            Sign in to access your intelligence workspaces and hypothesis engine.
          </p>
        </div>

        <Suspense
          fallback={
            <div className="p-8 rounded-xl bg-[#FFFFFF] border border-[#EDE9FE] shadow-sm flex justify-center text-[#64748B]">
              <Loader2 className="w-6 h-6 animate-spin text-[#4C1D95]" />
            </div>
          }
        >
          <LoginForm />
        </Suspense>
      </div>
    </div>
  );
}
