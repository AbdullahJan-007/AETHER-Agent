"use client";

import React, { useState } from "react";
import { Copy, Check } from "lucide-react";

export interface CodeBlockProps {
  code: string;
  language?: string;
  filename?: string;
}

/**
 * Contained dark code block with 1-click copy and strict horizontal scroll containment
 * so long code lines never break mobile viewports.
 */
export function CodeBlock({ code, language, filename }: CodeBlockProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(code).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="my-2.5 rounded-lg border border-[#3F3F46] bg-[#18181B] overflow-hidden max-w-full">
      <div className="h-8 px-3 bg-[#27272A] border-b border-[#3F3F46] flex items-center justify-between gap-2">
        <span className="text-[11px] font-mono text-[#A1A1AA] truncate">
          {filename || language || "text"}
        </span>
        <button
          type="button"
          onClick={handleCopy}
          aria-label="Copy code"
          className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-sans text-[#D4D4D8] hover:text-white hover:bg-[#3F3F46] transition-colors"
        >
          {copied ? (
            <>
              <Check className="w-3 h-3 text-[#34D399]" aria-hidden="true" />
              <span>Copied</span>
            </>
          ) : (
            <>
              <Copy className="w-3 h-3" aria-hidden="true" />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>
      <pre className="p-3 overflow-x-auto text-[12.5px] leading-5 font-mono text-[#F4F4F5] tabular-nums">
        <code>{code}</code>
      </pre>
    </div>
  );
}
