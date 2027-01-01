"use client";

import React, { useState } from "react";
import { Copy, Check } from "lucide-react";

export interface CodeBlockProps {
  code: string;
  language?: string;
  filename?: string;
}

export function CodeBlock({ code, language, filename }: CodeBlockProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(code).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="my-2.5 rounded-lg border border-[var(--code-border)] bg-[var(--code-bg)] overflow-hidden max-w-full">
      <div className="h-8 px-3 bg-[var(--code-header)] border-b border-[var(--code-border)] flex items-center justify-between gap-2">
        <span className="text-[11px] font-mono text-[var(--code-muted)] truncate">
          {filename || language || "text"}
        </span>
        <button
          type="button"
          onClick={handleCopy}
          aria-label="Copy code"
          className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-sans text-[var(--code-muted)] hover:text-white hover:bg-white/10 transition-colors"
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
      <pre className="p-3 overflow-x-auto text-[12.5px] leading-5 font-mono text-[var(--code-ink)] tabular-nums">
        <code>{code}</code>
      </pre>
    </div>
  );
}
