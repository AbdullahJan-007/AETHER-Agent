"use client";

import React, { useState, useRef, useEffect } from "react";
import {
  Send,
  Square,
  Hammer,
  Compass,
  Bug,
  ShieldCheck,
  Paperclip,
  X,
  AlertTriangle,
} from "lucide-react";
import type { AgentMode } from "@/lib/agent/system-prompt";

export interface AttachedFile {
  name: string;
  content: string;
}

export interface ChatInputProps {
  onSendMessage: (text: string, mode: AgentMode, attachments: AttachedFile[]) => void;
  onStopGeneration?: () => void;
  isGenerating: boolean;
  activeMode: AgentMode;
  onModeChange: (mode: AgentMode) => void;
}

export function ChatInput({
  onSendMessage,
  onStopGeneration,
  isGenerating,
  activeMode,
  onModeChange,
}: ChatInputProps) {
  const [input, setInput] = useState("");
  const [attachments, setAttachments] = useState<AttachedFile[]>([]);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if ((!input.trim() && attachments.length === 0) || isGenerating) return;

    onSendMessage(input.trim(), activeMode, attachments);
    setInput("");
    setAttachments([]);
    if (textareaRef.current) textareaRef.current.style.height = "auto";
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;

    Array.from(files).forEach((file) => {
      const reader = new FileReader();
      reader.onload = (event) => {
        const content = event.target?.result as string;
        if (content) {
          setAttachments((prev) => [...prev, { name: file.name, content }]);
        }
      };
      reader.readAsText(file);
    });
    e.target.value = "";
  };

  const pasteError = async () => {
    try {
      const clipText = await navigator.clipboard.readText();
      if (clipText) {
        setInput(
          (prev) =>
            `${prev ? prev + "\n\n" : ""}Error log:\n\`\`\`\n${clipText}\n\`\`\``
        );
      }
    } catch {
      setInput((prev) => `${prev ? prev + "\n\n" : ""}Error log:\n\`\`\`\n\n\`\`\``);
    }
  };

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height = `${Math.min(
        textareaRef.current.scrollHeight,
        180
      )}px`;
    }
  }, [input]);

  return (
    <div className="px-2.5 pt-2 pb-[max(0.625rem,env(safe-area-inset-bottom))] sm:p-3.5 bg-[var(--bg-rail)]/80 backdrop-blur-md border-t border-[var(--border-subtle)] shrink-0">
      <div className="max-w-3xl mx-auto">
        {/* Mode bar & Quick tools */}
        <div className="flex items-center justify-between gap-2 mb-2 overflow-x-auto no-scrollbar">
          <div
            className="flex items-center gap-0.5 p-0.5 bg-[var(--surface-subtle)] rounded-lg border border-[var(--border-subtle)] shrink-0"
            role="group"
            aria-label="Agent mode"
          >
            {(
              [
                { id: "build", label: "Build", icon: Hammer, color: "text-[#38BDF8]" },
                { id: "architect", label: "Architect", icon: Compass, color: "text-[#2DD4BF]" },
                { id: "debug", label: "Debug", icon: Bug, color: "text-[#FBBF24]" },
                { id: "review", label: "Review", icon: ShieldCheck, color: "text-[#2DD4BF]" },
              ] as const
            ).map((m) => {
              const Icon = m.icon;
              const isActive = activeMode === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => onModeChange(m.id)}
                  className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium whitespace-nowrap transition-colors border ${
                    isActive
                      ? "bg-[var(--surface-elevated)] text-[var(--ink-primary)] border-[var(--border-strong)]"
                      : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] border-transparent"
                  }`}
                >
                  <Icon
                    className={`w-3.5 h-3.5 ${isActive ? m.color : "text-[var(--ink-muted)]"}`}
                    strokeWidth={1.8}
                    aria-hidden="true"
                  />
                  <span>{m.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={pasteError}
              aria-label="Paste error from clipboard"
              title="Paste error from clipboard"
              className="px-2 py-1 text-xs text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] bg-[var(--surface-card)] hover:bg-[var(--surface-hover)] rounded-lg border border-[var(--border-subtle)] flex items-center gap-1.5 transition-colors"
            >
              <AlertTriangle className="w-3.5 h-3.5 text-[var(--accent-copper)]" strokeWidth={1.8} aria-hidden="true" />
              <span className="hidden sm:inline">Paste Error</span>
            </button>

            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileUpload}
              multiple
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              aria-label="Attach file"
              title="Attach file"
              className="px-2 py-1 text-xs text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] bg-[var(--surface-card)] hover:bg-[var(--surface-hover)] rounded-lg border border-[var(--border-subtle)] flex items-center gap-1.5 transition-colors"
            >
              <Paperclip className="w-3.5 h-3.5" strokeWidth={1.8} aria-hidden="true" />
              <span className="hidden sm:inline">Attach</span>
            </button>
          </div>
        </div>

        {/* Attachments */}
        {attachments.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mb-2">
            {attachments.map((file, i) => (
              <div
                key={i}
                className="flex items-center gap-1.5 bg-[var(--surface-elevated)] border border-[var(--border-strong)] px-2 py-1 rounded-md text-xs text-[var(--ink-primary)]"
              >
                <span className="font-mono truncate max-w-[140px]">{file.name}</span>
                <button
                  type="button"
                  onClick={() => setAttachments((prev) => prev.filter((_, idx) => idx !== i))}
                  aria-label={`Remove ${file.name}`}
                  className="text-[var(--ink-muted)] hover:text-[var(--status-error)]"
                >
                  <X className="w-3 h-3" aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Floating Composer Card */}
        <div className="flex items-end gap-2 bg-[var(--surface-card)] rounded-xl border border-[var(--border-strong)] focus-within:border-[var(--border-focus)] shadow-md p-1.5 sm:p-2 transition-colors">
          <textarea
            ref={textareaRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Describe what to build, inspect, or fix..."
            rows={1}
            className="flex-1 max-h-44 resize-none bg-transparent px-2 py-1 text-sm text-[var(--ink-primary)] focus:outline-hidden placeholder:text-[var(--ink-muted)] leading-relaxed"
          />

          {isGenerating ? (
            <button
              type="button"
              onClick={onStopGeneration}
              className="p-2 bg-[#E11D48] hover:bg-[#BE123C] text-white rounded-lg transition-colors shrink-0"
              aria-label="Stop generation"
              title="Stop generation"
            >
              <Square className="w-4 h-4 fill-current" aria-hidden="true" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => handleSubmit()}
              disabled={!input.trim() && attachments.length === 0}
              className="studio-cta p-2 disabled:opacity-40 rounded-lg transition-opacity shrink-0"
              aria-label="Send message"
              title="Send message (Enter)"
            >
              <Send className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
