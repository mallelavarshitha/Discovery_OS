"use client";

import React, { useState } from "react";
import { User, Shield, Key, Save, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { useAuth } from "@/contexts/AuthContext";

export default function SettingsPage() {
  const { user } = useAuth();
  const [saved, setSaved] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  return (
    <div className="space-y-6 max-w-3xl animate-fade-in text-[#0F172A]">
      <div className="pb-2 border-b border-[#EDE9FE]">
        <h1 className="text-2xl font-bold text-[#0F172A] tracking-tight">Workspace & Researcher Settings</h1>
        <p className="text-xs sm:text-sm text-[#475569]">
          Manage your researcher profile, computational credentials, and AI model preferences.
        </p>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        <Card accentBorder="purple" className="bg-[#FFFFFF] border border-[#EDE9FE] shadow-xs">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2 text-[#0F172A]">
              <User className="w-5 h-5 text-[#4C1D95]" />
              <span>Researcher Profile</span>
            </CardTitle>
            <CardDescription className="text-[#475569]">Your identity details and organizational affiliation.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input
                label="First Name"
                defaultValue={user?.first_name || "Marie"}
              />
              <Input
                label="Last Name"
                defaultValue={user?.last_name || "Curie"}
              />
            </div>
            <Input
              label="Email Address"
              defaultValue={user?.email || "researcher@discoveryos.ai"}
              type="email"
              disabled
              helperText="Managed by organization SSO"
            />
            <Input
              label="Discipline / Role"
              defaultValue={user?.profile?.role || "Principal Investigator"}
            />
            <Input
              label="Institution / Lab"
              defaultValue={user?.profile?.organization || "Discovery Lab Network"}
            />
          </CardContent>
        </Card>

        <Card accentBorder="purple" className="bg-[#FFFFFF] border border-[#EDE9FE] shadow-xs">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2 text-[#0F172A]">
              <Key className="w-5 h-5 text-[#4C1D95]" />
              <span>External API & Model Credentials</span>
            </CardTitle>
            <CardDescription className="text-[#475569]">Keys for external literature databases and high-performance compute clusters.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Input
              label="NCBI / PubMed API Key"
              placeholder="••••••••••••••••••••••••"
              type="password"
            />
            <Input
              label="Semantic Scholar API Key"
              placeholder="••••••••••••••••••••••••"
              type="password"
            />
          </CardContent>
        </Card>

        <div className="flex items-center justify-between">
          {saved ? (
            <span className="text-xs text-[#047857] flex items-center gap-1.5 font-bold">
              <CheckCircle2 className="w-4 h-4 text-[#059669]" /> Preferences saved successfully
            </span>
          ) : (
            <span />
          )}
          <Button variant="glow" size="md" type="submit" leftIcon={<Save className="w-4 h-4" />}>
            Save Preferences
          </Button>
        </div>
      </form>
    </div>
  );
}
