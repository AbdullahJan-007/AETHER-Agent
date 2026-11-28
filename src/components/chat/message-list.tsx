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
    title: "Design a Modern SaaS UI",
    subtitle: "Responsive cards, WCAG AA palette & live preview",
    prompt:
      "Design a modern responsive SaaS analytics dashboard component in Tailwind CSS with metric cards, a clean sidebar, and WCAG AA contrast.",
    icon: LayoutDashboard,
    accent: "text-orange-600 bg-orange-50 border-orange-200/80",
  },
  {
    title: "Architect Full-Stack Feature",
    subtitle: "Type-safe API route, validation & modular store",
    prompt:
      "Inspect my workspace files and architect a clean, production-ready feature with strict TypeScript types and error handling.",
    icon: Layers,
    accent: "text-rose-600 bg-rose-50 border-rose-200/80",
  },
  {
    title: "Security & Code Review",
    subtitle: "Find bugs, edge cases & scalability bottlenecks",
    prompt:
      "Review my current project files for security vulnerabilities, performance bottlenecks, and responsive UI issues.",
    icon: ShieldAlert,
    accent: "text-violet-600 bg-violet-50 border-violet-200/80",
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
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    toast.success("Copied to clipboard");
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div
      className="flex-1 overflow-y-auto px-3 py-4 sm:px-6 sm:py-6 text-xs sm:text-sm"
      role="log"
      aria-live="polite"
      aria-label="Conversation messages"
    >
      <div className="max-w-3xl mx-auto space-y-5">
        {messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center text-center py-10 sm:py-20">
            <div className="w-12 h-12 rounded-2xl bg-white shadow-xs border border-stone-200/80 flex items-center justify-center mb-4">
              <AetherLogo size={28} />
            </div>
            <h2 className="text-base sm:text-lg font-bold text-stone-900 font-sans tracking-tight">
              How can AETHER help you engineer today?
            </h2>
            <p className="text-xs sm:text-sm text-stone-600 mt-1.5 max-w-md leading-relaxed">
              Explore your codebase, build production features, preview responsive UI designs live, or audit security—on any device.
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
                      className="p-3.5 rounded-2xl bg-white/90 hover:bg-white border border-stone-200/90 hover:border-orange-300 shadow-2xs transition-colors duration-150 cursor-pointer flex flex-col gap-2 min-h-[44px]"
                    >
                      <div
                        className={`w-8 h-8 rounded-xl border flex items-center justify-center ${item.accent}`}
                      >
                        <Icon className="w-4 h-4" strokeWidth={1.9} aria-hidden="true" />
                      </div>
                      <div>
                        <div className="text-xs font-semibold text-stone-900 leading-snug">
                          {item.title}
                        </div>
                        <div className="text-[11px] text-stone-600 mt-0.5 leading-relaxed">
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
              className={`flex items-start gap-2.5 sm:gap-3 ${
                msg.role === "user" ? "justify-end" : "justify-start"
              }`}
            >
              {msg.role === "assistant" && (
                <div className="w-7 h-7 rounded-lg bg-white border border-stone-200 shadow-2xs flex items-center justify-center shrink-0 mt-0.5">
                  <AetherLogo size={16} />
                </div>
              )}

              <div
                className={`max-w-[88%] sm:max-w-[85%] rounded-2xl p-3.5 sm:p-4 leading-relaxed ${
                  msg.role === "user"
                    ? "bg-gradient-to-r from-orange-500 to-rose-600 text-white shadow-xs rounded-br-xs"
                    : "bg-white border border-stone-200/90 text-stone-900 shadow-xs rounded-bl-xs"
                }`}
              >
                {msg.role === "assistant" && msg.toolCalls && msg.toolCalls.length > 0 && (
                  <WorkLog toolCalls={msg.toolCalls} />
                )}

                {msg.content ? (
                  <div className="whitespace-pre-wrap break-words font-sans leading-relaxed">
                    {msg.content}
                  </div>
                ) : (
                  isStreaming &&
                  msg.role === "assistant" &&
                  (!msg.toolCalls || msg.toolCalls.length === 0) && (
                    <div className="flex items-center gap-2 text-xs text-stone-500">
                      <span className="w-2 h-2 rounded-full bg-orange-500 animate-pulse" />
                      <span>Thinking...</span>
                    </div>
                  )
                )}

                {msg.stagedDiffs && msg.stagedDiffs.length > 0 && (
                  <div className="mt-3.5 p-3 rounded-xl bg-orange-50/50 border border-orange-200/80">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <ShieldCheck
                          className="w-4 h-4 text-orange-600 shrink-0"
                          strokeWidth={1.9}
                          aria-hidden="true"
                        />
                        <span className="text-xs font-semibold text-stone-800">
                          {msg.stagedDiffs.length} Staged Change
                          {msg.stagedDiffs.length === 1 ? "" : "s"} Pending
                        </span>
                      </div>

                      {onOpenReview && (
                        <button
                          type="button"
                          onClick={() => onOpenReview(msg.stagedDiffs!)}
                          className="px-3 py-1.5 text-xs font-medium bg-orange-600 hover:bg-orange-700 text-white rounded-lg flex items-center gap-1.5 shadow-2xs transition-colors cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" strokeWidth={1.9} aria-hidden="true" />
                          <span>Review & Save</span>
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {msg.role === "assistant" && msg.content && (
                  <div className="mt-2.5 pt-2 border-t border-stone-100 flex items-center justify-end">
                    <button
                      type="button"
                      onClick={() => copyToClipboard(msg.id, msg.content)}
                      className="p-1.5 hover:bg-stone-100 rounded-lg text-stone-500 hover:text-stone-800 transition-colors cursor-pointer"
                      aria-label="Copy response to clipboard"
                      title="Copy response"
                    >
                      {copiedId === msg.id ? (
                        <Check
                          className="w-3.5 h-3.5 text-emerald-600"
                          strokeWidth={2}
                          aria-hidden="true"
                        />
                      ) : (
                        <Copy className="w-3.5 h-3.5" strokeWidth={1.9} aria-hidden="true" />
                      )}
                    </button>
                  </div>
                )}
              </div>

              {msg.role === "user" && (
                <div className="w-7 h-7 rounded-lg bg-orange-100 border border-orange-200 flex items-center justify-center shrink-0 mt-0.5">
                  <User className="w-4 h-4 text-orange-700" strokeWidth={1.9} aria-hidden="true" />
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
