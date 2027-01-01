"use client";

import React, { useState, useEffect, useRef } from "react";
import {
  Folder,
  FolderOpen,
  FolderPlus,
  Upload,
  Download,
  RefreshCw,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import {
  hydrateStoredBrowserWorkspace,
  useWorkstationStore,
} from "@/store/workstation-store";
import {
  DEFAULT_STARTER_FILES,
  pickBrowserDirectory,
  readUploadedFiles,
  downloadVirtualWorkspaceZip,
} from "@/lib/workspace/browser-fs";
import { IconButton } from "@/components/ui/icon-button";
import { toast } from "sonner";

function isLocalhostBrowser(): boolean {
  if (typeof window === "undefined") return true;
  const h = window.location.hostname.toLowerCase();
  return h === "localhost" || h === "127.0.0.1" || h === "::1" || h === "[::1]";
}

/**
 * Compact 1-line workspace bar (`h-10`) on mobile (< 640px) so chat keeps >= 70% vertical height.
 * Zero pill badges; crisp hairline controls using Obsidian Studio tokens.
 */
export function ProjectSwitcher() {
  const {
    projectRoot,
    workspaceMode,
    virtualFiles,
    fileTree,
    isLoadingTree,
    setProjectRoot,
    setWorkspaceMode,
    setBrowserWorkspace,
    setFileTree,
    setLoadingTree,
  } = useWorkstationStore();

  const [inputPath, setInputPath] = useState(projectRoot);
  const [isValid, setIsValid] = useState<boolean | null>(null);
  const [isMobileExpanded, setIsMobileExpanded] = useState(false);
  const uploadInputRef = useRef<HTMLInputElement | null>(null);

  const loadDiskWorkspace = async (targetPath: string, silent = false) => {
    const queryPath = targetPath && targetPath.trim() !== "" ? targetPath.trim() : ".";
    setLoadingTree(true);
    try {
      const res = await fetch(`/api/workspace?action=tree&root=${encodeURIComponent(queryPath)}`);
      const data = await res.json();
      if (data.success) {
        const resolvedRoot = data.canonicalRoot || queryPath;
        setWorkspaceMode("disk");
        setFileTree(data.tree);
        setProjectRoot(resolvedRoot);
        setInputPath(resolvedRoot);
        setIsValid(true);
        if (!silent) toast.success(`Connected workspace (${data.tree.length} entries)`);
      } else {
        setIsValid(false);
        if (!silent) toast.error(data.error || "Failed to load project directory");
      }
    } catch {
      setIsValid(false);
      if (!silent) toast.error("Network error while connecting to local workspace");
    } finally {
      setLoadingTree(false);
    }
  };

  useEffect(() => {
    let cancelled = false;
    if (!projectRoot) {
      if (isLocalhostBrowser()) {
        void loadDiskWorkspace(".", true);
      } else {
        void hydrateStoredBrowserWorkspace().then((saved) => {
          if (cancelled) return;
          if (saved && Object.keys(saved.files).length > 0) {
            setBrowserWorkspace(saved.folderName, saved.files, null);
            setInputPath(saved.folderName);
          } else {
            setBrowserWorkspace("aether-starter", DEFAULT_STARTER_FILES, null);
            setInputPath("aether-starter");
          }
          setIsValid(true);
        });
      }
    } else {
      setInputPath(projectRoot);
    }
    return () => {
      cancelled = true;
    };
  }, [projectRoot]);

  const handleNewProject = () => {
    const name = window.prompt("New project folder name:", "my-aether-app");
    if (!name || !name.trim()) return;
    const cleanName = name.trim().replace(/[^a-zA-Z0-9-_]/g, "-");
    setBrowserWorkspace(cleanName, {
      "README.md": `# ${cleanName}\n\nCreated in AETHER Studio.\n`,
      "index.html": `<!DOCTYPE html>\n<html lang="en">\n<head>\n  <meta charset="UTF-8" />\n  <meta name="viewport" content="width=device-width, initial-scale=1.0" />\n  <title>${cleanName}</title>\n</head>\n<body class="p-8 bg-slate-950 text-slate-100">\n  <h1 class="text-2xl font-semibold">${cleanName}</h1>\n  <p class="text-slate-400 mt-2">Ready to build.</p>\n</body>\n</html>\n`,
    });
    setInputPath(cleanName);
    setIsValid(true);
    setIsMobileExpanded(false);
    toast.success(`Created "${cleanName}" (persisted in browser storage)`);
  };

  const handleOpenPcFolder = async () => {
    try {
      setLoadingTree(true);
      const { folderName, dirHandle, files } = await pickBrowserDirectory();
      setBrowserWorkspace(folderName, files, dirHandle);
      setInputPath(folderName);
      setIsValid(true);
      setIsMobileExpanded(false);
      toast.success(`Mounted "${folderName}" (${Object.keys(files).length} files)`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      if (!msg.toLowerCase().includes("abort")) {
        uploadInputRef.current?.click();
      }
    } finally {
      setLoadingTree(false);
    }
  };

  const handleUploadFolder = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) return;
    setLoadingTree(true);
    try {
      const { folderName, files } = await readUploadedFiles(fileList);
      setBrowserWorkspace(folderName, files, null);
      setInputPath(folderName);
      setIsValid(true);
      setIsMobileExpanded(false);
      toast.success(`Loaded "${folderName}" (${Object.keys(files).length} files)`);
    } catch {
      toast.error("Failed to read uploaded files");
    } finally {
      setLoadingTree(false);
      e.target.value = "";
    }
  };

  const handleDownloadZip = async () => {
    try {
      await downloadVirtualWorkspaceZip(projectRoot || "aether-workspace", virtualFiles);
      toast.success("Exported workspace ZIP");
    } catch {
      toast.error("Failed to export ZIP");
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isLocalhostBrowser()) {
      void handleOpenPcFolder();
      return;
    }
    void loadDiskWorkspace(inputPath);
  };

  const displayFolder = (projectRoot || "No workspace").split(/[\\/]/).pop() || projectRoot;
  const fileCount =
    workspaceMode === "browser" ? Object.keys(virtualFiles).length : fileTree.length;

  return (
    <div className="bg-[var(--bg-rail)]/70 border-b border-[var(--border-subtle)] select-none shrink-0">
      <input
        ref={uploadInputRef}
        type="file"
        multiple
        // @ts-expect-error webkitdirectory is standard across modern browsers
        webkitdirectory="true"
        className="hidden"
        onChange={handleUploadFolder}
      />

      {/* Mobile Compact 1-Line Bar (< 640px) */}
      <div className="flex sm:hidden items-center justify-between gap-2 px-3 h-10">
        <button
          type="button"
          onClick={() => setIsMobileExpanded((v) => !v)}
          aria-expanded={isMobileExpanded}
          className="flex items-center gap-2 min-w-0 flex-1 text-left"
        >
          <Folder className="w-3.5 h-3.5 text-[var(--accent-copper)] shrink-0" strokeWidth={1.8} aria-hidden="true" />
          <span className="font-mono text-xs text-[var(--ink-primary)] truncate">{displayFolder}</span>
          {isValid !== null && (
            <span
              aria-hidden="true"
              className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                isValid ? "bg-[#14B8A6]" : "bg-[#FB7185]"
              }`}
            />
          )}
          <span className="text-[11px] font-mono text-[var(--ink-muted)] tabular-nums shrink-0">
            {fileCount}f
          </span>
        </button>

        <IconButton
          size="sm"
          label={isMobileExpanded ? "Collapse workspace actions" : "Expand workspace actions"}
          aria-expanded={isMobileExpanded}
          onClick={() => setIsMobileExpanded((v) => !v)}
          icon={
            isMobileExpanded ? (
              <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
            )
          }
        />
      </div>

      {/* Expanded Mobile Tray OR Inline Desktop Bar */}
      <form
        onSubmit={handleSubmit}
        className={`${
          isMobileExpanded ? "flex" : "hidden"
        } sm:flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 px-3 py-2 sm:py-1.5 border-t border-[var(--border-subtle)] sm:border-t-0`}
      >
        <div className="flex items-center gap-2 flex-1 min-w-[160px]">
          <Folder
            className="hidden sm:block w-3.5 h-3.5 text-[var(--accent-copper)] shrink-0"
            strokeWidth={1.8}
            aria-hidden="true"
          />
          <input
            type="text"
            value={inputPath}
            onChange={(e) => setInputPath(e.target.value)}
            placeholder="Workspace path..."
            className="flex-1 min-w-0 bg-[var(--surface-card)] text-[var(--ink-primary)] text-xs px-2.5 py-1 rounded-lg border border-[var(--border-subtle)] focus:border-[var(--border-focus)] focus:outline-hidden font-mono placeholder:text-[var(--ink-muted)]"
          />
          <span className="hidden md:inline text-[11px] font-mono text-[var(--ink-muted)] tabular-nums shrink-0">
            {workspaceMode === "browser" ? "Device" : "Disk"} · {fileCount}
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
          <button
            type="button"
            onClick={handleNewProject}
            disabled={isLoadingTree}
            className="px-2.5 py-1 text-xs font-medium bg-[var(--surface-card)] hover:bg-[var(--surface-hover)] text-[var(--ink-primary)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] rounded-lg inline-flex items-center gap-1.5 transition-colors"
          >
            <FolderPlus className="w-3.5 h-3.5 text-[var(--ink-secondary)]" strokeWidth={1.8} aria-hidden="true" />
            <span>New</span>
          </button>

          <button
            type="button"
            onClick={handleOpenPcFolder}
            disabled={isLoadingTree}
            className="px-2.5 py-1 text-xs font-medium bg-[var(--surface-card)] hover:bg-[var(--surface-hover)] text-[var(--ink-primary)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] rounded-lg inline-flex items-center gap-1.5 transition-colors"
          >
            <FolderOpen className="w-3.5 h-3.5 text-[var(--accent-teal)]" strokeWidth={1.8} aria-hidden="true" />
            <span>Open</span>
          </button>

          <IconButton
            size="sm"
            variant="subtle"
            label="Upload folder files"
            disabled={isLoadingTree}
            onClick={() => uploadInputRef.current?.click()}
            icon={<Upload className="w-3.5 h-3.5" strokeWidth={1.8} aria-hidden="true" />}
          />

          {workspaceMode === "browser" && (
            <IconButton
              size="sm"
              variant="subtle"
              label="Export workspace as ZIP"
              onClick={handleDownloadZip}
              icon={<Download className="w-3.5 h-3.5" strokeWidth={1.8} aria-hidden="true" />}
            />
          )}

          {isLocalhostBrowser() && (
            <button
              type="submit"
              disabled={isLoadingTree}
              className="px-2.5 py-1 text-xs font-medium bg-[var(--surface-elevated)] hover:bg-[var(--surface-active)] text-[var(--ink-primary)] border border-[var(--border-strong)] rounded-lg inline-flex items-center gap-1.5 transition-colors disabled:opacity-50"
            >
              <RefreshCw
                className={`w-3 h-3 text-[#38BDF8] ${isLoadingTree ? "animate-spin" : ""}`}
                strokeWidth={2}
                aria-hidden="true"
              />
              <span>Connect</span>
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
