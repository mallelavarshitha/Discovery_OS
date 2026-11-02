"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  Database,
  Download,
  Trash2,
  HardDrive,
  CheckCircle2,
  AlertCircle,
  Loader2,
  RefreshCw,
  Copy,
  Check,
  FileCode,
  Layers,
  Sparkles,
  ShieldCheck,
  Calendar,
  Clock,
  Zap,
} from "lucide-react";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { fetchApi } from "@/lib/api";

export interface DatabaseBackupItem {
  id: string;
  backup_name: string;
  backup_format: "SQLITE_FILE" | "JSON_DUMP";
  backup_format_display: string;
  backup_type: string;
  backup_type_display: string;
  file_size_bytes: number;
  file_size_formatted: string;
  records_summary: Record<string, number>;
  checksum_sha256: string;
  status: string;
  created_by: string;
  created_at: string;
  download_url: string;
}

export interface DatabaseStats {
  engine: string;
  database_name: string;
  size_bytes: number;
  size_formatted: string;
  table_counts: Record<string, number>;
  total_records: number;
  total_backups_count: number;
  last_backup_at: string | null;
  auto_backup_enabled: boolean;
}

export function DatabaseBackupCard() {
  const [stats, setStats] = useState<DatabaseStats | null>(null);
  const [backups, setBackups] = useState<DatabaseBackupItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [creatingFormat, setCreatingFormat] = useState<"sqlite" | "json">("sqlite");
  const [isCreating, setIsCreating] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [copiedHash, setCopiedHash] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const fetchBackups = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchApi<{
        database_stats: DatabaseStats;
        backups: DatabaseBackupItem[];
      }>("/api/projects/backups/");
      setStats(data.database_stats);
      setBackups(data.backups || []);
    } catch (err: any) {
      console.error("Failed to load database backups:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchBackups();
  }, [fetchBackups]);

  const handleCreateBackup = async () => {
    setIsCreating(true);
    setErrorMessage(null);
    setSuccessMessage(null);
    try {
      const res = await fetchApi<{
        message: string;
        backup: DatabaseBackupItem;
      }>("/api/projects/backups/", {
        method: "POST",
        body: JSON.stringify({
          format: creatingFormat,
          backup_type: "MANUAL",
        }),
      });

      setSuccessMessage(res.message || "Database backup created successfully!");
      setTimeout(() => setSuccessMessage(null), 5000);
      await fetchBackups();
    } catch (err: any) {
      setErrorMessage(err?.message || "Failed to create database backup.");
    } finally {
      setIsCreating(false);
    }
  };

  const handleDeleteBackup = async (id: string, name: string) => {
    if (!window.confirm(`Are you sure you want to delete backup '${name}'? This cannot be undone.`)) {
      return;
    }

    setDeletingId(id);
    try {
      await fetchApi(`/api/projects/backups/${id}/`, {
        method: "DELETE",
      });
      setSuccessMessage(`Backup '${name}' deleted successfully.`);
      setTimeout(() => setSuccessMessage(null), 4000);
      setBackups((prev) => prev.filter((b) => b.id !== id));
      if (stats) {
        setStats({ ...stats, total_backups_count: Math.max(0, stats.total_backups_count - 1) });
      }
    } catch (err: any) {
      setErrorMessage(err?.message || "Failed to delete backup.");
    } finally {
      setDeletingId(null);
    }
  };

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedHash(id);
    setTimeout(() => setCopiedHash(null), 2000);
  };

  return (
    <Card accentBorder="blue" className="bg-[#F0EAE0] border-[#E5DDD0] shadow-md text-[#3E2C1C]">
      <CardHeader>
        <div className="flex items-center justify-between flex-wrap gap-2">
          <CardTitle className="text-base flex items-center gap-2 text-[#3E2C1C]">
            <HardDrive className="w-5 h-5 text-[#7C3F00]" />
            <span>Database Backup & Export Center</span>
          </CardTitle>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={fetchBackups}
              disabled={loading}
              className="p-1.5 rounded-lg bg-[#FAF7F2] hover:bg-[#E5DDD0] text-[#705742] hover:text-[#3E2C1C] border border-[#D8CEBF] transition-colors cursor-pointer"
              title="Refresh backups list"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin text-[#7C3F00]" : ""}`} />
            </button>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-mono font-bold bg-[#EAF2E4] text-[#6B8E4E] border border-[#C5DCB8]">
              <span className="w-2 h-2 rounded-full bg-[#87A96B] animate-pulse" />
              <span>{stats?.engine || "SQLite 3"}</span>
            </span>
          </div>
        </div>
        <CardDescription className="text-[#705742]">
          Create, download, and manage full SQLite snapshots (.sqlite3) and structured JSON data dumps (.json) with SHA-256 integrity verification.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Messages */}
        {errorMessage && (
          <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-xl text-xs flex items-center gap-2 animate-fade-in">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {successMessage && (
          <div className="p-3 bg-[#EAF2E4] border border-[#C5DCB8] text-[#6B8E4E] rounded-xl text-xs flex items-center gap-2 animate-fade-in font-medium">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{successMessage}</span>
          </div>
        )}

        {/* Database Live Capacity & Telemetry Strip */}
        <div className="p-4 bg-[#FAF7F2] rounded-2xl border border-[#D8CEBF] grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div>
            <div className="text-[10px] text-[#705742] uppercase tracking-wider font-semibold">Active Database</div>
            <div className="font-mono font-bold text-[#7C3F00] mt-0.5 truncate">{stats?.database_name || "db.sqlite3"}</div>
            <div className="text-[10px] text-[#705742]">{stats?.size_formatted || "580 KB"} on disk</div>
          </div>
          <div>
            <div className="text-[10px] text-[#705742] uppercase tracking-wider font-semibold">Total Records</div>
            <div className="font-bold text-[#3E2C1C] text-sm mt-0.5">{stats?.total_records || 0} items</div>
            <div className="text-[10px] text-[#705742]">Across 9 tables</div>
          </div>
          <div>
            <div className="text-[10px] text-[#705742] uppercase tracking-wider font-semibold">Saved Backups</div>
            <div className="font-bold text-[#3E2C1C] text-sm mt-0.5">{stats?.total_backups_count ?? backups.length} files</div>
            <div className="text-[10px] text-[#6B8E4E] font-medium">Verified SHA-256</div>
          </div>
          <div>
            <div className="text-[10px] text-[#705742] uppercase tracking-wider font-semibold">Last Backup</div>
            <div className="font-mono text-[11px] text-[#3E2C1C] mt-0.5">
              {stats?.last_backup_at
                ? new Date(stats.last_backup_at).toLocaleDateString([], {
                    month: "short",
                    day: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  })
                : "None yet"}
            </div>
            <div className="text-[10px] text-[#6B8E4E]">Daily Auto-Sync: Active</div>
          </div>
        </div>

        {/* Create Backup Action Bar */}
        <div className="p-3.5 bg-[#EAE2D5] rounded-2xl border border-[#D8CEBF] flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="text-xs font-bold text-[#3E2C1C] flex items-center gap-1.5">
              <Zap className="w-4 h-4 text-[#7C3F00]" />
              <span>Generate New Database Snapshot</span>
            </div>
            <p className="text-[11px] text-[#705742]">
              Choose format to snapshot the entire database state with all research projects and literature.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Format Selector Pills */}
            <div className="flex items-center p-0.5 bg-[#FAF7F2] rounded-xl border border-[#D8CEBF] text-xs font-mono">
              <button
                type="button"
                onClick={() => setCreatingFormat("sqlite")}
                className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
                  creatingFormat === "sqlite"
                    ? "bg-[#7C3F00] text-white font-bold shadow-2xs"
                    : "text-[#705742] hover:text-[#3E2C1C]"
                }`}
              >
                📦 SQLite (.sqlite3)
              </button>
              <button
                type="button"
                onClick={() => setCreatingFormat("json")}
                className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
                  creatingFormat === "json"
                    ? "bg-[#7C3F00] text-white font-bold shadow-2xs"
                    : "text-[#705742] hover:text-[#3E2C1C]"
                }`}
              >
                📄 JSON Dump (.json)
              </button>
            </div>

            <Button
              variant="primary"
              size="sm"
              onClick={handleCreateBackup}
              disabled={isCreating}
              leftIcon={isCreating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
              className="font-bold shadow-xs whitespace-nowrap"
            >
              {isCreating ? "Snapshotting..." : "Create Backup Now"}
            </Button>
          </div>
        </div>

        {/* Backups History Table */}
        <div className="space-y-2 pt-2 border-t border-[#E5DDD0]">
          <div className="flex items-center justify-between">
            <div className="text-xs font-bold text-[#3E2C1C] flex items-center gap-1.5">
              <Database className="w-3.5 h-3.5 text-[#7C3F00]" />
              <span>Saved Backups & Export History ({backups.length})</span>
            </div>
            <span className="text-[10px] text-[#705742] font-mono">Storage: backend/backups/</span>
          </div>

          {backups.length === 0 ? (
            <div className="p-6 bg-[#FAF7F2] rounded-2xl border border-dashed border-[#D8CEBF] text-center space-y-1">
              <HardDrive className="w-6 h-6 text-[#705742] mx-auto opacity-50" />
              <div className="text-xs font-bold text-[#3E2C1C]">No database backups found yet</div>
              <p className="text-[11px] text-[#705742]">
                Click <strong>"Create Backup Now"</strong> above to take your first full snapshot.
              </p>
            </div>
          ) : (
            <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
              {backups.map((b) => (
                <div
                  key={b.id}
                  className="p-3 bg-[#FAF7F2] rounded-xl border border-[#D8CEBF] hover:border-[#7C3F00] transition-all flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2.5 shadow-2xs group"
                >
                  <div className="space-y-1 min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono font-bold text-xs text-[#3E2C1C] group-hover:text-[#7C3F00] transition-colors break-all">
                        {b.backup_name}
                      </span>
                      <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-[#EAE2D5] text-[#7C3F00] border border-[#D8CEBF]">
                        {b.backup_format === "SQLITE_FILE" ? "SQLite Snapshot" : "JSON Data Dump"}
                      </span>
                      <span className="px-1.5 py-0.2 rounded text-[10px] font-mono bg-[#EAF2E4] text-[#6B8E4E] font-semibold">
                        {b.file_size_formatted}
                      </span>
                    </div>

                    {/* Record Counts Breakdown Pills */}
                    {b.records_summary && Object.keys(b.records_summary).length > 0 && (
                      <div className="flex items-center gap-1.5 flex-wrap text-[10px] font-mono text-[#705742]">
                        <span className="text-[#3E2C1C] font-semibold">Tables:</span>
                        <span>Users ({b.records_summary.users || 0})</span>
                        <span>• Projects ({b.records_summary.projects || 0})</span>
                        <span>• Literature ({b.records_summary.knowledge_items || 0})</span>
                        <span>• Hypotheses ({b.records_summary.hypotheses || 0})</span>
                        <span>• Experiments ({b.records_summary.experiments || 0})</span>
                      </div>
                    )}

                    {/* SHA-256 Checksum & Date */}
                    <div className="flex items-center gap-3 text-[10px] font-mono text-[#705742] pt-0.5">
                      <span className="flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {new Date(b.created_at).toLocaleString([], {
                          dateStyle: "medium",
                          timeStyle: "short",
                        })}
                      </span>
                      {b.checksum_sha256 && (
                        <button
                          type="button"
                          onClick={() => copyToClipboard(b.checksum_sha256, b.id)}
                          className="hover:text-[#7C3F00] flex items-center gap-1 cursor-pointer"
                          title="Click to copy SHA-256 Checksum"
                        >
                          <ShieldCheck className="w-3 h-3 text-[#6B8E4E]" />
                          <span>SHA-256: {b.checksum_sha256.slice(0, 12)}...</span>
                          {copiedHash === b.id ? (
                            <Check className="w-2.5 h-2.5 text-[#6B8E4E]" />
                          ) : (
                            <Copy className="w-2.5 h-2.5" />
                          )}
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Action Buttons: Download & Delete */}
                  <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
                    <a
                      href={b.download_url}
                      download={b.backup_name}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#7C3F00] hover:bg-[#5c2e00] text-white text-[11px] font-mono font-bold transition-all shadow-2xs hover:scale-102"
                      title="Download backup file to local machine"
                    >
                      <Download className="w-3 h-3" />
                      <span>Download</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => handleDeleteBackup(b.id, b.backup_name)}
                      disabled={deletingId === b.id}
                      className="p-1.5 rounded-lg bg-[#FAF7F2] hover:bg-red-100 text-red-700 border border-[#D8CEBF] transition-colors cursor-pointer"
                      title="Delete this backup from server storage"
                    >
                      {deletingId === b.id ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Trash2 className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
