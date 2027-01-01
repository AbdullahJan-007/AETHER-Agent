"use client";

import React, { useState, useEffect, useRef } from "react";
import {
  Plus,
  Search,
  MessageSquare,
  FolderGit2,
  Trash2,
  Edit2,
  Check,
  X,
  Download,
  Upload,
} from "lucide-react";
import { AetherLogo } from "@/components/ui/aether-logo";
import { IconButton } from "@/components/ui/icon-button";
import type { ConversationSummary } from "@/lib/types/conversation";

interface SidebarProps {
  conversations: ConversationSummary[];
  activeId: string | null;
  onSelectConversation: (id: string) => void;
  onNewChat: () => void;
  onRenameConversation: (id: string, newTitle: string) => void;
  onDeleteConversation: (id: string) => void;
  onExportChats?: () => void;
  onImportChats?: (file: File) => void;
  onCloseMobile?: () => void;
  currentProject: string;
}

export function Sidebar({
  conversations,
  activeId,
  onSelectConversation,
  onNewChat,
  onRenameConversation,
  onDeleteConversation,
  onExportChats,
  onImportChats,
  onCloseMobile,
  currentProject,
}: SidebarProps) {
  const [search, setSearch] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const importInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "n") {
        e.preventDefault();
        onNewChat();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onNewChat]);

  const filtered = conversations.filter((c) =>
    c.title.toLowerCase().includes(search.toLowerCase())
  );

  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const yesterdayStart = todayStart - 86400000;

  const today: ConversationSummary[] = [];
  const yesterday: ConversationSummary[] = [];
  const older: ConversationSummary[] = [];

  for (const item of filtered) {
    const t = new Date(item.updatedAt).getTime();
    if (t >= todayStart) today.push(item);
    else if (t >= yesterdayStart) yesterday.push(item);
    else older.push(item);
  }

  const startEditing = (id: string, current: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingId(id);
    setEditTitle(current);
  };

  const saveEditing = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (editTitle.trim()) onRenameConversation(id, editTitle.trim());
    setEditingId(null);
  };

  const cancelEditing = (e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingId(null);
  };

  const handleDelete = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (window.confirm("Delete this conversation?")) {
      onDeleteConversation(id);
    }
  };

  const renderGroup = (label: string, items: ConversationSummary[]) => {
    if (items.length === 0) return null;
    return (
      <div className="mb-4">
        <div className="px-2.5 py-1 text-[11px] font-medium text-[var(--ink-muted)]">
          {label}
        </div>
        <div className="space-y-0.5 mt-0.5">
          {items.map((item) => {
            const isActive = item.id === activeId;
            const isEditing = item.id === editingId;

            return (
              <div
                key={item.id}
                onClick={() => {
                  onSelectConversation(item.id);
                  onCloseMobile?.();
                }}
                className={`group flex items-center justify-between px-2.5 py-2 rounded-lg text-xs cursor-pointer transition-colors border ${
                  isActive
                    ? "bg-[var(--surface-card)] border-[var(--border-strong)] text-[var(--ink-primary)] font-medium"
                    : "text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)] border-transparent"
                }`}
              >
                <div className="flex items-center gap-2 truncate min-w-0 mr-1">
                  <MessageSquare
                    className={`w-3.5 h-3.5 shrink-0 ${
                      isActive ? "text-[var(--accent-teal)]" : "text-[var(--ink-muted)]"
                    }`}
                    strokeWidth={1.8}
                    aria-hidden="true"
                  />

                  {isEditing ? (
                    <input
                      type="text"
                      value={editTitle}
                      onChange={(e) => setEditTitle(e.target.value)}
                      onClick={(e) => e.stopPropagation()}
                      className="w-full bg-[var(--surface-elevated)] px-1.5 py-0.5 border border-[var(--border-focus)] rounded text-xs text-[var(--ink-primary)] focus:outline-hidden"
                      autoFocus
                    />
                  ) : (
                    <span className="truncate">{item.title}</span>
                  )}
                </div>

                <div className="flex items-center gap-0.5 shrink-0">
                  {isEditing ? (
                    <>
                      <button
                        type="button"
                        onClick={(e) => saveEditing(item.id, e)}
                        aria-label="Save title"
                        className="p-1 hover:bg-[var(--status-success-bg)] rounded text-[var(--status-success)]"
                      >
                        <Check className="w-3 h-3" strokeWidth={2} aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={cancelEditing}
                        aria-label="Cancel rename"
                        className="p-1 hover:bg-[var(--surface-active)] rounded text-[var(--ink-secondary)]"
                      >
                        <X className="w-3 h-3" strokeWidth={2} aria-hidden="true" />
                      </button>
                    </>
                  ) : (
                    <div className="flex lg:hidden lg:group-hover:flex items-center gap-0.5">
                      <button
                        type="button"
                        onClick={(e) => startEditing(item.id, item.title, e)}
                        className="p-1 hover:bg-[var(--surface-active)] rounded text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
                        aria-label="Rename conversation"
                        title="Rename"
                      >
                        <Edit2 className="w-3 h-3" strokeWidth={1.8} aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => handleDelete(item.id, e)}
                        className="p-1 hover:bg-[var(--status-error-bg)] rounded text-[var(--ink-muted)] hover:text-[var(--status-error)]"
                        aria-label="Delete conversation"
                        title="Delete"
                      >
                        <Trash2 className="w-3 h-3" strokeWidth={1.8} aria-hidden="true" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <aside className="w-[86vw] max-w-[300px] lg:w-64 h-full flex flex-col bg-[var(--bg-rail)] border-r border-[var(--border-subtle)] select-none shadow-2xl lg:shadow-none">
      {/* Brand Header */}
      <div className="h-12 px-3.5 border-b border-[var(--border-subtle)] flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2.5">
          <AetherLogo size={24} />
          <span className="text-sm font-semibold tracking-wider text-[var(--ink-primary)]">
            AETHER
          </span>
        </div>

        {onCloseMobile && (
          <div className="lg:hidden">
            <IconButton
              size="sm"
              label="Close sidebar"
              onClick={onCloseMobile}
              icon={<X className="w-4 h-4" aria-hidden="true" />}
            />
          </div>
        )}
      </div>

      {/* New Session & Search */}
      <div className="p-3 space-y-2 shrink-0">
        <button
          type="button"
          onClick={() => {
            onNewChat();
            onCloseMobile?.();
          }}
          className="studio-cta w-full px-3 py-2 rounded-lg text-xs font-medium flex items-center justify-between shadow-sm transition-opacity"
        >
          <span className="flex items-center gap-2">
            <Plus className="w-3.5 h-3.5" strokeWidth={2.2} aria-hidden="true" />
            <span>New Session</span>
          </span>
          <kbd className="hidden sm:inline text-[11px] font-mono opacity-80">Ctrl+N</kbd>
        </button>

        <div className="relative">
          <Search
            className="w-3.5 h-3.5 text-[var(--ink-muted)] absolute left-2.5 top-2.5"
            strokeWidth={1.8}
            aria-hidden="true"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search sessions..."
            className="w-full pl-8 pr-2.5 py-1.5 text-xs rounded-lg bg-[var(--surface-card)] border border-[var(--border-subtle)] text-[var(--ink-primary)] focus:border-[var(--border-focus)] focus:outline-hidden placeholder:text-[var(--ink-muted)]"
          />
        </div>
      </div>

      {/* Conversations List */}
      <div className="flex-1 overflow-y-auto px-2 py-1">
        {filtered.length === 0 ? (
          <div className="text-center py-8 text-xs text-[var(--ink-muted)]">
            {search ? "No matching sessions" : "No sessions yet"}
          </div>
        ) : (
          <>
            {renderGroup("Today", today)}
            {renderGroup("Yesterday", yesterday)}
            {renderGroup("Older", older)}
          </>
        )}
      </div>

      {/* Footer: Export/Import & Active Project */}
      <div className="p-3 border-t border-[var(--border-subtle)] bg-[var(--bg-canvas)]/60 text-xs space-y-2 shrink-0">
        {(onExportChats || onImportChats) && (
          <div className="flex items-center gap-1.5">
            {onExportChats && (
              <button
                type="button"
                onClick={onExportChats}
                className="flex-1 px-2 py-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-card)] hover:bg-[var(--surface-hover)] hover:border-[var(--border-strong)] text-[var(--ink-primary)] text-[11px] font-medium flex items-center justify-center gap-1.5 transition-colors"
                title="Export chat history as JSON"
              >
                <Download className="w-3 h-3 text-[var(--ink-secondary)]" aria-hidden="true" />
                <span>Export</span>
              </button>
            )}
            {onImportChats && (
              <>
                <input
                  ref={importInputRef}
                  type="file"
                  accept="application/json,.json"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) onImportChats(f);
                    e.target.value = "";
                  }}
                />
                <button
                  type="button"
                  onClick={() => importInputRef.current?.click()}
                  className="flex-1 px-2 py-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-card)] hover:bg-[var(--surface-hover)] hover:border-[var(--border-strong)] text-[var(--ink-primary)] text-[11px] font-medium flex items-center justify-center gap-1.5 transition-colors"
                  title="Import chat history from JSON"
                >
                  <Upload className="w-3 h-3 text-[var(--ink-secondary)]" aria-hidden="true" />
                  <span>Import</span>
                </button>
              </>
            )}
          </div>
        )}

        <div className="flex items-center gap-2 text-[var(--ink-secondary)] truncate">
          <FolderGit2 className="w-3.5 h-3.5 text-[var(--accent-copper)] shrink-0" strokeWidth={1.8} aria-hidden="true" />
          <span className="truncate font-mono text-[11px]" title={currentProject}>
            {currentProject.split(/[\\/]/).pop() || "No workspace"}
          </span>
        </div>
      </div>
    </aside>
  );
}
