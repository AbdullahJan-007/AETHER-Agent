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
      return <FileCode className="w-3.5 h-3.5 text-blue-500 shrink-0" strokeWidth={1.9} />;
    }
    if (filePath.endsWith(".json")) {
      return <FileJson className="w-3.5 h-3.5 text-amber-500 shrink-0" strokeWidth={1.9} />;
    }
    return <FileText className="w-3.5 h-3.5 text-stone-400 shrink-0" strokeWidth={1.9} />;
  };

  return (
    <div className="flex flex-col h-full bg-white/70 select-none text-xs">
      <div className="p-2.5 border-b border-stone-200/70 space-y-2">
        <div className="flex items-center gap-1.5">
          <div className="relative flex-1">
            <Search
              className="w-3.5 h-3.5 text-stone-400 absolute left-2.5 top-2.5"
              strokeWidth={1.9}
            />
            <input
              type="text"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              placeholder="Search files..."
              className="w-full bg-[#F4F3EF] text-[#18181B] pl-8 pr-2.5 py-1.5 rounded-lg border border-[#E5E3DC] text-xs focus:bg-white focus:border-[#0F766E] focus:outline-hidden placeholder:text-[#71717A]"
            />
          </div>

          <button
            type="button"
            onClick={() => setIsCreating((v) => !v)}
            aria-label="Create new file or folder"
            title="Create new file or folder (e.g. src/components/Button.tsx)"
            className="p-2 rounded-lg bg-[#F0FDFA] hover:bg-[#CCFBF1] text-[#0F766E] border border-[#CCFBF1] transition-colors shrink-0"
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
              className="flex-1 bg-white text-[#18181B] px-2.5 py-1.5 rounded-lg border border-[#0F766E] text-xs font-mono focus:outline-hidden"
            />
            <button
              type="submit"
              className="p-1.5 rounded-lg bg-[#0F766E] hover:bg-[#115E59] text-white"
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
              className="p-1.5 rounded-lg hover:bg-stone-200 text-stone-500 cursor-pointer"
              title="Cancel"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </form>
        )}
      </div>

      <div className="flex-1 overflow-y-auto p-1.5 space-y-0.5">
        {filteredTree.length === 0 ? (
          <div className="p-6 text-center text-stone-400 text-xs">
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
                className={`group flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg transition-colors font-mono text-[11px] cursor-pointer ${
                  isSelected
                    ? "bg-orange-50 text-orange-950 font-semibold border border-orange-200/80"
                    : "text-stone-700 hover:bg-stone-100/80"
                } ${isDir ? "font-semibold text-stone-900" : ""}`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  {isDir ? (
                    <Folder className="w-3.5 h-3.5 text-amber-500 shrink-0" strokeWidth={1.9} />
                  ) : (
                    getFileIcon(item.path)
                  )}
                  <span className="truncate">{item.path}</span>
                </div>

                {!isDir && workspaceMode === "browser" && (
                  <button
                    type="button"
                    onClick={(e) => handleDeleteFile(item.path, e)}
                    className="opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-rose-100 text-stone-400 hover:text-rose-600 transition-opacity cursor-pointer shrink-0"
                    title="Delete file"
                  >
                    <Trash2 className="w-3 h-3" />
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
