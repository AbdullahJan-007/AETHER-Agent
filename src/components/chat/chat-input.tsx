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
    <div className="px-2.5 pt-2 pb-[max(0.625rem,env(safe-area-inset-bottom))] sm:p-3.5 bg-white border-t border-[#E5E3DC] shrink-0">
      <div className="max-w-3xl mx-auto">
        {/* Mode bar & Quick tools */}
        <div className="flex items-center justify-between gap-2 mb-2 overflow-x-auto no-scrollbar">
          <div
            className="flex items-center gap-0.5 p-0.5 bg-[#F4F3EF] rounded-lg border border-[#E5E3DC] shrink-0"
            role="group"
            aria-label="Agent mode"
          >
            {(
              [
                { id: "build", label: "Build", icon: Hammer },
                { id: "architect", label: "Architect", icon: Compass },
                { id: "debug", label: "Debug", icon: Bug },
                { id: "review", label: "Review", icon: ShieldCheck },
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
                  className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium whitespace-nowrap transition-colors ${
                    isActive
                      ? "bg-white text-[#18181B] shadow-2xs"
                      : "text-[#52525B] hover:text-[#18181B]"
                  }`}
                >
                  <Icon
                    className={`w-3.5 h-3.5 ${isActive ? "text-[#0F766E]" : "text-[#52525B]"}`}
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
              className="px-2 py-1 text-xs text-[#52525B] hover:text-[#18181B] hover:bg-[#F4F3EF] rounded-lg border border-[#E5E3DC] flex items-center gap-1.5 transition-colors"
            >
              <AlertTriangle className="w-3.5 h-3.5 text-[#B45309]" strokeWidth={1.8} aria-hidden="true" />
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
              className="px-2 py-1 text-xs text-[#52525B] hover:text-[#18181B] hover:bg-[#F4F3EF] rounded-lg border border-[#E5E3DC] flex items-center gap-1.5 transition-colors"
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
                className="flex items-center gap-1.5 bg-[#F4F3EF] border border-[#E5E3DC] px-2 py-1 rounded-md text-xs text-[#18181B]"
              >
                <span className="font-mono truncate max-w-[140px]">{file.name}</span>
                <button
                  type="button"
                  onClick={() => setAttachments((prev) => prev.filter((_, idx) => idx !== i))}
                  aria-label={`Remove ${file.name}`}
                  className="text-[#52525B] hover:text-[#BE123C]"
                >
                  <X className="w-3 h-3" aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Composer */}
        <div className="flex items-end gap-2 bg-[#FAF9F7] rounded-xl border border-[#D1CEC5] focus-within:border-[#0F766E] focus-within:bg-white p-1.5 sm:p-2 transition-colors">
          <textarea
            ref={textareaRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Describe what to build, inspect, or fix..."
            rows={1}
            className="flex-1 max-h-44 resize-none bg-transparent px-2 py-1 text-sm text-[#18181B] focus:outline-hidden placeholder:text-[#71717A] leading-relaxed"
          />

          {isGenerating ? (
            <button
              type="button"
              onClick={onStopGeneration}
              className="p-2 bg-[#BE123C] hover:bg-[#9F1239] text-white rounded-lg transition-colors shrink-0"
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
              className="p-2 bg-[#0F766E] hover:bg-[#115E59] disabled:opacity-40 text-white rounded-lg transition-colors shrink-0"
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
