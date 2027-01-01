"use client";

import React, { useState, useEffect } from "react";
import {
  FolderCode,
  FileDiff,
  Eye,
  SlidersHorizontal,
  PanelLeftClose,
  PanelLeftOpen,
  PanelRightClose,
  PanelRightOpen,
  Check,
  Sun,
  Moon,
} from "lucide-react";
import { AVAILABLE_MODELS, useWorkstationStore } from "@/store/workstation-store";
import { IconButton } from "@/components/ui/icon-button";
import { PopoverSheet } from "@/components/ui/popover-sheet";
import { toast } from "sonner";

export type RightPanelTab = "files" | "diff" | "preview";

const THEME_STORAGE_KEY = "aether:theme:v1";

export interface WorkstationHeaderProps {
  activeRightTab: RightPanelTab;
  onTabChange: (tab: RightPanelTab) => void;
  title?: string;
  onOpenReview?: () => void;
  pendingChangesCount?: number;
  isLeftSidebarOpen: boolean;
  onToggleLeftSidebar: () => void;
  isRightPanelOpen: boolean;
  onToggleRightPanel: () => void;
}

/**
 * Exact 3-slot mobile-first header (`h-12`) with zero horizontal collision on 320px–430px phones.
 * Features Obsidian/Light ThemeToggle and unified Model + BYOK Settings PopoverSheet.
 */
export function WorkstationHeader({
  activeRightTab,
  onTabChange,
  title,
  onOpenReview,
  pendingChangesCount = 0,
  isLeftSidebarOpen,
  onToggleLeftSidebar,
  isRightPanelOpen,
  onToggleRightPanel,
}: WorkstationHeaderProps) {
  const { userApiKey, setUserApiKey, selectedModel, setSelectedModel } =
    useWorkstationStore();
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [draftKey, setDraftKey] = useState(userApiKey);
  const [theme, setTheme] = useState<"dark" | "light">("dark");

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
      const next: "dark" | "light" = saved === "light" ? "light" : "dark";
      setTheme(next);
      document.documentElement.setAttribute("data-theme", next);
    } catch {
      document.documentElement.setAttribute("data-theme", "dark");
    }
  }, []);

  const toggleTheme = () => {
    const next: "dark" | "light" = theme === "dark" ? "light" : "dark";
    setTheme(next);
    document.documentElement.setAttribute("data-theme", next);
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // Ignore storage error
    }
  };

  const handleOpenSettings = () => {
    setDraftKey(userApiKey);
    setIsSettingsOpen((prev) => !prev);
  };

  const handleSaveKey = (e: React.FormEvent) => {
    e.preventDefault();
    setUserApiKey(draftKey);
    setIsSettingsOpen(false);
    toast.success(
      draftKey.trim()
        ? "Personal Gemini API key saved (runs strictly on your quota)"
        : "Personal API key cleared (using shared server mode)"
    );
  };

  return (
    <header className="relative h-12 border-b border-[var(--border-subtle)] bg-[var(--bg-rail)]/90 backdrop-blur-md px-2 sm:px-4 flex items-center justify-between gap-2 select-none z-20 shrink-0">
      {/* Slot 1 (Left) + Slot 2 (Center truncated title) */}
      <div className="flex items-center gap-2 min-w-0 flex-1">
        <IconButton
          label={isLeftSidebarOpen ? "Hide chat history (Ctrl+B)" : "Show chat history (Ctrl+B)"}
          aria-expanded={isLeftSidebarOpen}
          onClick={onToggleLeftSidebar}
          icon={
            isLeftSidebarOpen ? (
              <PanelLeftClose className="w-4 h-4" strokeWidth={1.8} aria-hidden="true" />
            ) : (
              <PanelLeftOpen className="w-4 h-4" strokeWidth={1.8} aria-hidden="true" />
            )
          }
        />

        <h1 className="text-sm font-semibold text-[var(--ink-primary)] tracking-tight truncate min-w-0">
          {title || "AETHER"}
        </h1>
      </div>

      {/* Slot 3 (Right): Pending Review, Desktop Panel Tabs, Theme Toggle, Settings, Right Toggle */}
      <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
        {pendingChangesCount > 0 && onOpenReview && (
          <button
            type="button"
            onClick={onOpenReview}
            className="studio-cta px-2.5 h-8 text-xs font-medium rounded-lg transition-opacity tabular-nums shrink-0"
          >
            Review ({pendingChangesCount})
          </button>
        )}

        {/* Desktop Right-Panel Tabs */}
        {isRightPanelOpen && (
          <div className="hidden lg:flex items-center bg-[var(--surface-subtle)] rounded-lg p-0.5 border border-[var(--border-subtle)]">
            {(
              [
                { id: "files", label: "Files", icon: FolderCode },
                { id: "diff", label: "Diffs", icon: FileDiff },
                { id: "preview", label: "Preview", icon: Eye },
              ] as const
            ).map((t) => {
              const Icon = t.icon;
              const active = activeRightTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => onTabChange(t.id)}
                  className={`px-2.5 py-1 text-xs rounded-md font-medium flex items-center gap-1.5 transition-colors ${
                    active
                      ? "bg-[var(--surface-elevated)] text-[var(--ink-primary)] border border-[var(--border-strong)]"
                      : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] border border-transparent"
                  }`}
                >
                  <Icon
                    className={`w-3.5 h-3.5 ${active ? "text-[var(--accent-teal)]" : ""}`}
                    strokeWidth={1.8}
                    aria-hidden="true"
                  />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>
        )}

        {/* Theme Toggle */}
        <IconButton
          label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
          onClick={toggleTheme}
          icon={
            theme === "dark" ? (
              <Sun className="w-4 h-4 text-[#FBBF24]" strokeWidth={1.8} aria-hidden="true" />
            ) : (
              <Moon className="w-4 h-4 text-[var(--accent-primary)]" strokeWidth={1.8} aria-hidden="true" />
            )
          }
        />

        {/* Unified Settings (Model + BYOK API Key) */}
        <div className="relative">
          <IconButton
            label="Model and API key settings"
            aria-expanded={isSettingsOpen}
            active={isSettingsOpen}
            dotColor={userApiKey ? "success" : null}
            onClick={handleOpenSettings}
            icon={<SlidersHorizontal className="w-4 h-4" strokeWidth={1.8} aria-hidden="true" />}
          />

          <PopoverSheet
            isOpen={isSettingsOpen}
            onClose={() => setIsSettingsOpen(false)}
            title="Model & API Key"
            align="right"
          >
            <div className="space-y-4">
              <div className="space-y-1.5">
                <div className="text-[11px] font-medium text-[var(--ink-secondary)]">
                  Active Model
                </div>
                <div className="space-y-1">
                  {AVAILABLE_MODELS.map((m) => {
                    const isSelected = m.id === selectedModel;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => {
                          setSelectedModel(m.id);
                          toast.success(`Switched model to ${m.label}`);
                        }}
                        className={`w-full px-2.5 py-2 rounded-lg text-left flex items-center justify-between text-xs transition-colors border ${
                          isSelected
                            ? "bg-[var(--accent-teal-tint)] border-[#14B8A6]/40 text-[var(--ink-primary)] font-medium"
                            : "bg-transparent border-transparent text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]"
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="truncate">{m.label}</div>
                          <div className="text-[11px] font-mono text-[var(--ink-muted)] truncate">
                            {m.id} · {m.note}
                          </div>
                        </div>
                        {isSelected && (
                          <Check className="w-3.5 h-3.5 text-[var(--accent-teal)] shrink-0" aria-hidden="true" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              <form
                onSubmit={handleSaveKey}
                className="pt-3 border-t border-[var(--border-subtle)] space-y-2"
              >
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="aether-byok-input"
                    className="text-[11px] font-medium text-[var(--ink-secondary)]"
                  >
                    Personal Gemini API Key (BYOK)
                  </label>
                  <span className="text-[11px] font-mono text-[var(--ink-secondary)]">
                    {userApiKey ? "Active" : "Server default"}
                  </span>
                </div>
                <p className="text-[11px] text-[var(--ink-secondary)] leading-relaxed">
                  Stored locally in your browser. When set, AETHER runs strictly on your own key and never uses the server quota.
                </p>
                <input
                  id="aether-byok-input"
                  type="password"
                  value={draftKey}
                  onChange={(e) => setDraftKey(e.target.value)}
                  placeholder="AIzaSy..."
                  className="w-full px-2.5 py-1.5 text-xs font-mono bg-[var(--surface-subtle)] border border-[var(--border-subtle)] rounded-lg text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--border-focus)] focus:outline-hidden"
                />
                <div className="flex items-center justify-end gap-2 pt-1">
                  {userApiKey && (
                    <button
                      type="button"
                      onClick={() => {
                        setDraftKey("");
                        setUserApiKey("");
                        setIsSettingsOpen(false);
                        toast.info("Cleared personal API key");
                      }}
                      className="px-2.5 py-1.5 text-xs text-[var(--status-error)] hover:bg-[var(--status-error-bg)] rounded-lg transition-colors"
                    >
                      Clear Key
                    </button>
                  )}
                  <button
                    type="submit"
                    className="studio-cta px-3 py-1.5 text-xs font-medium rounded-lg transition-opacity"
                  >
                    Save Key
                  </button>
                </div>
              </form>
            </div>
          </PopoverSheet>
        </div>

        {/* Right Workspace Panel Toggle */}
        <IconButton
          label={isRightPanelOpen ? "Hide workspace and preview" : "Show workspace and preview"}
          aria-expanded={isRightPanelOpen}
          onClick={onToggleRightPanel}
          icon={
            isRightPanelOpen ? (
              <PanelRightClose className="w-4 h-4" strokeWidth={1.8} aria-hidden="true" />
            ) : (
              <PanelRightOpen className="w-4 h-4" strokeWidth={1.8} aria-hidden="true" />
            )
          }
        />
      </div>
    </header>
  );
}
