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
  },
  {
    title: "Architect a Feature",
    subtitle: "Type-safe API, validation & modular store",
    prompt:
      "Inspect my workspace files and architect a production-ready feature with strict TypeScript types and error handling.",
    icon: Layers,
  },
  {
    title: "Security & Code Audit",
    subtitle: "Identify edge cases, leaks & mobile bugs",
    prompt:
      "Review my current workspace files for security vulnerabilities, performance issues, and responsive layout bugs.",
    icon: ShieldAlert,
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
            <div className="w-11 h-11 rounded-xl bg-white border border-[#E5E3DC] flex items-center justify-center mb-3.5">
              <AetherLogo size={24} />
            </div>
            <h2 className="text-base sm:text-lg font-semibold text-[#18181B] tracking-tight">
              What are we building today?
            </h2>
            <p className="text-xs sm:text-sm text-[#52525B] mt-1 max-w-md leading-relaxed">
              Inspect files, stage reviewed patches, preview responsive UI live, or audit security.
            </p>

            {onQuickPrompt && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 w-full mt-6 text-left">
                {QUICK_PROMPTS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.title}
                      type="button"
                      onClick={() => onQuickPrompt(item.prompt)}
                      className="p-3.5 rounded-xl bg-white hover:bg-[#FAF9F7] border border-[#E5E3DC] hover:border-[#D1CEC5] transition-colors flex flex-col gap-2 min-h-[44px]"
                    >
                      <div className="w-8 h-8 rounded-lg bg-[#F4F3EF] border border-[#E5E3DC] flex items-center justify-center text-[#52525B]">
                        <Icon className="w-4 h-4" strokeWidth={1.8} aria-hidden="true" />
                      </div>
                      <div>
                        <div className="text-xs font-semibold text-[#18181B] leading-snug">
                          {item.title}
                        </div>
                        <div className="text-[11px] text-[#52525B] mt-0.5 leading-relaxed">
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
                <div className="w-7 h-7 rounded-lg bg-white border border-[#E5E3DC] flex items-center justify-center shrink-0 mt-0.5">
                  <AetherLogo size={15} />
                </div>
              )}

              <div
                className={`min-w-0 max-w-[90%] sm:max-w-[85%] rounded-xl px-3.5 py-3 text-[13.5px] leading-relaxed ${
                  msg.role === "user"
                    ? "bg-[#F4F3EF] border border-[#E5E3DC] text-[#18181B] rounded-br-sm"
                    : "bg-white border border-[#E5E3DC] text-[#18181B] rounded-bl-sm"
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
                    <div className="text-xs text-[#52525B]">Generating response...</div>
                  )
                )}

                {msg.stagedDiffs && msg.stagedDiffs.length > 0 && (
                  <div className="mt-3 p-2.5 rounded-lg bg-[#F0FDFA] border border-[#CCFBF1]">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <ShieldCheck
                          className="w-4 h-4 text-[#0F766E] shrink-0"
                          strokeWidth={1.8}
                          aria-hidden="true"
                        />
                        <span className="text-xs font-medium text-[#18181B] tabular-nums">
                          {msg.stagedDiffs.length} staged change
                          {msg.stagedDiffs.length === 1 ? "" : "s"}
                        </span>
                      </div>

                      {onOpenReview && (
                        <button
                          type="button"
                          onClick={() => onOpenReview(msg.stagedDiffs!)}
                          className="px-2.5 py-1.5 text-xs font-medium bg-[#0F766E] hover:bg-[#115E59] text-white rounded-lg inline-flex items-center gap-1.5 transition-colors"
                        >
                          <Eye className="w-3.5 h-3.5" strokeWidth={1.8} aria-hidden="true" />
                          <span>Review & Save</span>
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {msg.role === "assistant" && msg.content && (
                  <div className="mt-2 pt-2 border-t border-[#E5E3DC] flex items-center justify-end">
                    <button
                      type="button"
                      onClick={() => copyToClipboard(msg.id, msg.content)}
                      className="p-1.5 hover:bg-[#F4F3EF] rounded-md text-[#52525B] hover:text-[#18181B] transition-colors"
                      aria-label="Copy response"
                      title="Copy response"
                    >
                      {copiedId === msg.id ? (
                        <Check className="w-3.5 h-3.5 text-[#047857]" strokeWidth={2} aria-hidden="true" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" strokeWidth={1.8} aria-hidden="true" />
                      )}
                    </button>
                  </div>
                )}
              </div>

              {msg.role === "user" && (
                <div className="w-7 h-7 rounded-lg bg-[#F4F3EF] border border-[#E5E3DC] flex items-center justify-center shrink-0 mt-0.5">
                  <User className="w-3.5 h-3.5 text-[#52525B]" strokeWidth={1.8} aria-hidden="true" />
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
