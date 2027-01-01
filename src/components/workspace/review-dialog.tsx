"use client";

import React, { useState } from "react";
import {
  CheckSquare,
  Square,
  Save,
  Trash2,
  MessageSquare,
  ChevronDown,
  ChevronRight,
  ShieldCheck,
  Download,
} from "lucide-react";
import type { ProposedChange } from "@/lib/agent/tools/types";
import { useWorkstationStore } from "@/store/workstation-store";
import {
  applyChangesToBrowserDirectory,
  downloadVirtualWorkspaceZip,
} from "@/lib/workspace/browser-fs";
import { toast } from "sonner";

interface ReviewDialogProps {
  isOpen: boolean;
  onClose: () => void;
  changes: ProposedChange[];
  projectRoot: string;
  onSaved: (savedPaths: string[]) => void;
  onDiscard: () => void;
  onAskRevision: (feedback: string) => void;
}

export function ReviewDialog({
  isOpen,
  onClose,
  changes,
  projectRoot,
  onSaved,
  onDiscard,
  onAskRevision,
}: ReviewDialogProps) {
  const { workspaceMode, virtualFiles, dirHandle, updateVirtualFiles } =
    useWorkstationStore();
  const [selectedPaths, setSelectedPaths] = useState<Set<string>>(
    () => new Set(changes.map((c) => c.path))
  );
  const [expandedPaths, setExpandedPaths] = useState<Set<string>>(new Set());
  const [isSaving, setIsSaving] = useState(false);
  const [revisionFeedback, setRevisionFeedback] = useState("");
  const [showRevisionInput, setShowRevisionInput] = useState(false);

  React.useEffect(() => {
    setSelectedPaths(new Set(changes.map((c) => c.path)));
  }, [changes]);

  React.useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || changes.length === 0) return null;

  const totalAdditions = changes.reduce((sum, c) => sum + (c.diff?.additions || 0), 0);
  const totalDeletions = changes.reduce((sum, c) => sum + (c.diff?.deletions || 0), 0);

  const toggleSelect = (path: string) => {
    const next = new Set(selectedPaths);
    if (next.has(path)) next.delete(path);
    else next.add(path);
    setSelectedPaths(next);
  };

  const toggleSelectAll = () => {
    if (selectedPaths.size === changes.length) {
      setSelectedPaths(new Set());
    } else {
      setSelectedPaths(new Set(changes.map((c) => c.path)));
    }
  };

  const toggleExpand = (path: string) => {
    const next = new Set(expandedPaths);
    if (next.has(path)) next.delete(path);
    else next.add(path);
    setExpandedPaths(next);
  };

  const handleSave = async () => {
    const toSave = changes.filter((c) => selectedPaths.has(c.path));
    if (toSave.length === 0) {
      toast.error("Select at least one file to save.");
      return;
    }

    setIsSaving(true);
    const savedPaths: string[] = [];

    try {
      if (workspaceMode === "browser") {
        const updates: Record<string, string> = {};
        for (const item of toSave) {
          updates[item.path] = item.content;
          savedPaths.push(item.path);
        }
        updateVirtualFiles(updates);

        if (dirHandle) {
          await applyChangesToBrowserDirectory(
            dirHandle,
            toSave.map((item) => ({
              filePath: item.path,
              proposedContent: item.content,
            }))
          );
          toast.success(
            `Saved ${savedPaths.length} file${savedPaths.length === 1 ? "" : "s"} to your PC folder`
          );
        } else {
          toast.success(
            `Applied ${savedPaths.length} file${savedPaths.length === 1 ? "" : "s"} to workspace`
          );
        }

        onSaved(savedPaths);
        onClose();
        return;
      }

      for (const item of toSave) {
        const res = await fetch("/api/workspace", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "apply",
            file: item.path,
            content: item.content,
            root: projectRoot,
          }),
        });

        const data = await res.json();
        if (!res.ok || !data.success) {
          throw new Error(data.error || `Failed to save ${item.path}`);
        }
        savedPaths.push(item.path);
      }

      toast.success(
        `Saved ${savedPaths.length} file${savedPaths.length === 1 ? "" : "s"} (with .backup)`
      );
      onSaved(savedPaths);
      onClose();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      toast.error(`Error saving changes: ${msg}`);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDownloadPatchedZip = async () => {
    const toSave = changes.filter((c) => selectedPaths.has(c.path));
    const updates: Record<string, string> = {};
    for (const item of toSave) updates[item.path] = item.content;
    const merged = { ...virtualFiles, ...updates };
    updateVirtualFiles(updates);
    await downloadVirtualWorkspaceZip(projectRoot || "aether-workspace", merged);
    toast.success("Downloaded patched workspace ZIP");
  };

  const handleSendRevision = () => {
    if (!revisionFeedback.trim()) return;
    onAskRevision(revisionFeedback.trim());
    setRevisionFeedback("");
    setShowRevisionInput(false);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="review-dialog-title"
    >
      <div className="w-full max-w-3xl max-h-[88dvh] flex flex-col bg-[var(--surface-elevated)] rounded-xl shadow-2xl border border-[var(--border-strong)] overflow-hidden">
        <div className="h-1 w-full studio-cta" />

        <div className="p-4 sm:p-5 border-b border-[var(--border-subtle)] flex items-start justify-between gap-3 bg-[var(--bg-rail)]">
          <div>
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-[var(--accent-teal)]" strokeWidth={1.8} aria-hidden="true" />
              <h2 id="review-dialog-title" className="text-base sm:text-lg font-semibold text-[var(--ink-primary)]">
                Review & Save Proposed Changes
              </h2>
            </div>
            <p className="text-xs text-[var(--ink-secondary)] mt-1">
              No files are modified until you confirm. Inspect proposed diffs below.
            </p>
          </div>

          <div className="flex items-center gap-2 text-xs font-mono tabular-nums shrink-0">
            <span className="text-[var(--status-success)] font-medium">+{totalAdditions}</span>
            <span className="text-[var(--status-error)] font-medium">-{totalDeletions}</span>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3 bg-[var(--bg-canvas)]">
          <div className="flex items-center justify-between text-xs text-[var(--ink-secondary)] mb-1">
            <button
              type="button"
              onClick={toggleSelectAll}
              className="flex items-center gap-1.5 hover:text-[var(--ink-primary)] font-medium"
            >
              {selectedPaths.size === changes.length ? (
                <CheckSquare className="w-4 h-4 text-[var(--accent-teal)]" strokeWidth={1.9} aria-hidden="true" />
              ) : (
                <Square className="w-4 h-4 text-[var(--ink-muted)]" strokeWidth={1.9} aria-hidden="true" />
              )}
              {selectedPaths.size === changes.length ? "Deselect all" : "Select all"}
            </button>
            <span className="tabular-nums font-mono text-[11px]">
              {changes.length} file{changes.length === 1 ? "" : "s"}
            </span>
          </div>

          {changes.map((c) => {
            const isSelected = selectedPaths.has(c.path);
            const isExpanded = expandedPaths.has(c.path);

            return (
              <div
                key={c.path}
                className={`border rounded-xl transition-colors ${
                  isSelected
                    ? "border-[var(--accent-border)] bg-[var(--surface-card)]"
                    : "border-[var(--border-subtle)] bg-[var(--surface-card)]/60"
                }`}
              >
                <div className="p-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <button
                      type="button"
                      onClick={() => toggleSelect(c.path)}
                      aria-label={`Select ${c.path}`}
                      className="shrink-0"
                    >
                      {isSelected ? (
                        <CheckSquare className="w-4 h-4 text-[var(--accent-teal)]" strokeWidth={1.9} aria-hidden="true" />
                      ) : (
                        <Square className="w-4 h-4 text-[var(--ink-muted)]" strokeWidth={1.9} aria-hidden="true" />
                      )}
                    </button>

                    <span
                      className={`text-[10px] font-mono font-semibold uppercase tracking-wider shrink-0 ${
                        c.isNew ? "text-[var(--status-success)]" : "text-[var(--accent-copper)]"
                      }`}
                    >
                      {c.isNew ? "NEW" : "MOD"}
                    </span>

                    <div className="min-w-0">
                      <div className="text-xs font-medium text-[var(--ink-primary)] truncate font-mono">
                        {c.path}
                      </div>
                      <div className="text-[11px] text-[var(--ink-secondary)] truncate mt-0.5">
                        {c.reason}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 tabular-nums font-mono text-[11px]">
                    <span className="text-[var(--status-success)]">+{c.diff?.additions || 0}</span>
                    <span className="text-[var(--status-error)]">-{c.diff?.deletions || 0}</span>

                    <button
                      type="button"
                      onClick={() => toggleExpand(c.path)}
                      aria-label={`Toggle diff for ${c.path}`}
                      className="p-1 hover:bg-[var(--surface-hover)] rounded text-[var(--ink-secondary)]"
                    >
                      {isExpanded ? (
                        <ChevronDown className="w-4 h-4" strokeWidth={1.8} aria-hidden="true" />
                      ) : (
                        <ChevronRight className="w-4 h-4" strokeWidth={1.8} aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </div>

                {isExpanded && c.diff?.diffLines && (
                  <div className="p-3 bg-[var(--code-bg)] rounded-b-xl font-mono text-[11.5px] leading-5 text-[var(--code-ink)] overflow-x-auto max-h-60 border-t border-[var(--border-subtle)] tabular-nums">
                    {c.diff.diffLines.map((line, idx) => (
                      <div
                        key={idx}
                        className={`px-2 py-0.5 whitespace-pre ${
                          line.type === "add"
                            ? "bg-emerald-500/15 text-[#6EE7B7]"
                            : line.type === "delete"
                            ? "bg-rose-500/15 text-[#FDA4AF]"
                            : "text-[var(--code-muted)]"
                        }`}
                      >
                        <span className="inline-block w-4 opacity-60">
                          {line.type === "add" ? "+" : line.type === "delete" ? "-" : " "}
                        </span>
                        {line.content}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}

          {showRevisionInput && (
            <div className="mt-3 p-3 bg-[var(--surface-card)] rounded-xl border border-[var(--border-strong)]">
              <label className="block text-xs font-medium text-[var(--ink-primary)] mb-1.5">
                Revision feedback:
              </label>
              <textarea
                value={revisionFeedback}
                onChange={(e) => setRevisionFeedback(e.target.value)}
                placeholder="Describe what to change or refine..."
                className="w-full text-xs p-2.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-subtle)] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-hidden focus:border-[var(--border-focus)]"
                rows={2}
              />
              <div className="mt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowRevisionInput(false)}
                  className="px-3 py-1.5 text-xs text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSendRevision}
                  className="studio-cta px-3 py-1.5 text-xs font-medium rounded-lg"
                >
                  Send Revision
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="p-4 border-t border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-3 bg-[var(--bg-rail)]">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onDiscard}
              className="px-3 py-2 text-xs font-medium text-[var(--status-error)] hover:bg-[var(--status-error-bg)] rounded-lg flex items-center gap-1.5 transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" strokeWidth={1.8} aria-hidden="true" />
              Discard All
            </button>

            {!showRevisionInput && (
              <button
                type="button"
                onClick={() => setShowRevisionInput(true)}
                className="px-3 py-2 text-xs font-medium text-[var(--ink-primary)] hover:bg-[var(--surface-hover)] border border-[var(--border-subtle)] rounded-lg flex items-center gap-1.5 transition-colors"
              >
                <MessageSquare className="w-3.5 h-3.5 text-[var(--ink-secondary)]" strokeWidth={1.8} aria-hidden="true" />
                Ask AI to Revise
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            {workspaceMode === "browser" && (
              <button
                type="button"
                onClick={handleDownloadPatchedZip}
                className="px-3 py-2 text-xs font-medium text-[var(--ink-primary)] hover:bg-[var(--surface-hover)] border border-[var(--border-subtle)] rounded-lg flex items-center gap-1.5 transition-colors"
              >
                <Download className="w-3.5 h-3.5 text-[var(--ink-secondary)]" strokeWidth={1.8} aria-hidden="true" />
                ZIP
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 text-xs font-medium text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] rounded-lg transition-colors"
            >
              Close
            </button>

            <button
              type="button"
              disabled={isSaving || selectedPaths.size === 0}
              onClick={handleSave}
              className="studio-cta px-4 py-2 text-xs font-medium rounded-lg flex items-center gap-1.5 disabled:opacity-50 transition-opacity tabular-nums"
            >
              <Save className="w-3.5 h-3.5" strokeWidth={1.8} aria-hidden="true" />
              {isSaving
                ? "Saving..."
                : `Save ${selectedPaths.size} File${selectedPaths.size === 1 ? "" : "s"}`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
