"use client";

import React, { useState } from "react";
import {
  FileCode,
  FileJson,
  FileText,
  Folder,
  Search,
  FilePlus,
  Trash2,
  Check,
  X,
} from "lucide-react";
import { useWorkstationStore } from "@/store/workstation-store";
import { toast } from "sonner";

export function FileTree() {
  const {
    fileTree,
    projectRoot,
    workspaceMode,
    virtualFiles,
    selectedFile,
    setSelectedFile,
    createVirtualFile,
    deleteVirtualFile,
  } = useWorkstationStore();
  const [filter, setFilter] = useState("");
  const [isCreating, setIsCreating] = useState(false);
  const [newPath, setNewPath] = useState("");

  const handleSelectFile = async (path: string) => {
    if (workspaceMode === "browser") {
      const content = virtualFiles[path];
      if (content !== undefined) {
        setSelectedFile(path, content);
      } else {
        toast.error("File not found in virtual workspace");
      }
      return;
    }

    try {
      const res = await fetch(
        `/api/workspace?action=read&file=${encodeURIComponent(path)}&root=${encodeURIComponent(
          projectRoot || "."
        )}`
      );
      const data = await res.json();
      if (data.success) {
        setSelectedFile(path, data.content);
      } else {
        toast.error(data.error || "Failed to read file");
      }
    } catch {
      toast.error("Network error while reading file");
    }
  };

  const handleCreateFile = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newPath.trim();
    if (!cleaned) return;
    try {
      createVirtualFile(cleaned, `// Created in AETHER: ${cleaned}\n`);
      toast.success(`Created ${cleaned}`);
      setNewPath("");
      setIsCreating(false);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to create file");
    }
  };

  const handleDeleteFile = (path: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (workspaceMode !== "browser") return;
    if (window.confirm(`Delete "${path}" from workspace?`)) {
      deleteVirtualFile(path);
      toast.success(`Deleted ${path}`);
    }
  };

  const filteredTree = fileTree.filter((node) =>
    node.path.toLowerCase().includes(filter.toLowerCase())
  );

  const getFileIcon = (filePath: string) => {
    if (filePath.endsWith(".ts") || filePath.endsWith(".tsx")) {
      return <FileCode className="w-3.5 h-3.5 text-[#38BDF8] shrink-0" strokeWidth={1.8} aria-hidden="true" />;
    }
    if (filePath.endsWith(".json")) {
      return <FileJson className="w-3.5 h-3.5 text-[var(--accent-copper)] shrink-0" strokeWidth={1.8} aria-hidden="true" />;
    }
    return <FileText className="w-3.5 h-3.5 text-[var(--ink-muted)] shrink-0" strokeWidth={1.8} aria-hidden="true" />;
  };

  return (
    <div className="flex flex-col h-full bg-[var(--bg-rail)] select-none text-xs">
      <div className="p-2.5 border-b border-[var(--border-subtle)] space-y-2">
        <div className="flex items-center gap-1.5">
          <div className="relative flex-1">
            <Search
              className="w-3.5 h-3.5 text-[var(--ink-muted)] absolute left-2.5 top-2.5"
              strokeWidth={1.8}
              aria-hidden="true"
            />
            <input
              type="text"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              placeholder="Search files..."
              className="w-full bg-[var(--surface-card)] text-[var(--ink-primary)] pl-8 pr-2.5 py-1.5 rounded-lg border border-[var(--border-subtle)] text-xs focus:border-[var(--border-focus)] focus:outline-hidden placeholder:text-[var(--ink-muted)]"
            />
          </div>

          <button
            type="button"
            onClick={() => setIsCreating((v) => !v)}
            aria-label="Create new file or folder"
            title="Create new file or folder (e.g. src/components/Button.tsx)"
            className="p-2 rounded-lg bg-[var(--accent-teal-tint)] hover:bg-[#14B8A6]/20 text-[var(--accent-teal)] border border-[#14B8A6]/30 transition-colors shrink-0"
          >
            <FilePlus className="w-3.5 h-3.5" strokeWidth={2} aria-hidden="true" />
          </button>
        </div>

        {isCreating && (
          <form onSubmit={handleCreateFile} className="flex items-center gap-1.5">
            <input
              type="text"
              value={newPath}
              onChange={(e) => setNewPath(e.target.value)}
              placeholder="e.g. src/components/Card.tsx"
              autoFocus
              className="flex-1 bg-[var(--surface-card)] text-[var(--ink-primary)] px-2.5 py-1.5 rounded-lg border border-[var(--border-focus)] text-xs font-mono focus:outline-hidden placeholder:text-[var(--ink-muted)]"
            />
            <button
              type="submit"
              className="studio-cta p-1.5 rounded-lg"
              aria-label="Create file"
              title="Create"
            >
              <Check className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => {
                setIsCreating(false);
                setNewPath("");
              }}
              className="p-1.5 rounded-lg hover:bg-[var(--surface-hover)] text-[var(--ink-secondary)]"
              aria-label="Cancel"
              title="Cancel"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </form>
        )}
      </div>

      <div className="flex-1 overflow-y-auto p-1.5 space-y-0.5">
        {filteredTree.length === 0 ? (
          <div className="p-6 text-center text-[var(--ink-muted)] text-xs">
            {fileTree.length === 0
              ? "No files detected. Create a file or open a folder."
              : "No matching files."}
          </div>
        ) : (
          filteredTree.map((item) => {
            const isSelected = selectedFile === item.path;
            const isDir = item.type === "directory";

            return (
              <div
                key={item.path}
                onClick={() => !isDir && handleSelectFile(item.path)}
                className={`group flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg transition-colors font-mono text-[11px] cursor-pointer border ${
                  isSelected
                    ? "bg-[var(--accent-tint)] text-[var(--ink-primary)] font-medium border-[var(--accent-border)]"
                    : "text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)] border-transparent"
                } ${isDir ? "font-semibold text-[var(--ink-primary)]" : ""}`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  {isDir ? (
                    <Folder className="w-3.5 h-3.5 text-[var(--accent-copper)] shrink-0" strokeWidth={1.8} aria-hidden="true" />
                  ) : (
                    getFileIcon(item.path)
                  )}
                  <span className="truncate">{item.path}</span>
                </div>

                {!isDir && workspaceMode === "browser" && (
                  <button
                    type="button"
                    onClick={(e) => handleDeleteFile(item.path, e)}
                    className="opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-[var(--status-error-bg)] text-[var(--ink-muted)] hover:text-[var(--status-error)] transition-opacity shrink-0"
                    aria-label="Delete file"
                    title="Delete file"
                  >
                    <Trash2 className="w-3 h-3" aria-hidden="true" />
                  </button>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
