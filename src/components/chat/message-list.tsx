"use client";

import React, { useRef, useEffect } from "react";
import {
  User,
  Copy,
  Check,
  ShieldCheck,
  Eye,
  LayoutDashboard,
  ShieldAlert,
  Layers,
} from "lucide-react";
import { AetherLogo } from "@/components/ui/aether-logo";
import { MarkdownRenderer } from "@/components/ui/markdown-renderer";
import { WorkLog } from "./work-log";
import type { ChatMessageRecord } from "@/lib/types/conversation";
import type { ProposedChange } from "@/lib/agent/tools/types";
import { toast } from "sonner";

export interface MessageListProps {
  messages: ChatMessageRecord[];
  isStreaming: boolean;
  onOpenReview?: (changes: ProposedChange[]) => void;
  onQuickPrompt?: (prompt: string) => void;
}

const QUICK_PROMPTS = [
  {
    title: "Design a Responsive UI",
    subtitle: "Clean cards, WCAG AA contrast & live preview",
    prompt:
      "Design a clean, responsive analytics dashboard component in Tailwind CSS with metric cards and WCAG AA contrast.",
    icon: LayoutDashboard,
    tintClass: "bg-[var(--accent-tint)] border-[#38BDF8]/25 text-[#38BDF8]",
  },
  {
    title: "Architect a Feature",
    subtitle: "Type-safe API, validation & modular store",
    prompt:
      "Inspect my workspace files and architect a production-ready feature with strict TypeScript types and error handling.",
    icon: Layers,
    tintClass: "bg-[var(--accent-teal-tint)] border-[#14B8A6]/25 text-[#2DD4BF]",
  },
  {
    title: "Security & Code Audit",
    subtitle: "Identify edge cases, leaks & mobile bugs",
    prompt:
      "Review my current workspace files for security vulnerabilities, performance issues, and responsive layout bugs.",
    icon: ShieldAlert,
    tintClass: "bg-[var(--accent-copper-tint)] border-[#F59E0B]/25 text-[#FBBF24]",
  },
];

export function MessageList({
  messages,
  isStreaming,
  onOpenReview,
  onQuickPrompt,
}: MessageListProps) {
  const bottomRef = useRef<HTMLDivElement>(null);
  const [copiedId, setCopiedId] = React.useState<string | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isStreaming]);

  const copyToClipboard = (id: string, text: string) => {
    navigator.clipboard.writeText(text).catch(() => {});
    setCopiedId(id);
    toast.success("Copied to clipboard");
    setTimeout(() => setCopiedId(null), 1800);
  };

  return (
    <div
      className="flex-1 overflow-y-auto px-3 py-4 sm:px-6 sm:py-6 text-sm"
      role="log"
      aria-live="polite"
      aria-label="Conversation messages"
    >
      <div className="max-w-3xl mx-auto space-y-4">
        {messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center text-center py-8 sm:py-16">
            <div className="w-12 h-12 rounded-xl bg-[var(--surface-card)] border border-[var(--border-strong)] shadow-lg flex items-center justify-center mb-4">
              <AetherLogo size={28} />
            </div>
            <h2 className="text-lg sm:text-xl font-semibold text-[var(--ink-primary)] tracking-tight">
              What are we building today?
            </h2>
            <p className="text-xs sm:text-sm text-[var(--ink-secondary)] mt-1.5 max-w-md leading-relaxed">
              Inspect files, stage reviewed patches, preview responsive UI live, or audit security.
            </p>

            {onQuickPrompt && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 w-full mt-7 text-left">
                {QUICK_PROMPTS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.title}
                      type="button"
                      onClick={() => onQuickPrompt(item.prompt)}
                      className="p-3.5 rounded-xl bg-[var(--surface-card)] hover:bg-[var(--surface-elevated)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] transition-colors flex flex-col gap-2.5 min-h-[44px]"
                    >
                      <div
                        className={`w-8 h-8 rounded-lg border flex items-center justify-center ${item.tintClass}`}
                      >
                        <Icon className="w-4 h-4" strokeWidth={1.8} aria-hidden="true" />
                      </div>
                      <div>
                        <div className="text-xs font-semibold text-[var(--ink-primary)] leading-snug">
                          {item.title}
                        </div>
                        <div className="text-[11px] text-[var(--ink-secondary)] mt-1 leading-relaxed">
                          {item.subtitle}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        ) : (
          messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex items-start gap-2.5 ${
                msg.role === "user" ? "justify-end" : "justify-start"
              }`}
            >
              {msg.role === "assistant" && (
                <div className="w-7 h-7 rounded-lg bg-[var(--surface-card)] border border-[var(--border-strong)] flex items-center justify-center shrink-0 mt-0.5">
                  <AetherLogo size={16} />
                </div>
              )}

              <div
                className={`min-w-0 max-w-[90%] sm:max-w-[85%] rounded-xl px-3.5 py-3 text-[13.5px] leading-relaxed ${
                  msg.role === "user"
                    ? "bg-[var(--surface-elevated)] border border-[var(--accent-border)] text-[var(--ink-primary)] rounded-br-sm"
                    : "bg-[var(--surface-card)] border border-[var(--border-subtle)] text-[var(--ink-primary)] rounded-bl-sm"
                }`}
              >
                {msg.role === "assistant" && msg.toolCalls && msg.toolCalls.length > 0 && (
                  <WorkLog toolCalls={msg.toolCalls} />
                )}

                {msg.content ? (
                  msg.role === "assistant" ? (
                    <MarkdownRenderer content={msg.content} />
                  ) : (
                    <div className="whitespace-pre-wrap break-words">{msg.content}</div>
                  )
                ) : (
                  isStreaming &&
                  msg.role === "assistant" &&
                  (!msg.toolCalls || msg.toolCalls.length === 0) && (
                    <div className="text-xs text-[var(--ink-muted)]">Generating response...</div>
                  )
                )}

                {msg.stagedDiffs && msg.stagedDiffs.length > 0 && (
                  <div className="mt-3 p-2.5 rounded-lg bg-[var(--accent-teal-tint)] border border-[#14B8A6]/30">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <ShieldCheck
                          className="w-4 h-4 text-[var(--accent-teal)] shrink-0"
                          strokeWidth={1.8}
                          aria-hidden="true"
                        />
                        <span className="text-xs font-medium text-[var(--ink-primary)] tabular-nums">
                          {msg.stagedDiffs.length} staged change
                          {msg.stagedDiffs.length === 1 ? "" : "s"}
                        </span>
                      </div>

                      {onOpenReview && (
                        <button
                          type="button"
                          onClick={() => onOpenReview(msg.stagedDiffs!)}
                          className="studio-cta px-2.5 py-1.5 text-xs font-medium rounded-lg inline-flex items-center gap-1.5 transition-opacity"
                        >
                          <Eye className="w-3.5 h-3.5" strokeWidth={1.8} aria-hidden="true" />
                          <span>Review & Save</span>
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {msg.role === "assistant" && msg.content && (
                  <div className="mt-2 pt-2 border-t border-[var(--border-subtle)] flex items-center justify-end">
                    <button
                      type="button"
                      onClick={() => copyToClipboard(msg.id, msg.content)}
                      className="p-1.5 hover:bg-[var(--surface-hover)] rounded-md text-[var(--ink-muted)] hover:text-[var(--ink-primary)] transition-colors"
                      aria-label="Copy response"
                      title="Copy response"
                    >
                      {copiedId === msg.id ? (
                        <Check
                          className="w-3.5 h-3.5 text-[var(--status-success)]"
                          strokeWidth={2}
                          aria-hidden="true"
                        />
                      ) : (
                        <Copy className="w-3.5 h-3.5" strokeWidth={1.8} aria-hidden="true" />
                      )}
                    </button>
                  </div>
                )}
              </div>

              {msg.role === "user" && (
                <div className="w-7 h-7 rounded-lg bg-[var(--accent-tint)] border border-[var(--accent-border)] flex items-center justify-center shrink-0 mt-0.5">
                  <User className="w-3.5 h-3.5 text-[#38BDF8]" strokeWidth={1.8} aria-hidden="true" />
                </div>
              )}
            </div>
          ))
        )}
        <div ref={bottomRef} />
      </div>
    </div>
  );
}
