/**
 * Snippets and highlights for search results, as plain text plus character
 * ranges: the client wraps the ranges itself, so no markup ever travels.
 *
 * MongoDB's text index stems words (Snowball); this matches with a small,
 * cruder stemmer, which is enough to find "lamps" for "lamp" or "tides" for
 * "tide". When it finds nothing (a match only in the title or address, or a
 * stem it does not know), the snippet is the opening of the page.
 */

/** A highlighted range: [start, end) in UTF-16 code units, like JavaScript string indexes. */
export type Range = [number, number];

export interface Snippet {
  text: string;
  highlights: Range[];
}

export interface ParsedQuery {
  /** Stems to highlight: every positive word, phrases included. */
  stems: Set<string>;
  /** Quoted phrases, lower-cased, to centre the snippet on when present. */
  phrases: string[];
}

export const SNIPPET_LENGTH = 160;
/** How much text to keep before the first match, so it reads in context. */
const LEAD_IN = 50;
const ELLIPSIS = '…';

const WORD = /[\p{L}\p{N}]+(?:['’][\p{L}]+)*/gu;

/** Words MongoDB's English text index ignores; highlighting them would light up every line. */
const STOP_WORDS = new Set([
  'a', 'about', 'an', 'and', 'are', 'as', 'at', 'be', 'but', 'by', 'for', 'from', 'had',
  'has', 'have', 'he', 'her', 'his', 'i', 'in', 'into', 'is', 'it', 'its', 'my', 'not',
  'of', 'on', 'or', 'our', 'she', 'so', 'that', 'the', 'their', 'them', 'then', 'there',
  'they', 'this', 'to', 'was', 'we', 'were', 'what', 'when', 'which', 'who', 'will',
  'with', 'you', 'your',
]); // prettier-ignore

const SUFFIXES: Array<[suffix: string, replacement: string]> = [
  ['ies', 'y'],
  ['ing', ''],
  ['ed', ''],
  ['es', ''],
  ['s', ''],
  ['e', ''],
];

/** A crude English stem: "Tides" → "tid", "tide" → "tid", "ferries" → "ferry", "glass" stays. */
export function stem(word: string): string {
  const lower = word.toLowerCase().replace(/['’]s$/, '');
  for (const [suffix, replacement] of SUFFIXES) {
    if (!lower.endsWith(suffix)) continue;
    if (suffix === 's' && lower.endsWith('ss')) continue;
    if (lower.length - suffix.length < 3) continue;
    return lower.slice(0, -suffix.length) + replacement;
  }
  return lower;
}

/** Reads a query the way `$text` does: words, "quoted phrases", and -excluded words. */
export function parseQuery(query: string): ParsedQuery {
  const phrases: string[] = [];
  const withoutPhrases = query.replace(
    /"([^"]*)"?/g,
    (_match, phrase: string) => {
      const words = phrase.match(WORD) ?? [];
      if (words.length > 0) phrases.push(words.join(' ').toLowerCase());
      return ` ${words.join(' ')} `;
    },
  );

  const stems = new Set<string>();
  for (const token of withoutPhrases.split(/\s+/)) {
    if (token.startsWith('-')) continue; // excluded: never highlighted
    for (const word of token.match(WORD) ?? []) {
      if (!STOP_WORDS.has(word.toLowerCase())) stems.add(stem(word));
    }
  }
  return { stems, phrases };
}

/** Every word of `text` whose stem is one of `stems`. */
export function highlightRanges(
  text: string,
  stems: ReadonlySet<string>,
): Range[] {
  if (stems.size === 0) return [];
  const ranges: Range[] = [];
  for (const match of text.matchAll(WORD)) {
    if (stems.has(stem(match[0]))) {
      ranges.push([match.index, match.index + match[0].length]);
    }
  }
  return ranges;
}

/** Where the snippet should be centred: the first phrase, else the first matching word, else nowhere. */
function firstMatch(text: string, parsed: ParsedQuery): number | null {
  const lower = text.toLowerCase();
  for (const phrase of parsed.phrases) {
    const at = lower.search(
      new RegExp(phrase.split(' ').map(escapeRegExp).join('\\s+')),
    );
    if (at >= 0) return at;
  }
  return highlightRanges(text, parsed.stems)[0]?.[0] ?? null;
}

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** A start at or after `index` that does not cut a word in half. */
function wordStartFrom(text: string, index: number): number {
  if (index <= 0) return 0;
  if (/\s/.test(text[index - 1])) return index;
  const space = text.indexOf(' ', index);
  return space === -1 ? index : space + 1;
}

/** An end at or before `index` that does not cut a word in half. */
function wordEndBefore(text: string, index: number, start: number): number {
  if (index >= text.length) return text.length;
  if (/\s/.test(text[index])) return index;
  const space = text.lastIndexOf(' ', index);
  return space > start ? space : index;
}

/**
 * About `length` characters of `bodyText` around the first match, cut at word
 * boundaries, with an ellipsis where text was left out, and the matching words
 * highlighted.
 */
export function buildSnippet(
  bodyText: string,
  parsed: ParsedQuery,
  length = SNIPPET_LENGTH,
): Snippet {
  if (bodyText.length === 0) return { text: '', highlights: [] };

  const match = firstMatch(bodyText, parsed);
  let start =
    match === null ? 0 : wordStartFrom(bodyText, Math.max(0, match - LEAD_IN));
  if (match !== null && start > match) start = match; // a very long word before the match
  const end = wordEndBefore(bodyText, start + length, start);

  const prefix = start > 0 ? ELLIPSIS : '';
  const suffix = end < bodyText.length ? ELLIPSIS : '';
  const text = `${prefix}${bodyText.slice(start, end).trim()}${suffix}`;
  return { text, highlights: highlightRanges(text, parsed.stems) };
}
