"use client";

import React, { useState } from "react";
import {
  Check,
  Copy,
  Sparkles,
  ExternalLink,
  ChevronRight,
  Info,
  Lightbulb,
  AlertTriangle,
  FileText,
  Table as TableIcon,
  Code2,
} from "lucide-react";

interface StructuredChatMessageProps {
  content: string;
  isUser: boolean;
  onActionClick?: (action: string) => void;
}

/**
 * Parses and renders inline markdown-like syntax:
 * - <kbd>key</kbd>
 * - `code`
 * - **bold**
 * - *italic*
 * - $math / formulas$
 * - [links](url)
 */
export function formatInlineText(text: string): React.ReactNode {
  if (!text) return null;

  // Split text by recognized token patterns
  // Pattern matches: <kbd>...</kbd>, `...`, **...**, *...*, $...$, [title](url)
  const tokenRegex = /(<kbd>[\s\S]*?<\/kbd>|`[\s\S]*?`|\*\*[\s\S]*?\*\*|\*[^\s\*][\s\S]*?\*|\$[^\$]+?\$|\[[\s\S]*?\]\([\s\S]*?\))/g;
  const parts = text.split(tokenRegex);

  return parts.map((part, index) => {
    if (!part) return null;

    // 1. <kbd>...</kbd>
    if (part.startsWith("<kbd>") && part.endsWith("</kbd>")) {
      const keyText = part.replace(/^<kbd>/, "").replace(/<\/kbd>$/, "");
      return (
        <kbd
          key={index}
          className="inline-block px-1.5 py-0.5 text-[10px] font-mono font-bold uppercase tracking-wider bg-[#F5F3FF] text-[#4C1D95] border border-[#DDD6FE] rounded shadow-2xs align-middle mx-0.5"
        >
          {keyText}
        </kbd>
      );
    }

    // 2. `inline code`
    if (part.startsWith("`") && part.endsWith("`") && part.length >= 2) {
      const codeText = part.slice(1, -1);
      return (
        <code
          key={index}
          className="inline-block px-1.5 py-0.5 rounded bg-[#F8FAFC] border border-[#E2E8F0] text-[#4C1D95] font-mono text-[11px] font-semibold mx-0.5 align-middle"
        >
          {codeText}
        </code>
      );
    }

    // 3. **bold**
    if (part.startsWith("**") && part.endsWith("**") && part.length >= 4) {
      const boldText = part.slice(2, -2);
      return (
        <strong key={index} className="font-bold text-[#0F172A]">
          {boldText}
        </strong>
      );
    }

    // 4. *italic*
    if (part.startsWith("*") && part.endsWith("*") && part.length >= 2) {
      const italicText = part.slice(1, -1);
      return (
        <em key={index} className="italic text-[#475569]">
          {italicText}
        </em>
      );
    }

    // 5. $math / latex formula$
    if (part.startsWith("$") && part.endsWith("$") && part.length >= 2) {
      const mathText = part.slice(1, -1);
      return (
        <span
          key={index}
          className="inline-block font-serif italic font-semibold text-[#4C1D95] bg-[#F5F3FF] px-1.5 py-0.5 rounded border border-[#DDD6FE] text-[11px] mx-0.5 align-baseline"
          title="Mathematical Formula"
        >
          {mathText}
        </span>
      );
    }

    // 6. [link](url)
    if (part.startsWith("[") && part.includes("](") && part.endsWith(")")) {
      const match = part.match(/^\[([\s\S]*?)\]\(([\s\S]*?)\)$/);
      if (match) {
        const linkText = match[1];
        const linkUrl = match[2];
        return (
          <a
            key={index}
            href={linkUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-0.5 text-[#4C1D95] underline font-semibold hover:text-[#3B0764] transition-colors"
          >
            <span>{linkText}</span>
            <ExternalLink className="w-2.5 h-2.5 inline opacity-70" />
          </a>
        );
      }
    }

    return <span key={index}>{part}</span>;
  });
}

/**
 * Structured Chat Message Block Types
 */
type ContentBlock =
  | { type: "heading"; level: number; text: string; icon?: string }
  | { type: "subheading"; text: string }
  | { type: "table"; headers: string[]; rows: string[][] }
  | { type: "numbered_list"; items: { number: string; title?: string; body: string }[] }
  | { type: "bullet_list"; items: string[] }
  | { type: "callout"; variant: "tip" | "info" | "warning" | "note"; title?: string; text: string }
  | { type: "code_block"; language: string; code: string }
  | { type: "paragraph"; text: string };

/**
 * High-performance Markdown parser that decomposes rich co-pilot responses into typed structural blocks
 */
function parseMessageIntoBlocks(content: string): ContentBlock[] {
  if (!content) return [];

  const lines = content.split(/\r?\n/);
  const blocks: ContentBlock[] = [];
  let i = 0;

  while (i < lines.length) {
    const rawLine = lines[i];
    const line = rawLine.trim();

    // Skip empty lines
    if (!line) {
      i++;
      continue;
    }

    // 1. Code Block (```lang ... ```)
    if (line.startsWith("```")) {
      const lang = line.replace(/^```/, "").trim() || "text";
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith("```")) {
        codeLines.push(lines[i]);
        i++;
      }
      if (i < lines.length && lines[i].trim().startsWith("```")) {
        i++; // skip closing ```
      }
      blocks.push({
        type: "code_block",
        language: lang,
        code: codeLines.join("\n"),
      });
      continue;
    }

    // 2. Heading (### or ## or #)
    if (line.startsWith("# ") || line.startsWith("## ") || line.startsWith("### ")) {
      const match = line.match(/^(#{1,3})\s+(.*)$/);
      if (match) {
        const level = match[1].length;
        let text = match[2].trim();
        // Check for leading emoji
        let icon: string | undefined = undefined;
        const emojiMatch = text.match(/^([\u{1F300}-\u{1F9FF}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]|\u{FE0F})\s*/u);
        if (emojiMatch) {
          icon = emojiMatch[0].trim();
          text = text.slice(emojiMatch[0].length).trim();
        }

        blocks.push({
          type: "heading",
          level,
          text,
          icon,
        });
        i++;
        continue;
      }
    }

    // 3. Subheading (#### or **Header:** on its own line)
    if (line.startsWith("#### ")) {
      const text = line.replace(/^####\s+/, "").trim();
      blocks.push({
        type: "subheading",
        text,
      });
      i++;
      continue;
    }

    // 4. Markdown Table (| Col 1 | Col 2 | ... |---|---| ...)
    if (line.startsWith("|") && line.endsWith("|")) {
      const tableLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith("|") && lines[i].trim().endsWith("|")) {
        tableLines.push(lines[i].trim());
        i++;
      }

      if (tableLines.length >= 2) {
        const parseRow = (r: string) =>
          r
            .slice(1, -1)
            .split("|")
            .map((c) => c.trim());

        const headers = parseRow(tableLines[0]);
        const dataRows: string[][] = [];

        for (let rIdx = 1; rIdx < tableLines.length; rIdx++) {
          const rowText = tableLines[rIdx];
          // Skip separator line (|---|---|)
          if (rowText.includes("---") || rowText.includes("===")) continue;
          dataRows.push(parseRow(rowText));
        }

        if (headers.length > 0) {
          blocks.push({
            type: "table",
            headers,
            rows: dataRows,
          });
          continue;
        }
      }
    }

    // 5. Callouts / Blockquotes (> Note: ... or *Tip: ...*)
    if (
      line.startsWith("> ") ||
      line.startsWith("*Tip:") ||
      line.startsWith("_Tip:") ||
      line.startsWith("Tip:") ||
      line.startsWith("📌 ") ||
      line.startsWith("💡 ") ||
      line.startsWith("⚠️ ")
    ) {
      let variant: "tip" | "info" | "warning" | "note" = "tip";
      let cleanText = line;
      let title: string | undefined = undefined;

      if (line.startsWith("> ")) {
        cleanText = line.replace(/^>\s*/, "").trim();
        variant = "note";
      } else if (line.startsWith("*Tip:") || line.startsWith("_Tip:") || line.startsWith("Tip:")) {
        cleanText = line.replace(/^[*_]?Tip:\s*/, "").replace(/[*_]$/, "").trim();
        variant = "tip";
        title = "Scientific Tip & Best Practice";
      } else if (line.startsWith("📌 ")) {
        cleanText = line.replace(/^📌\s*/, "").trim();
        variant = "note";
        title = "Key Insight";
      } else if (line.startsWith("💡 ")) {
        cleanText = line.replace(/^💡\s*/, "").trim();
        variant = "tip";
        title = "Recommended Action";
      } else if (line.startsWith("⚠️ ")) {
        cleanText = line.replace(/^⚠️\s*/, "").trim();
        variant = "warning";
        title = "Critical Notice";
      }

      blocks.push({
        type: "callout",
        variant,
        title,
        text: cleanText,
      });
      i++;
      continue;
    }

    // 6. Numbered Sequential Steps (1. ..., 2. ...)
    if (/^\d+\.\s+/.test(line)) {
      const listItems: { number: string; title?: string; body: string }[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        const itemLine = lines[i].trim();
        const numMatch = itemLine.match(/^(\d+)\.\s+(.*)$/);
        if (numMatch) {
          const num = numMatch[1];
          let fullItemText = numMatch[2];

          // Check if it has a sub-heading style e.g. "**Title**: rest of text"
          let itemTitle: string | undefined = undefined;
          const boldTitleMatch = fullItemText.match(/^\*\*([^\*]+)\*\*:\s*(.*)$/);
          if (boldTitleMatch) {
            itemTitle = boldTitleMatch[1];
            fullItemText = boldTitleMatch[2];
          }

          listItems.push({
            number: num,
            title: itemTitle,
            body: fullItemText,
          });
        }
        i++;
      }

      if (listItems.length > 0) {
        blocks.push({
          type: "numbered_list",
          items: listItems,
        });
        continue;
      }
    }

    // 7. Bullet Points (- ... or * ...)
    if (/^[-*•]\s+/.test(line)) {
      const bulletItems: string[] = [];
      while (i < lines.length && /^[-*•]\s+/.test(lines[i].trim())) {
        const itemLine = lines[i].trim().replace(/^[-*•]\s+/, "");
        bulletItems.push(itemLine);
        i++;
      }

      if (bulletItems.length > 0) {
        blocks.push({
          type: "bullet_list",
          items: bulletItems,
        });
        continue;
      }
    }

    // 8. General Paragraph text
    blocks.push({
      type: "paragraph",
      text: line,
    });
    i++;
  }

  return blocks;
}

/**
 * Copy Code Button with visual checkmark feedback
 */
function CopyCodeButton({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      className="px-2 py-0.5 rounded text-[10px] font-mono text-[#64748B] hover:text-[#4C1D95] hover:bg-[#F1F5F9] flex items-center gap-1 transition-colors cursor-pointer border border-[#CBD5E1]"
      title="Copy code to clipboard"
    >
      {copied ? (
        <>
          <Check className="w-3 h-3 text-[#059669]" />
          <span className="text-[#059669] font-bold">Copied</span>
        </>
      ) : (
        <>
          <Copy className="w-3 h-3" />
          <span>Copy</span>
        </>
      )}
    </button>
  );
}

/**
 * Main Structured Chat Message Component
 */
export function StructuredChatMessage({
  content,
  isUser,
  onActionClick,
}: StructuredChatMessageProps) {
  // If this is a user message, render as clean conversational text
  if (isUser) {
    return (
      <div className="text-white text-xs leading-relaxed font-medium break-words">
        {formatInlineText(content)}
      </div>
    );
  }

  // Parse assistant response into modular structural blocks
  const blocks = parseMessageIntoBlocks(content);

  return (
    <div className="space-y-3 text-xs leading-relaxed text-[#0F172A]">
      {blocks.map((block, index) => {
        switch (block.type) {
          // 1. Heading Block
          case "heading": {
            return (
              <div
                key={index}
                className="pt-1 pb-1.5 border-b border-[#EDE9FE] flex items-center gap-2"
              >
                {block.icon ? (
                  <span className="text-base leading-none select-none">{block.icon}</span>
                ) : (
                  <Sparkles className="w-4 h-4 text-[#4C1D95] shrink-0" />
                )}
                <h4 className="font-bold text-[#0F172A] text-xs sm:text-[13px] tracking-tight">
                  {formatInlineText(block.text)}
                </h4>
              </div>
            );
          }

          // 2. Subheading Block
          case "subheading": {
            return (
              <div key={index} className="pt-1.5 pb-0.5">
                <span className="inline-block text-[11px] font-mono font-bold uppercase tracking-wider text-[#4C1D95] bg-[#F5F3FF] px-2 py-0.5 rounded border border-[#DDD6FE]">
                  {formatInlineText(block.text)}
                </span>
              </div>
            );
          }

          // 3. Markdown Table Block
          case "table": {
            return (
              <div
                key={index}
                className="my-2.5 rounded-xl border border-[#CBD5E1] bg-white overflow-hidden shadow-2xs"
              >
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-[#F8FAFC] border-b border-[#CBD5E1] text-[#0F172A]">
                        {block.headers.map((h, hIdx) => (
                          <th
                            key={hIdx}
                            className="px-3 py-2 font-mono text-[10px] font-bold uppercase tracking-wider whitespace-nowrap text-[#4C1D95]"
                          >
                            {formatInlineText(h)}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F1F5F9]">
                      {block.rows.map((row, rIdx) => (
                        <tr
                          key={rIdx}
                          className="hover:bg-[#F8FAFC]/80 transition-colors"
                        >
                          {row.map((cell, cIdx) => (
                            <td
                              key={cIdx}
                              className="px-3 py-2 text-[11px] text-[#0F172A] leading-snug align-top"
                            >
                              {formatInlineText(cell)}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            );
          }

          // 4. Numbered Sequential Steps Block
          case "numbered_list": {
            return (
              <div key={index} className="space-y-2 my-2">
                {block.items.map((item, itemIdx) => (
                  <div
                    key={itemIdx}
                    className="p-2.5 rounded-xl bg-[#F8FAFC] border border-[#EDE9FE] shadow-2xs flex gap-2.5 items-start group hover:border-[#DDD6FE] transition-all"
                  >
                    <span className="w-5 h-5 rounded-lg bg-[#4C1D95] text-white flex items-center justify-center text-[10px] font-mono font-bold shrink-0 shadow-2xs mt-0.5">
                      {item.number}
                    </span>
                    <div className="min-w-0 flex-1 space-y-0.5">
                      {item.title && (
                        <div className="font-bold text-xs text-[#0F172A] group-hover:text-[#4C1D95] transition-colors">
                          {formatInlineText(item.title)}
                        </div>
                      )}
                      <div className="text-[11px] text-[#475569] leading-relaxed break-words">
                        {formatInlineText(item.body)}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            );
          }

          // 5. Bullet List Block
          case "bullet_list": {
            return (
              <ul key={index} className="space-y-1.5 my-1.5 pl-1">
                {block.items.map((bullet, bIdx) => (
                  <li key={bIdx} className="flex items-start gap-2 text-[11px] leading-relaxed text-[#0F172A]">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#4C1D95] mt-1.5 shrink-0" />
                    <span className="flex-1 break-words">{formatInlineText(bullet)}</span>
                  </li>
                ))}
              </ul>
            );
          }

          // 6. Callout / Tip Block
          case "callout": {
            const isTip = block.variant === "tip";
            const isWarning = block.variant === "warning";
            const Icon = isWarning ? AlertTriangle : isTip ? Lightbulb : Info;

            return (
              <div
                key={index}
                className={`p-3 rounded-xl border shadow-2xs my-2 flex gap-2.5 items-start ${
                  isWarning
                    ? "bg-[#FEF2F2] border-red-200 text-red-900"
                    : isTip
                    ? "bg-[#FAF5FF] border-[#DDD6FE] text-[#0F172A]"
                    : "bg-[#F8FAFC] border-[#CBD5E1] text-[#0F172A]"
                }`}
              >
                <div
                  className={`p-1 rounded-lg shrink-0 mt-0.5 ${
                    isWarning
                      ? "bg-red-100 text-red-700"
                      : "bg-[#F5F3FF] text-[#4C1D95]"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                </div>
                <div className="min-w-0 flex-1 space-y-0.5">
                  {block.title && (
                    <div className="font-bold text-[11px] uppercase tracking-wider font-mono text-[#4C1D95]">
                      {block.title}
                    </div>
                  )}
                  <div className="text-[11px] text-[#475569] leading-relaxed break-words">
                    {formatInlineText(block.text)}
                  </div>
                </div>
              </div>
            );
          }

          // 7. Code Block
          case "code_block": {
            return (
              <div
                key={index}
                className="my-2.5 rounded-xl border border-[#334155] bg-[#0F172A] text-[#F8FAFC] overflow-hidden shadow-xs font-mono"
              >
                <div className="px-3 py-1.5 bg-[#1E293B] border-b border-[#334155] flex items-center justify-between text-[10px] text-[#94A3B8]">
                  <div className="flex items-center gap-1.5 font-bold uppercase tracking-wider text-[#A78BFA]">
                    <Code2 className="w-3.5 h-3.5 text-[#34D399]" />
                    <span>{block.language}</span>
                  </div>
                  <CopyCodeButton code={block.code} />
                </div>
                <pre className="p-3 text-[11px] leading-relaxed overflow-x-auto font-mono text-[#F8FAFC]/90">
                  <code>{block.code}</code>
                </pre>
              </div>
            );
          }

          // 8. General Paragraph
          case "paragraph": {
            return (
              <p key={index} className="text-xs leading-relaxed text-[#0F172A] break-words">
                {formatInlineText(block.text)}
              </p>
            );
          }

          default:
            return null;
        }
      })}
    </div>
  );
}
