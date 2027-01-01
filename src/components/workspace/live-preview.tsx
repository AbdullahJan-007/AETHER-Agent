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

  // Full HTML document
  if (/<!doctype html/i.test(trimmed) || /<html[\s>]/i.test(trimmed)) {
    return trimmed;
  }

  // Raw HTML or SVG snippet
  if (filename?.endsWith(".html") || filename?.endsWith(".svg")) {
    return buildTailwindShell(trimmed);
  }

  // React / TSX / JSX: extract JSX inside return ( ... )
  const returnMatch = trimmed.match(/return\s*\(\s*([\s\S]*?)\s*\)\s*;?\s*\}/);
  if (returnMatch && returnMatch[1]) {
    const jsx = returnMatch[1]
      .replace(/\bclassName=/g, "class=")
      .replace(/\{`([^`]*)`\}/g, "$1")
      .replace(/\{\/\*[\s\S]*?\*\/\}/g, "");
    return buildTailwindShell(jsx);
  }

  // Markdown fenced html / tsx / jsx block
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
    body { margin: 0; font-family: Inter, system-ui, -apple-system, sans-serif; background: #fafaf9; color: #1c1917; }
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
    // 1. Check currently selected UI file
    if (selectedFile && selectedFileContent) {
      const html = extractHtmlFromCode(selectedFileContent, selectedFile);
      if (html) return { label: selectedFile, html };
    }

    // 2. Check staged diffs for UI files
    for (let i = stagedDiffs.length - 1; i >= 0; i--) {
      const diff = stagedDiffs[i];
      if (diff.newContent && /\.(html|tsx|jsx|svg)$/i.test(diff.filePath)) {
        const html = extractHtmlFromCode(diff.newContent, diff.filePath);
        if (html) return { label: `${diff.filePath} (Staged)`, html };
      }
    }

    // 3. Check latest assistant message for HTML/JSX preview block
    if (latestAssistantContent) {
      const html = extractHtmlFromCode(latestAssistantContent, "chat-preview.tsx");
      if (html) return { label: "Latest AI UI Response", html };
    }

    // 4. Fallback to virtualFiles entry page (e.g. src/app/page.tsx or index.html)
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
    <div className="flex flex-col h-full bg-stone-50/70 select-none text-xs">
      {/* Preview Toolbar */}
      <div className="p-2 border-b border-[#E5E3DC] bg-[#F4F3EF] flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-1.5 min-w-0">
          <Eye className="w-3.5 h-3.5 text-[#0F766E] shrink-0" strokeWidth={1.8} aria-hidden="true" />
          <span className="font-mono text-[11px] font-medium text-[#18181B] truncate">
            {previewTarget?.label || "No UI Preview"}
          </span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <div className="flex items-center bg-stone-100 rounded-lg p-0.5 border border-stone-200/70">
            <button
              type="button"
              onClick={() => setViewport("mobile")}
              className={`p-1 rounded-md cursor-pointer transition-colors ${
                viewport === "mobile"
                  ? "bg-white text-orange-600 shadow-2xs"
                  : "text-stone-500 hover:text-stone-800"
              }`}
              title="Mobile preview (375px)"
            >
              <Smartphone className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setViewport("tablet")}
              className={`p-1 rounded-md cursor-pointer transition-colors ${
                viewport === "tablet"
                  ? "bg-white text-orange-600 shadow-2xs"
                  : "text-stone-500 hover:text-stone-800"
              }`}
              title="Tablet preview (768px)"
            >
              <Tablet className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setViewport("desktop")}
              className={`p-1 rounded-md cursor-pointer transition-colors ${
                viewport === "desktop"
                  ? "bg-white text-orange-600 shadow-2xs"
                  : "text-stone-500 hover:text-stone-800"
              }`}
              title="Full width preview"
            >
              <Monitor className="w-3.5 h-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => setReloadKey((k) => k + 1)}
            className="p-1.5 rounded-lg hover:bg-stone-100 text-stone-500 hover:text-stone-800 cursor-pointer"
            title="Reload preview"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Sandboxed Iframe Canvas */}
      <div className="flex-1 overflow-auto p-2 sm:p-3 flex justify-center items-stretch bg-stone-100/70">
        {previewTarget ? (
          <iframe
            key={`${previewTarget.label}-${reloadKey}`}
            title="AETHER Live UI Preview"
            sandbox="allow-scripts"
            srcDoc={previewTarget.html}
            className={`${frameWidth} h-full min-h-[320px] bg-white rounded-xl border border-stone-200 shadow-sm transition-all duration-200`}
          />
        ) : (
          <div className="flex flex-col items-center justify-center text-center p-8 max-w-xs text-stone-400">
            <div className="w-10 h-10 rounded-2xl bg-orange-50 border border-orange-200/70 flex items-center justify-center mb-3">
              <Sparkles className="w-5 h-5 text-orange-500" />
            </div>
            <p className="text-xs font-semibold text-stone-700">Live UI Preview Ready</p>
            <p className="text-[11px] text-stone-500 mt-1 leading-relaxed">
              Select any HTML/TSX file or ask AETHER to design a UI component—it renders interactively right here.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
