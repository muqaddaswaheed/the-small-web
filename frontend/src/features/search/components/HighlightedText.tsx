import { Fragment } from "react";
import type { TextRange } from "@/services/api-types";

export interface TextPart {
  text: string;
  marked: boolean;
}

/**
 * Splits plain text into marked and unmarked parts. Ranges that are out of
 * bounds, empty or overlap an earlier one are ignored rather than trusted.
 */
export function splitByRanges(text: string, ranges: readonly TextRange[]): TextPart[] {
  const parts: TextPart[] = [];
  let at = 0;
  const sorted = [...ranges].sort((a, b) => a[0] - b[0]);
  for (const [start, end] of sorted) {
    if (!Number.isInteger(start) || !Number.isInteger(end)) continue;
    if (start < at || end <= start || end > text.length) continue;
    if (start > at) parts.push({ text: text.slice(at, start), marked: false });
    parts.push({ text: text.slice(start, end), marked: true });
    at = end;
  }
  if (at < text.length) parts.push({ text: text.slice(at), marked: false });
  return parts;
}

/**
 * Plain text with the matching words marked. Everything is rendered as text
 * by React, never as HTML, so a title or snippet can contain anything.
 */
export function HighlightedText({ text, ranges }: { text: string; ranges: readonly TextRange[] }) {
  return (
    <>
      {splitByRanges(text, ranges).map((part, index) =>
        part.marked ? (
          <mark
            key={index}
            className="rounded-sm bg-amber-200 px-0.5 text-inherit dark:bg-amber-700/60"
          >
            {part.text}
          </mark>
        ) : (
          <Fragment key={index}>{part.text}</Fragment>
        ),
      )}
    </>
  );
}
