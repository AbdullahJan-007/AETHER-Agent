"use client";

import React, { useMemo, useState } from "react";
import { Monitor, Tablet, Smartphone, RefreshCw, Sparkles, Eye } from "lucide-react";
import { useWorkstationStore } from "@/store/workstation-store";

interface LivePreviewProps {
  latestAssistantContent?: string;
}

type ViewportSize = "desktop" | "tablet" | "mobile";

function extractHtmlFromCode(source: string, filename?: string | null): string | null {
  const trimmed = source.trim();
  if (!trimmed) return null;

  if (/<!doctype html/i.test(trimmed) || /<html[\s>]/i.test(trimmed)) {
    return trimmed;
  }

  if (filename?.endsWith(".html") || filename?.endsWith(".svg")) {
    return buildTailwindShell(trimmed);
  }

  const returnMatch = trimmed.match(/return\s*\(\s*([\s\S]*?)\s*\)\s*;?\s*\}/);
  if (returnMatch && returnMatch[1]) {
    const jsx = returnMatch[1]
      .replace(/\bclassName=/g, "class=")
      .replace(/\{`([^`]*)`\}/g, "$1")
      .replace(/\{\/\*[\s\S]*?\*\/\}/g, "");
    return buildTailwindShell(jsx);
  }

  const fenceMatch = trimmed.match(/```(?:html|tsx|jsx)\s*\n([\s\S]*?)```/i);
  if (fenceMatch && fenceMatch[1]) {
    return extractHtmlFromCode(fenceMatch[1], "preview.tsx");
  }

  return null;
}

function buildTailwindShell(bodyHtml: string): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <script src="https://cdn.tailwindcss.com"></script>
  <style>
    body { margin: 0; font-family: Inter, system-ui, -apple-system, sans-serif; background: #0B0D12; color: #F3F5F9; }
  </style>
</head>
<body class="min-h-screen antialiased">
  ${bodyHtml}
</body>
</html>`;
}

export function LivePreview({ latestAssistantContent = "" }: LivePreviewProps) {
  const { selectedFile, selectedFileContent, stagedDiffs, virtualFiles } =
    useWorkstationStore();
  const [viewport, setViewport] = useState<ViewportSize>("desktop");
  const [reloadKey, setReloadKey] = useState(0);

  const previewTarget = useMemo(() => {
    if (selectedFile && selectedFileContent) {
      const html = extractHtmlFromCode(selectedFileContent, selectedFile);
      if (html) return { label: selectedFile, html };
    }

    for (let i = stagedDiffs.length - 1; i >= 0; i--) {
      const diff = stagedDiffs[i];
      if (diff.newContent && /\.(html|tsx|jsx|svg)$/i.test(diff.filePath)) {
        const html = extractHtmlFromCode(diff.newContent, diff.filePath);
        if (html) return { label: `${diff.filePath} (Staged)`, html };
      }
    }

    if (latestAssistantContent) {
      const html = extractHtmlFromCode(latestAssistantContent, "chat-preview.tsx");
      if (html) return { label: "Latest AI UI Response", html };
    }

    const entryKey = Object.keys(virtualFiles).find((k) =>
      /(index\.html|page\.tsx|App\.tsx)$/i.test(k)
    );
    if (entryKey && virtualFiles[entryKey]) {
      const html = extractHtmlFromCode(virtualFiles[entryKey], entryKey);
      if (html) return { label: entryKey, html };
    }

    return null;
  }, [selectedFile, selectedFileContent, stagedDiffs, latestAssistantContent, virtualFiles]);

  const frameWidth =
    viewport === "mobile"
      ? "w-[375px] max-w-full"
      : viewport === "tablet"
      ? "w-[768px] max-w-full"
      : "w-full";

  return (
    <div className="flex flex-col h-full bg-[var(--bg-rail)] select-none text-xs">
      <div className="p-2 border-b border-[var(--border-subtle)] bg-[var(--surface-card)] flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-1.5 min-w-0">
          <Eye className="w-3.5 h-3.5 text-[var(--accent-teal)] shrink-0" strokeWidth={1.8} aria-hidden="true" />
          <span className="font-mono text-[11px] font-medium text-[var(--ink-primary)] truncate">
            {previewTarget?.label || "No UI Preview"}
          </span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <div className="flex items-center bg-[var(--surface-subtle)] rounded-lg p-0.5 border border-[var(--border-subtle)]">
            <button
              type="button"
              onClick={() => setViewport("mobile")}
              aria-label="Mobile preview (375px)"
              className={`p-1 rounded-md transition-colors ${
                viewport === "mobile"
                  ? "bg-[var(--surface-elevated)] text-[#38BDF8]"
                  : "text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
              }`}
              title="Mobile preview (375px)"
            >
              <Smartphone className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setViewport("tablet")}
              aria-label="Tablet preview (768px)"
              className={`p-1 rounded-md transition-colors ${
                viewport === "tablet"
                  ? "bg-[var(--surface-elevated)] text-[#38BDF8]"
                  : "text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
              }`}
              title="Tablet preview (768px)"
            >
              <Tablet className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setViewport("desktop")}
              aria-label="Full width preview"
              className={`p-1 rounded-md transition-colors ${
                viewport === "desktop"
                  ? "bg-[var(--surface-elevated)] text-[#38BDF8]"
                  : "text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
              }`}
              title="Full width preview"
            >
              <Monitor className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => setReloadKey((k) => k + 1)}
            aria-label="Reload preview"
            className="p-1.5 rounded-lg hover:bg-[var(--surface-hover)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
            title="Reload preview"
          >
            <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-auto p-2 sm:p-3 flex justify-center items-stretch bg-[var(--bg-canvas)]">
        {previewTarget ? (
          <iframe
            key={`${previewTarget.label}-${reloadKey}`}
            title="AETHER Live UI Preview"
            sandbox="allow-scripts"
            srcDoc={previewTarget.html}
            className={`${frameWidth} h-full min-h-[320px] bg-white rounded-xl border border-[var(--border-strong)] shadow-lg transition-all duration-200`}
          />
        ) : (
          <div className="flex flex-col items-center justify-center text-center p-8 max-w-xs text-[var(--ink-muted)]">
            <div className="w-10 h-10 rounded-xl bg-[var(--accent-tint)] border border-[var(--accent-border)] flex items-center justify-center mb-3">
              <Sparkles className="w-5 h-5 text-[#38BDF8]" aria-hidden="true" />
            </div>
            <p className="text-xs font-semibold text-[var(--ink-primary)]">Live UI Preview Ready</p>
            <p className="text-[11px] text-[var(--ink-secondary)] mt-1 leading-relaxed">
              Select any HTML/TSX file or ask AETHER to design a UI component—it renders interactively here.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
