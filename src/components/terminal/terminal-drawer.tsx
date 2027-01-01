"use client";

import React, { useState } from "react";
import {
  Terminal,
  Play,
  Bug,
  ChevronUp,
  ChevronDown,
  CheckCircle2,
  XCircle,
  Loader2,
} from "lucide-react";
import { useWorkstationStore } from "@/store/workstation-store";
import { toast } from "sonner";

export interface TerminalDrawerProps {
  onFixWithAI?: (errorMessage: string) => void;
}

export const TerminalDrawer: React.FC<TerminalDrawerProps> = ({ onFixWithAI }) => {
  const { terminalLogs, isTerminalRunning, projectRoot, setTerminalRunning, addTerminalLog } =
    useWorkstationStore();
  const [isOpen, setIsOpen] = useState(false);

  const runCommand = async (binary: string, args: string[]) => {
    setIsOpen(true);
    setTerminalRunning(true);
    const cmdStr = `${binary} ${args.join(" ")}`;
    try {
      const res = await fetch("/api/terminal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ binary, args, cwd: projectRoot || "." }),
      });

      const data = await res.json();
      addTerminalLog({
        command: cmdStr,
        stdout: data.stdout || "",
        stderr: data.stderr || "",
        exitCode: data.exitCode ?? (data.success ? 0 : 1),
      });

      if (data.success) toast.success(`Passed: ${cmdStr}`);
      else toast.error(`Failed: ${cmdStr}`);
    } catch {
      toast.error(`Network error running ${cmdStr}`);
    } finally {
      setTerminalRunning(false);
    }
  };

  const latestLog = terminalLogs[0];

  return (
    <div className="border-t border-[var(--border-subtle)] bg-[var(--bg-rail)] flex flex-col text-xs select-none shrink-0">
      <div className="px-3 py-1.5 flex items-center justify-between gap-2 overflow-x-auto no-scrollbar">
        <div className="flex items-center gap-2 shrink-0">
          <Terminal className="w-3.5 h-3.5 text-[var(--accent-copper)]" strokeWidth={1.8} aria-hidden="true" />
          <span className="font-medium text-[var(--ink-primary)]">Terminal</span>
          {latestLog && (
            <span
              className={`inline-flex items-center gap-1 font-mono text-[11px] tabular-nums ${
                latestLog.exitCode === 0 ? "text-[var(--status-success)]" : "text-[var(--status-error)]"
              }`}
            >
              {latestLog.exitCode === 0 ? (
                <CheckCircle2 className="w-3 h-3" strokeWidth={2} aria-hidden="true" />
              ) : (
                <XCircle className="w-3 h-3" strokeWidth={2} aria-hidden="true" />
              )}
              {latestLog.exitCode}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            disabled={isTerminalRunning}
            onClick={() => runCommand("npm", ["test"])}
            className="px-2 py-1 rounded-md bg-[var(--surface-card)] hover:bg-[var(--surface-hover)] border border-[var(--border-subtle)] text-[var(--ink-primary)] font-mono text-[11px] flex items-center gap-1 transition-colors disabled:opacity-50"
          >
            {isTerminalRunning ? (
              <Loader2 className="w-3 h-3 text-[var(--accent-copper)] animate-spin" aria-hidden="true" />
            ) : (
              <Play className="w-3 h-3 text-[var(--accent-teal)]" strokeWidth={2} aria-hidden="true" />
            )}
            <span>test</span>
          </button>

          <button
            type="button"
            disabled={isTerminalRunning}
            onClick={() => runCommand("npm", ["run", "typecheck"])}
            className="px-2 py-1 rounded-md bg-[var(--surface-card)] hover:bg-[var(--surface-hover)] border border-[var(--border-subtle)] text-[var(--ink-primary)] font-mono text-[11px] flex items-center gap-1 transition-colors disabled:opacity-50"
          >
            <Play className="w-3 h-3 text-[#38BDF8]" strokeWidth={2} aria-hidden="true" />
            <span className="hidden sm:inline">typecheck</span>
          </button>

          <button
            type="button"
            disabled={isTerminalRunning}
            onClick={() => runCommand("npm", ["run", "lint"])}
            className="px-2 py-1 rounded-md bg-[var(--surface-card)] hover:bg-[var(--surface-hover)] border border-[var(--border-subtle)] text-[var(--ink-primary)] font-mono text-[11px] flex items-center gap-1 transition-colors disabled:opacity-50"
          >
            <Play className="w-3 h-3 text-[var(--accent-copper)]" strokeWidth={2} aria-hidden="true" />
            <span className="hidden sm:inline">lint</span>
          </button>

          <button
            type="button"
            disabled={isTerminalRunning}
            onClick={() => runCommand("git", ["status"])}
            className="px-2 py-1 rounded-md bg-[var(--surface-card)] hover:bg-[var(--surface-hover)] border border-[var(--border-subtle)] text-[var(--ink-primary)] font-mono text-[11px] flex items-center gap-1 transition-colors disabled:opacity-50"
          >
            <Play className="w-3 h-3 text-[var(--ink-secondary)]" strokeWidth={2} aria-hidden="true" />
            <span className="hidden sm:inline">git</span>
          </button>

          <button
            type="button"
            onClick={() => setIsOpen(!isOpen)}
            aria-label={isOpen ? "Collapse terminal" : "Expand terminal"}
            className="p-1 rounded-md hover:bg-[var(--surface-hover)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] transition-colors"
            title={isOpen ? "Collapse terminal" : "Expand terminal"}
          >
            {isOpen ? <ChevronDown className="w-4 h-4" aria-hidden="true" /> : <ChevronUp className="w-4 h-4" aria-hidden="true" />}
          </button>
        </div>
      </div>

      {isOpen && (
        <div className="h-40 overflow-y-auto p-3 bg-[var(--code-bg)] text-[var(--code-ink)] font-mono text-[11px] space-y-2 border-t border-[var(--border-subtle)]">
          {latestLog ? (
            <div>
              <div className="flex items-center justify-between text-[var(--code-muted)] text-[11px] mb-1.5 pb-1.5 border-b border-[var(--code-border)]">
                <div className="flex items-center gap-2 tabular-nums">
                  <span className="text-[#38BDF8] font-semibold">$ {latestLog.command}</span>
                  <span>{new Date(latestLog.timestamp).toLocaleTimeString()}</span>
                </div>

                {latestLog.exitCode !== 0 && onFixWithAI && (
                  <button
                    type="button"
                    onClick={() =>
                      onFixWithAI(
                        `Command failed: ${latestLog.command}\n\nSTDOUT:\n${latestLog.stdout}\n\nSTDERR:\n${latestLog.stderr}`
                      )
                    }
                    className="px-2.5 py-1 rounded-md bg-[#E11D48] hover:bg-[#BE123C] text-white font-sans font-medium text-xs flex items-center gap-1.5"
                  >
                    <Bug className="w-3 h-3" aria-hidden="true" />
                    <span>Auto-Fix</span>
                  </button>
                )}
              </div>

              {latestLog.stdout && (
                <pre className="whitespace-pre-wrap break-all leading-relaxed">{latestLog.stdout}</pre>
              )}

              {latestLog.stderr && (
                <pre className="whitespace-pre-wrap break-all text-[#FDA4AF] mt-2 leading-relaxed">
                  {latestLog.stderr}
                </pre>
              )}
            </div>
          ) : (
            <div className="text-[var(--code-muted)] p-4 text-center font-sans">
              No runs yet. Trigger a check above to inspect live output.
            </div>
          )}
        </div>
      )}
    </div>
  );
};
