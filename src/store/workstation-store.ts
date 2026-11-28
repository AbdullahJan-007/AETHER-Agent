"use client";

import { useState, useEffect } from "react";
import type { FileNode, StagedDiff } from "@/lib/workspace/diff-calculator";
import { buildVirtualFileTree, isSensitiveRelativePath } from "@/lib/workspace/browser-fs";

export interface TerminalLogEntry {
  id: string;
  command: string;
  stdout: string;
  stderr: string;
  exitCode: number;
  timestamp: number;
}

export type WorkspaceMode = "disk" | "browser";

export interface WorkstationState {
  projectRoot: string;
  workspaceMode: WorkspaceMode;
  virtualFiles: Record<string, string>;
  dirHandle: unknown | null;
  userApiKey: string;
  selectedModel: string;
  fileTree: FileNode[];
  selectedFile: string | null;
  selectedFileContent: string | null;
  stagedDiffs: StagedDiff[];
  terminalLogs: TerminalLogEntry[];
  isTerminalRunning: boolean;
  isLoadingTree: boolean;
}

type Listener = () => void;
const listeners = new Set<Listener>();

const API_KEY_STORAGE = "aether:user_api_key:v1";
const MODEL_STORAGE = "aether:selected_model:v1";
const WORKSPACE_STORAGE = "aether:workspace:v1";

export const AVAILABLE_MODELS = [
  { id: "gemini-3.5-flash-lite", label: "Gemini 3.5 Flash-Lite", tag: "Ultra Fast" },
  { id: "gemini-3.1-flash-lite", label: "Gemini 3.1 Flash-Lite", tag: "Fast" },
  { id: "gemini-3.8-flash", label: "Gemini 3.8 Flash", tag: "Balanced" },
  { id: "gemini-4-argon", label: "Gemini 4 Argon", tag: "Deep Reasoning" },
] as const;

function loadStoredApiKey(): string {
  if (typeof window === "undefined") return "";
  try {
    return window.localStorage.getItem(API_KEY_STORAGE) || "";
  } catch {
    return "";
  }
}

function loadStoredModel(): string {
  if (typeof window === "undefined") return "gemini-3.5-flash-lite";
  try {
    return window.localStorage.getItem(MODEL_STORAGE) || "gemini-3.5-flash-lite";
  } catch {
    return "gemini-3.5-flash-lite";
  }
}

export function loadStoredBrowserWorkspace(): {
  folderName: string;
  files: Record<string, string>;
} | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(WORKSPACE_STORAGE);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (
      parsed &&
      typeof parsed.folderName === "string" &&
      parsed.files &&
      typeof parsed.files === "object"
    ) {
      return { folderName: parsed.folderName, files: parsed.files };
    }
    return null;
  } catch {
    return null;
  }
}

function persistBrowserWorkspace(folderName: string, files: Record<string, string>) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      WORKSPACE_STORAGE,
      JSON.stringify({ folderName, files })
    );
  } catch {
    // Ignore localStorage quota exceeded for very large folders
  }
}

let state: WorkstationState = {
  projectRoot: "",
  workspaceMode: "disk",
  virtualFiles: {},
  dirHandle: null,
  userApiKey: "",
  selectedModel: "gemini-3.5-flash-lite",
  fileTree: [],
  selectedFile: null,
  selectedFileContent: null,
  stagedDiffs: [],
  terminalLogs: [],
  isTerminalRunning: false,
  isLoadingTree: false,
};

function notify() {
  listeners.forEach((l) => l());
}

export const workstationStore = {
  getState: () => state,

  setProjectRoot: (root: string) => {
    state = { ...state, projectRoot: root };
    notify();
  },

  setWorkspaceMode: (mode: WorkspaceMode) => {
    state = { ...state, workspaceMode: mode };
    notify();
  },

  setBrowserWorkspace: (
    folderName: string,
    files: Record<string, string>,
    dirHandle: unknown | null = null
  ) => {
    const tree = buildVirtualFileTree(files);
    state = {
      ...state,
      projectRoot: folderName,
      workspaceMode: "browser",
      virtualFiles: files,
      dirHandle,
      fileTree: tree,
      selectedFile: null,
      selectedFileContent: null,
    };
    persistBrowserWorkspace(folderName, files);
    notify();
  },

  updateVirtualFiles: (updates: Record<string, string>) => {
    const merged = { ...state.virtualFiles, ...updates };
    const tree = buildVirtualFileTree(merged);
    state = {
      ...state,
      virtualFiles: merged,
      fileTree: tree,
    };
    persistBrowserWorkspace(state.projectRoot || "aether-workspace", merged);
    notify();
  },

  createVirtualFile: (rawPath: string, content = "") => {
    const clean = rawPath.replace(/\\/g, "/").replace(/^\/+/, "").trim();
    if (!clean || clean.includes("..") || isSensitiveRelativePath(clean)) {
      throw new Error("Invalid or restricted file path.");
    }
    const merged = { ...state.virtualFiles, [clean]: content };
    const tree = buildVirtualFileTree(merged);
    state = {
      ...state,
      workspaceMode: "browser",
      projectRoot: state.projectRoot || "my-workspace",
      virtualFiles: merged,
      fileTree: tree,
      selectedFile: clean,
      selectedFileContent: content,
    };
    persistBrowserWorkspace(state.projectRoot, merged);
    notify();
  },

  deleteVirtualFile: (filePath: string) => {
    const next = { ...state.virtualFiles };
    delete next[filePath];
    const tree = buildVirtualFileTree(next);
    state = {
      ...state,
      virtualFiles: next,
      fileTree: tree,
      selectedFile: state.selectedFile === filePath ? null : state.selectedFile,
      selectedFileContent: state.selectedFile === filePath ? null : state.selectedFileContent,
    };
    persistBrowserWorkspace(state.projectRoot || "aether-workspace", next);
    notify();
  },

  setUserApiKey: (key: string) => {
    const trimmed = key.trim();
    state = { ...state, userApiKey: trimmed };
    if (typeof window !== "undefined") {
      try {
        if (trimmed) window.localStorage.setItem(API_KEY_STORAGE, trimmed);
        else window.localStorage.removeItem(API_KEY_STORAGE);
      } catch {
        // Ignore storage error
      }
    }
    notify();
  },

  setSelectedModel: (modelId: string) => {
    const trimmed = modelId.trim() || "gemini-3.5-flash-lite";
    state = { ...state, selectedModel: trimmed };
    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem(MODEL_STORAGE, trimmed);
      } catch {
        // Ignore storage error
      }
    }
    notify();
  },

  setFileTree: (tree: FileNode[]) => {
    state = { ...state, fileTree: tree };
    notify();
  },

  setSelectedFile: (file: string | null, content: string | null = null) => {
    state = { ...state, selectedFile: file, selectedFileContent: content };
    notify();
  },

  addStagedDiff: (diff: StagedDiff) => {
    const existing = state.stagedDiffs.filter((d) => d.filePath !== diff.filePath);
    state = { ...state, stagedDiffs: [...existing, diff] };
    notify();
  },

  removeStagedDiff: (filePath: string) => {
    state = {
      ...state,
      stagedDiffs: state.stagedDiffs.filter((d) => d.filePath !== filePath),
    };
    notify();
  },

  clearStagedDiffs: () => {
    state = { ...state, stagedDiffs: [] };
    notify();
  },

  addTerminalLog: (entry: Omit<TerminalLogEntry, "id" | "timestamp">) => {
    const newLog: TerminalLogEntry = {
      ...entry,
      id: Math.random().toString(36).substring(2, 9),
      timestamp: Date.now(),
    };
    state = { ...state, terminalLogs: [newLog, ...state.terminalLogs] };
    notify();
  },

  setTerminalRunning: (running: boolean) => {
    state = { ...state, isTerminalRunning: running };
    notify();
  },

  setLoadingTree: (loading: boolean) => {
    state = { ...state, isLoadingTree: loading };
    notify();
  },
};

export function useWorkstationStore() {
  const [, setTick] = useState(0);

  useEffect(() => {
    const storedKey = loadStoredApiKey();
    const storedModel = loadStoredModel();
    let changed = false;
    if (storedKey && !state.userApiKey) {
      state = { ...state, userApiKey: storedKey };
      changed = true;
    }
    if (storedModel && state.selectedModel !== storedModel) {
      state = { ...state, selectedModel: storedModel };
      changed = true;
    }
    if (changed) setTick((t) => t + 1);

    const listener = () => setTick((t) => t + 1);
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  }, []);

  return {
    ...state,
    ...workstationStore,
  };
}
