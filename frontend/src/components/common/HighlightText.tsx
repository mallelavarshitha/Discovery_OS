"use client";

import React from "react";

interface HighlightTextProps {
  text: string;
  query?: string;
  className?: string;
  highlightClassName?: string;
}

export function HighlightText({
  text,
  query = "",
  className = "",
  highlightClassName = "bg-[#FDE047] text-[#3E2C1C] px-0.5 rounded font-bold shadow-2xs",
}: HighlightTextProps) {
  if (!text) return null;
  if (!query || query.trim() === "") {
    return <span className={className}>{text}</span>;
  }

  const trimmedQuery = query.trim();
  const escaped = trimmedQuery.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const regex = new RegExp(`(${escaped})`, "gi");
  const parts = text.split(regex);

  return (
    <span className={className}>
      {parts.map((part, index) =>
        part.toLowerCase() === trimmedQuery.toLowerCase() ? (
          <mark key={index} className={highlightClassName}>
            {part}
          </mark>
        ) : (
          part
        )
      )}
    </span>
  );
}
