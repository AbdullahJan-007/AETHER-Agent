"use client";

import React from "react";
import { CodeBlock } from "./code-block";

interface MarkdownRendererProps {
  content: string;
}

function renderInline(text: string): React.ReactNode[] {
  const parts: React.ReactNode[] = [];
  const tokenRegex = /(`[^`]+`|\*\*[^*]+\*\*|\[[^\]]+\]\(https?:\/\/[^)]+\))/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let key = 0;

  while ((match = tokenRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    if (token.startsWith("`") && token.endsWith("`")) {
      parts.push(
        <code
          key={key++}
          className="px-1.5 py-0.5 rounded bg-[#F4F3EF] border border-[#E5E3DC] font-mono text-[12px] text-[#18181B] break-all"
        >
          {token.slice(1, -1)}
        </code>
      );
    } else if (token.startsWith("**") && token.endsWith("**")) {
      parts.push(
        <strong key={key++} className="font-semibold text-[#18181B]">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith("[")) {
      const linkMatch = token.match(/^\[([^\]]+)\]\((https?:\/\/[^)]+)\)$/);
      if (linkMatch) {
        parts.push(
          <a
            key={key++}
            href={linkMatch[2]}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#0F766E] underline underline-offset-2 hover:text-[#115E59] break-all"
          >
            {linkMatch[1]}
          </a>
        );
      } else {
        parts.push(token);
      }
    }
    lastIndex = match.index + token.length;
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }
  return parts;
}

/**
 * Lightweight, zero-XSS Markdown renderer for assistant messages.
 * Renders headings, lists, inline code, links, tables (horizontally scrollable),
 * and fenced code blocks without dangerouslySetInnerHTML.
 */
export function MarkdownRenderer({ content }: MarkdownRendererProps) {
  const blocks: React.ReactNode[] = [];
  const fenceRegex = /```([a-zA-Z0-9_-]*)\n([\s\S]*?)```/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let blockKey = 0;

  const pushTextSegment = (segment: string) => {
    const lines = segment.split("\n");
    let i = 0;

    while (i < lines.length) {
      const line = lines[i];
      const trimmed = line.trim();

      if (!trimmed) {
        i++;
        continue;
      }

      // Headings
      const hMatch = trimmed.match(/^(#{1,3})\s+(.+)$/);
      if (hMatch) {
        const level = hMatch[1].length;
        const headingClass =
          level === 1
            ? "text-base font-semibold text-[#18181B] tracking-tight mt-4 mb-1.5"
            : level === 2
            ? "text-[15px] font-semibold text-[#18181B] tracking-tight mt-3.5 mb-1.5"
            : "text-sm font-semibold text-[#18181B] mt-3 mb-1";
        blocks.push(
          <div key={blockKey++} className={headingClass}>
            {renderInline(hMatch[2])}
          </div>
        );
        i++;
        continue;
      }

      // Markdown table
      if (trimmed.startsWith("|") && i + 1 < lines.length && lines[i + 1].trim().startsWith("|")) {
        const tableLines: string[] = [];
        while (i < lines.length && lines[i].trim().startsWith("|")) {
          tableLines.push(lines[i].trim());
          i++;
        }
        const rows = tableLines
          .filter((r) => !/^\|[\s:-]+\|$/.test(r.replace(/\|/g, "|")))
          .map((r) =>
            r
              .replace(/^\|/, "")
              .replace(/\|$/, "")
              .split("|")
              .map((c) => c.trim())
          );

        if (rows.length > 0) {
          const [header, ...body] = rows;
          blocks.push(
            <div
              key={blockKey++}
              className="overflow-x-auto my-2.5 border border-[#E5E3DC] rounded-lg"
            >
              <table className="w-full text-left text-xs border-collapse tabular-nums">
                <thead className="bg-[#F4F3EF] border-b border-[#E5E3DC]">
                  <tr>
                    {header.map((cell, ci) => (
                      <th key={ci} className="px-2.5 py-1.5 font-semibold text-[#18181B]">
                        {renderInline(cell)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E3DC]">
                  {body.map((row, ri) => (
                    <tr key={ri}>
                      {row.map((cell, ci) => (
                        <td key={ci} className="px-2.5 py-1.5 text-[#52525B]">
                          {renderInline(cell)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        }
        continue;
      }

      // Bullet / numbered lists
      if (/^([-*]|\d+\.)\s+/.test(trimmed)) {
        const items: string[] = [];
        const isOrdered = /^\d+\./.test(trimmed);
        while (i < lines.length && /^([-*]|\d+\.)\s+/.test(lines[i].trim())) {
          items.push(lines[i].trim().replace(/^([-*]|\d+\.)\s+/, ""));
          i++;
        }
        const ListTag = isOrdered ? "ol" : "ul";
        blocks.push(
          <ListTag
            key={blockKey++}
            className={`${
              isOrdered ? "list-decimal" : "list-disc"
            } pl-5 my-2 space-y-1 text-[#18181B] leading-relaxed`}
          >
            {items.map((item, idx) => (
              <li key={idx}>{renderInline(item)}</li>
            ))}
          </ListTag>
        );
        continue;
      }

      // Regular paragraph
      const paraLines: string[] = [line];
      i++;
      while (
        i < lines.length &&
        lines[i].trim() !== "" &&
        !/^(#{1,3}\s+|[-*]\s+|\d+\.\s+|\|)/.test(lines[i].trim())
      ) {
        paraLines.push(lines[i]);
        i++;
      }
      blocks.push(
        <p key={blockKey++} className="mb-2.5 last:mb-0 leading-relaxed text-[#18181B] break-words">
          {renderInline(paraLines.join(" "))}
        </p>
      );
    }
  };

  while ((match = fenceRegex.exec(content)) !== null) {
    if (match.index > lastIndex) {
      pushTextSegment(content.slice(lastIndex, match.index));
    }
    blocks.push(
      <CodeBlock
        key={blockKey++}
        language={match[1] || "text"}
        code={match[2].replace(/\n$/, "")}
      />
    );
    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < content.length) {
    pushTextSegment(content.slice(lastIndex));
  }

  return <div className="min-w-0 max-w-full">{blocks}</div>;
}
