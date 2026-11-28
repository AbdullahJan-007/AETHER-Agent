"use client";

import React, { useState, useEffect } from "react";
import {
  FolderCode,
  FileDiff,
  Eye,
  Cpu,
  KeyRound,
  PanelLeftClose,
  PanelLeftOpen,
  PanelRightClose,
  PanelRightOpen,
  Check,
  X,
  ChevronDown,
} from "lucide-react";
import { AVAILABLE_MODELS, useWorkstationStore } from "@/store/workstation-store";
import { toast } from "sonner";

export type RightPanelTab = "files" | "diff" | "preview";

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
  const [isKeyOpen, setIsKeyOpen] = useState(false);
  const [isModelOpen, setIsModelOpen] = useState(false);
  const [draftKey, setDraftKey] = useState(userApiKey);

  const activeModelMeta =
    AVAILABLE_MODELS.find((m) => m.id === selectedModel) || AVAILABLE_MODELS[0];

  useEffect(() => {
    if (!isKeyOpen && !isModelOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsKeyOpen(false);
        setIsModelOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isKeyOpen, isModelOpen]);

  const handleSaveKey = (e: React.FormEvent) => {
    e.preventDefault();
    setUserApiKey(draftKey);
    setIsKeyOpen(false);
    toast.success(
      draftKey.trim()
        ? "Saved personal Gemini API key to your browser"
        : "Cleared personal API key (using server default)"
    );
  };

  return (
    <header className="relative h-12 sm:h-13 border-b border-stone-200/80 bg-white/85 px-2.5 sm:px-4 flex items-center justify-between gap-2 select-none backdrop-blur-md z-20 shrink-0">
      {/* Left: Sidebar toggle, Title, Model Switcher */}
      <div className="flex items-center gap-1.5 sm:gap-2.5 min-w-0">
        <button
          type="button"
          onClick={onToggleLeftSidebar}
          className="p-1.5 rounded-lg hover:bg-stone-100 text-stone-600 hover:text-stone-900 transition-colors cursor-pointer shrink-0"
          title={isLeftSidebarOpen ? "Hide chat history (Ctrl+B)" : "Show chat history (Ctrl+B)"}
          aria-label="Toggle sidebar"
        >
          {isLeftSidebarOpen ? (
            <PanelLeftClose className="w-4 h-4" strokeWidth={1.9} />
          ) : (
            <PanelLeftOpen className="w-4 h-4" strokeWidth={1.9} />
          )}
        </button>

        <h1 className="text-xs sm:text-sm font-semibold text-stone-800 truncate font-sans max-w-[110px] sm:max-w-[200px]">
          {title || "AETHER"}
        </h1>

        {/* Interactive Model Selector Dropdown */}
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setIsModelOpen((p) => !p);
              setIsKeyOpen(false);
            }}
            className="flex items-center gap-1 px-2 py-1 rounded-full bg-orange-50 hover:bg-orange-100/80 border border-orange-200/80 text-orange-700 text-[11px] font-medium cursor-pointer transition-colors shrink-0"
            title="Switch Gemini AI model (Auto-Failover active)"
          >
            <Cpu className="w-3 h-3 text-orange-500 shrink-0" strokeWidth={2} />
            <span className="hidden md:inline">{activeModelMeta.id}</span>
            <span className="md:hidden">
              {activeModelMeta.id.replace("gemini-", "")}
            </span>
            <ChevronDown className="w-3 h-3 opacity-70" />
          </button>

          {isModelOpen && (
            <div className="absolute left-0 top-9 w-64 p-1.5 bg-white rounded-2xl shadow-xl border border-stone-200 z-50 space-y-0.5">
              <div className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-stone-400">
                Select Model (Auto-Failover On)
              </div>
              {AVAILABLE_MODELS.map((m) => {
                const isSelected = m.id === selectedModel;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      setSelectedModel(m.id);
                      setIsModelOpen(false);
                      toast.success(`Switched model to ${m.label}`);
                    }}
                    className={`w-full px-2.5 py-2 rounded-xl text-left flex items-center justify-between text-xs cursor-pointer transition-colors ${
                      isSelected
                        ? "bg-orange-50 text-orange-900 font-semibold"
                        : "text-stone-700 hover:bg-stone-100"
                    }`}
                  >
                    <div>
                      <div className="leading-tight">{m.label}</div>
                      <div className="text-[10px] font-mono text-stone-400">{m.id}</div>
                    </div>
                    <span className="px-1.5 py-0.5 rounded-md text-[10px] bg-stone-100 text-stone-600 font-medium">
                      {m.tag}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Right: Review CTA, API Key, Panel Tabs, Right Panel Toggle */}
      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        {pendingChangesCount > 0 && onOpenReview && (
          <button
            type="button"
            onClick={onOpenReview}
            className="px-2 sm:px-2.5 py-1 text-[11px] sm:text-xs font-semibold bg-gradient-to-r from-orange-500 to-rose-600 hover:from-orange-600 hover:to-rose-700 text-white rounded-lg shadow-2xs flex items-center gap-1 transition-all cursor-pointer"
          >
            <span>
              Review ({pendingChangesCount})
            </span>
          </button>
        )}

        <button
          type="button"
          onClick={() => {
            setDraftKey(userApiKey);
            setIsKeyOpen((prev) => !prev);
            setIsModelOpen(false);
          }}
          className="px-2 sm:px-2.5 py-1 text-xs font-medium text-stone-700 hover:bg-stone-100 border border-stone-200/80 rounded-xl flex items-center gap-1 transition-colors cursor-pointer"
          title="Configure personal Gemini API key (stored only in your browser)"
        >
          <KeyRound className="w-3.5 h-3.5 text-orange-500" strokeWidth={1.9} />
          <span className="hidden sm:inline">API Key</span>
          {userApiKey && <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />}
        </button>

        {/* Desktop Panel Tabs */}
        {isRightPanelOpen && (
          <div className="hidden lg:flex items-center bg-stone-100/90 rounded-xl p-0.5 border border-stone-200/70">
            <button
              type="button"
              onClick={() => onTabChange("files")}
              className={`px-2.5 py-1 text-xs rounded-lg font-medium flex items-center gap-1.5 transition-colors cursor-pointer ${
                activeRightTab === "files"
                  ? "bg-white text-stone-900 shadow-2xs font-semibold"
                  : "text-stone-500 hover:text-stone-800"
              }`}
            >
              <FolderCode className="w-3.5 h-3.5" strokeWidth={1.9} />
              <span>Files</span>
            </button>

            <button
              type="button"
              onClick={() => onTabChange("diff")}
              className={`px-2.5 py-1 text-xs rounded-lg font-medium flex items-center gap-1.5 transition-colors cursor-pointer ${
                activeRightTab === "diff"
                  ? "bg-white text-stone-900 shadow-2xs font-semibold"
                  : "text-stone-500 hover:text-stone-800"
              }`}
            >
              <FileDiff className="w-3.5 h-3.5" strokeWidth={1.9} />
              <span>Diffs</span>
            </button>

            <button
              type="button"
              onClick={() => onTabChange("preview")}
              className={`px-2.5 py-1 text-xs rounded-lg font-medium flex items-center gap-1.5 transition-colors cursor-pointer ${
                activeRightTab === "preview"
                  ? "bg-white text-stone-900 shadow-2xs font-semibold"
                  : "text-stone-500 hover:text-stone-800"
              }`}
            >
              <Eye className="w-3.5 h-3.5" strokeWidth={1.9} />
              <span>Preview</span>
            </button>
          </div>
        )}

        <button
          type="button"
          onClick={onToggleRightPanel}
          className="p-1.5 rounded-lg hover:bg-stone-100 text-stone-600 hover:text-stone-900 transition-colors cursor-pointer"
          title={isRightPanelOpen ? "Hide workspace & preview" : "Show workspace & preview"}
          aria-label="Toggle workspace panel"
        >
          {isRightPanelOpen ? (
            <PanelRightClose className="w-4 h-4" strokeWidth={1.9} />
          ) : (
            <PanelRightOpen className="w-4 h-4" strokeWidth={1.9} />
          )}
        </button>
      </div>

      {/* API Key Popover */}
      {isKeyOpen && (
        <form
          onSubmit={handleSaveKey}
          className="absolute right-2 sm:right-4 top-13 w-72 sm:w-80 p-3.5 bg-white rounded-2xl shadow-xl border border-stone-200 z-50 space-y-2.5"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-stone-900">
              Personal Gemini API Key (Optional)
            </span>
            <button
              type="button"
              onClick={() => setIsKeyOpen(false)}
              className="p-1 text-stone-400 hover:text-stone-700 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <p className="text-[11px] text-stone-500 leading-relaxed">
            Stored strictly in your device&apos;s browser localStorage. Leave blank to use the server&apos;s key.
          </p>
          <input
            type="password"
            value={draftKey}
            onChange={(e) => setDraftKey(e.target.value)}
            placeholder="AIzaSy..."
            className="w-full px-2.5 py-1.5 text-xs font-mono bg-stone-50 border border-stone-200 rounded-xl focus:outline-hidden focus:ring-1 focus:ring-orange-500"
          />
          <div className="flex justify-end gap-1.5">
            {draftKey && (
              <button
                type="button"
                onClick={() => {
                  setDraftKey("");
                  setUserApiKey("");
                  setIsKeyOpen(false);
                  toast.info("Cleared personal API key");
                }}
                className="px-2.5 py-1 text-xs text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer"
              >
                Clear
              </button>
            )}
            <button
              type="submit"
              className="px-3 py-1 text-xs font-semibold bg-stone-900 hover:bg-stone-800 text-white rounded-lg flex items-center gap-1 cursor-pointer"
            >
              <Check className="w-3 h-3" />
              Save
            </button>
          </div>
        </form>
      )}
    </header>
  );
}
