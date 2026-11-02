"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Layers, Lock, Mail, User, Building, Briefcase, AlertCircle, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Card, CardContent, CardFooter } from "@/components/ui/Card";
import { useAuth } from "@/contexts/AuthContext";

export default function SignupPage() {
  const router = useRouter();
  const { signup } = useAuth();

  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    username: "",
    email: "",
    password: "",
    role: "Lead Researcher",
    organization: "",
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.username || !formData.email || !formData.password) {
      setError("Please fill in all required fields.");
      return;
    }

    if (formData.password.length < 6) {
      setError("Password must be at least 6 characters long.");
      return;
    }

    setError("");
    setLoading(true);

    try {
      await signup({
        username: formData.username,
        email: formData.email,
        password: formData.password,
        first_name: formData.firstName,
        last_name: formData.lastName,
        role: formData.role,
        organization: formData.organization,
      });
      router.push("/dashboard");
    } catch (err: any) {
      const errorMsg =
        err?.username?.[0] ||
        err?.email?.[0] ||
        err?.password?.[0] ||
        err?.detail ||
        "Registration failed. Please review your information and try again.";
      setError(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex flex-col justify-center items-center p-4 sm:p-6 relative overflow-hidden py-12">
      {/* Background Decorative iris tint */}
      <div className="fixed inset-0 pointer-events-none bg-[radial-gradient(ellipse_70%_50%_at_50%_20%,rgba(76,29,149,0.07),rgba(248,250,252,0))]" />

      <div className="w-full max-w-lg z-10 space-y-6">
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
            Create your Researcher Account
          </h2>
          <p className="text-xs text-[#475569]">
            Join the autonomous multi-discipline scientific intelligence network.
          </p>
        </div>

        {/* Signup Card */}
        <Card className="bg-[#FFFFFF] border border-[#EDE9FE] shadow-lg rounded-2xl">
          <form onSubmit={handleSubmit}>
            <CardContent className="space-y-4 pt-6">
              {error && (
                <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-start gap-2.5">
                  <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5 text-rose-600" />
                  <span>{error}</span>
                </div>
              )}

              {/* Name Row */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Input
                  label="First Name"
                  name="firstName"
                  placeholder="e.g. Marie"
                  value={formData.firstName}
                  onChange={handleChange}
                />
                <Input
                  label="Last Name"
                  name="lastName"
                  placeholder="e.g. Curie"
                  value={formData.lastName}
                  onChange={handleChange}
                />
              </div>

              {/* Username & Email */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Input
                  label="Username *"
                  name="username"
                  placeholder="mcurie"
                  value={formData.username}
                  onChange={handleChange}
                  leftIcon={<User className="w-4 h-4 text-[#64748B]" />}
                  required
                />
                <Input
                  label="Email Address *"
                  name="email"
                  type="email"
                  placeholder="marie@lab.org"
                  value={formData.email}
                  onChange={handleChange}
                  leftIcon={<Mail className="w-4 h-4 text-[#64748B]" />}
                  required
                />
              </div>

              {/* Password */}
              <Input
                label="Password (min 6 characters) *"
                name="password"
                type="password"
                placeholder="••••••••"
                value={formData.password}
                onChange={handleChange}
                leftIcon={<Lock className="w-4 h-4 text-[#64748B]" />}
                required
              />

              {/* Role & Organization */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="w-full space-y-1.5">
                  <label className="block text-xs font-semibold text-[#334155] tracking-wide uppercase">
                    Role / Discipline
                  </label>
                  <select
                    name="role"
                    value={formData.role}
                    onChange={handleChange}
                    className="w-full rounded-lg bg-[#FFFFFF] border border-[#CBD5E1] px-3.5 py-2.5 text-sm text-[#0F172A] focus:outline-none focus:border-[#4C1D95] focus:ring-2 focus:ring-[#4C1D95]/20 transition-colors"
                  >
                    <option value="Lead Researcher">Lead Researcher</option>
                    <option value="Principal Investigator">Principal Investigator</option>
                    <option value="Bioinformatician">Bioinformatician</option>
                    <option value="Data Scientist">Data Scientist</option>
                    <option value="Patent Analyst">Patent Analyst</option>
                    <option value="R&D Director">R&D Director</option>
                  </select>
                </div>

                <Input
                  label="Organization / Institute"
                  name="organization"
                  placeholder="e.g. Broad Institute"
                  value={formData.organization}
                  onChange={handleChange}
                  leftIcon={<Building className="w-4 h-4 text-[#64748B]" />}
                />
              </div>

              <Button
                type="submit"
                variant="glow"
                size="md"
                className="w-full mt-3 font-semibold"
                isLoading={loading}
                rightIcon={<ArrowRight className="w-4 h-4" />}
              >
                Create Researcher Account
              </Button>
            </CardContent>

            <CardFooter className="flex items-center justify-between text-xs text-[#475569] pt-4 border-t border-[#F1F5F9]">
              <span>Already have an account?</span>
              <Link
                href="/login"
                className="font-bold text-[#4C1D95] hover:text-[#3B0764] transition-colors"
              >
                Sign In →
              </Link>
            </CardFooter>
          </form>
        </Card>
      </div>
    </div>
  );
}
