"use client";

import React, { useState } from "react";
import {
  Folder,
  FileText,
  Search,
  FileEdit,
  Terminal,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ChevronDown,
  ChevronRight,
} from "lucide-react";
import type { ToolCallRecord } from "@/lib/types/conversation";

interface WorkLogProps {
  toolCalls?: ToolCallRecord[];
}

export function WorkLog({ toolCalls }: WorkLogProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  if (!toolCalls || toolCalls.length === 0) return null;

  const getToolIcon = (name: string) => {
    switch (name) {
      case "list_files":
        return <Folder className="w-3.5 h-3.5 text-[var(--accent-copper)] shrink-0" strokeWidth={1.8} aria-hidden="true" />;
      case "read_file":
        return <FileText className="w-3.5 h-3.5 text-[#38BDF8] shrink-0" strokeWidth={1.8} aria-hidden="true" />;
      case "search_code":
        return <Search className="w-3.5 h-3.5 text-[var(--accent-teal)] shrink-0" strokeWidth={1.8} aria-hidden="true" />;
      case "stage_patch":
        return <FileEdit className="w-3.5 h-3.5 text-[#FB7185] shrink-0" strokeWidth={1.8} aria-hidden="true" />;
      default:
        return <Terminal className="w-3.5 h-3.5 text-[var(--ink-secondary)] shrink-0" strokeWidth={1.8} aria-hidden="true" />;
    }
  };

  return (
    <div className="my-2 border border-[var(--border-subtle)] rounded-lg bg-[var(--surface-subtle)] overflow-hidden">
      <div className="px-3 py-1.5 text-[11px] font-medium text-[var(--ink-secondary)] border-b border-[var(--border-subtle)] flex items-center gap-1.5 tabular-nums">
        <Terminal className="w-3.5 h-3.5 text-[var(--ink-muted)]" strokeWidth={1.8} aria-hidden="true" />
        <span>Activity ({toolCalls.length})</span>
      </div>

      <div className="divide-y divide-[var(--border-subtle)]">
        {toolCalls.map((item) => {
          const isExpanded = expandedId === item.id;
          const isRunning = item.ok === undefined;

          return (
            <div key={item.id} className="text-xs">
              <button
                type="button"
                onClick={() => setExpandedId(isExpanded ? null : item.id)}
                className="w-full text-left px-3 py-2 flex items-center justify-between hover:bg-[var(--surface-hover)] transition-colors"
              >
                <div className="flex items-center gap-2 truncate min-w-0">
                  {getToolIcon(item.name)}
                  <span className="font-medium text-[var(--ink-primary)] truncate">
                    {item.summary || item.name}
                  </span>
                </div>

                <div className="flex items-center gap-1.5 shrink-0 ml-2">
                  {isRunning ? (
                    <Loader2 className="w-3.5 h-3.5 text-[var(--accent-copper)] animate-spin" strokeWidth={1.8} aria-hidden="true" />
                  ) : item.ok ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-[var(--status-success)]" strokeWidth={1.8} aria-hidden="true" />
                  ) : (
                    <AlertCircle className="w-3.5 h-3.5 text-[var(--status-error)]" strokeWidth={1.8} aria-hidden="true" />
                  )}
                  {isExpanded ? (
                    <ChevronDown className="w-3.5 h-3.5 text-[var(--ink-muted)]" strokeWidth={1.8} aria-hidden="true" />
                  ) : (
                    <ChevronRight className="w-3.5 h-3.5 text-[var(--ink-muted)]" strokeWidth={1.8} aria-hidden="true" />
                  )}
                </div>
              </button>

              {isExpanded && item.output && (
                <div className="px-3 py-2 bg-[var(--code-bg)] text-[var(--code-ink)] font-mono text-[11px] overflow-x-auto max-h-48 border-t border-[var(--border-subtle)]">
                  <pre className="whitespace-pre-wrap">{item.output}</pre>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
