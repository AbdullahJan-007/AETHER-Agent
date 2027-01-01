"use client";

import React, { useState } from "react";
import { Check, X, FileDiff, FileCode } from "lucide-react";
import { useWorkstationStore } from "@/store/workstation-store";
import { applyChangesToBrowserDirectory } from "@/lib/workspace/browser-fs";
import type { StagedDiff } from "@/lib/workspace/diff-calculator";
import { toast } from "sonner";

export function StagedDiffViewer() {
  const {
    stagedDiffs,
    projectRoot,
    workspaceMode,
    dirHandle,
    updateVirtualFiles,
    removeStagedDiff,
  } = useWorkstationStore();
  const [activeDiffIndex, setActiveDiffIndex] = useState(0);
  const [isApplying, setIsApplying] = useState(false);

  if (stagedDiffs.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-[var(--ink-muted)] p-8 text-center bg-[var(--bg-rail)]">
        <div className="w-10 h-10 rounded-xl bg-[var(--accent-teal-tint)] border border-[#14B8A6]/30 flex items-center justify-center mb-3">
          <FileDiff className="w-5 h-5 text-[var(--accent-teal)]" strokeWidth={1.8} aria-hidden="true" />
        </div>
        <p className="text-xs font-semibold text-[var(--ink-primary)]">No Staged Changes</p>
        <p className="text-[11px] max-w-xs mt-1 text-[var(--ink-secondary)] leading-relaxed">
          Proposed file edits appear here for line-by-line review before anything is saved.
        </p>
      </div>
    );
  }

  const safeIndex = Math.min(activeDiffIndex, stagedDiffs.length - 1);
  const currentDiff: StagedDiff = stagedDiffs[safeIndex] || stagedDiffs[0];

  const getFullContent = (diff: StagedDiff): string => {
    if (diff.newContent !== undefined) return diff.newContent;
    return diff.diffLines
      .filter((l) => l.type === "add" || l.type === "context")
      .map((l) => l.content)
      .join("\n");
  };

  const handleApplySingle = async (diff: StagedDiff) => {
    setIsApplying(true);
    try {
      const fullContent = getFullContent(diff);
      if (workspaceMode === "browser") {
        updateVirtualFiles({ [diff.filePath]: fullContent });
        if (dirHandle) {
          await applyChangesToBrowserDirectory(dirHandle, [
            { filePath: diff.filePath, proposedContent: fullContent },
          ]);
        }
        toast.success(`Applied changes to ${diff.filePath}`);
        removeStagedDiff(diff.filePath);
        return;
      }

      const res = await fetch("/api/workspace", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "apply",
          file: diff.filePath,
          content: fullContent,
          root: projectRoot,
        }),
      });

      const data = await res.json();
      if (data.success) {
        toast.success(`Applied changes to ${diff.filePath}`);
        removeStagedDiff(diff.filePath);
      } else {
        toast.error(data.error || "Failed to apply patch");
      }
    } catch {
      toast.error("Network error while applying patch");
    } finally {
      setIsApplying(false);
    }
  };

  return (
    <div className="flex flex-col h-full bg-[var(--bg-rail)] select-none text-xs">
      <div className="flex items-center gap-1.5 p-2 border-b border-[var(--border-subtle)] overflow-x-auto no-scrollbar">
        {stagedDiffs.map((diff, idx) => (
          <button
            key={diff.filePath}
            type="button"
            onClick={() => setActiveDiffIndex(idx)}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-mono transition-colors shrink-0 border tabular-nums ${
              idx === safeIndex
                ? "bg-[var(--accent-tint)] text-[var(--ink-primary)] border-[var(--accent-border)] font-medium"
                : "text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] border-transparent"
            }`}
          >
            <FileCode className="w-3 h-3 text-[var(--ink-muted)]" aria-hidden="true" />
            <span className="truncate max-w-[120px]">{diff.filePath.split("/").pop()}</span>
            <span className="text-[11px] text-[var(--status-success)]">+{diff.additions}</span>
            <span className="text-[11px] text-[var(--status-error)]">-{diff.deletions}</span>
          </button>
        ))}
      </div>

      <div className="p-2 border-b border-[var(--border-subtle)] flex items-center justify-between bg-[var(--surface-card)]">
        <span className="font-mono text-xs font-medium text-[var(--ink-primary)] truncate mr-2">
          {currentDiff.filePath}
        </span>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => removeStagedDiff(currentDiff.filePath)}
            className="p-1.5 hover:bg-[var(--status-error-bg)] text-[var(--ink-muted)] hover:text-[var(--status-error)] rounded-lg transition-colors"
            aria-label="Discard diff"
            title="Discard"
          >
            <X className="w-3.5 h-3.5" strokeWidth={2} aria-hidden="true" />
          </button>

          <button
            type="button"
            disabled={isApplying}
            onClick={() => handleApplySingle(currentDiff)}
            className="studio-cta px-2.5 py-1 text-xs font-medium rounded-lg flex items-center gap-1 transition-opacity disabled:opacity-50"
          >
            <Check className="w-3 h-3" strokeWidth={2} aria-hidden="true" />
            <span>Apply</span>
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-auto p-2 bg-[var(--code-bg)] text-[var(--code-ink)] font-mono text-[11.5px] leading-5 tabular-nums">
        {currentDiff.diffLines.map((line, idx) => (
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
    </div>
  );
}
