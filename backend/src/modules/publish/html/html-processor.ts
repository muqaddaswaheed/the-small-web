import { isTag, isText, type AnyNode } from 'domhandler';
import { DomUtils, parseDocument } from 'htmlparser2';
import sanitizeHtml from 'sanitize-html';
import { MAX_SITE_TITLE_LENGTH } from '../../sites/index.js';
import { SANITIZE_OPTIONS, scrubStyleElements } from './sanitize-policy.js';

/** A page ready to store: everything derived from the sanitized HTML. */
export interface ProcessedPage {
  /** From `<title>`, else the first `<h1>`, else the address. */
  title: string;
  /** Sanitized HTML: author `<style>` blocks plus body content. */
  html: string;
  /** Visible text, for search and snippets. */
  bodyText: string;
  /** Addresses linked from the page, normalized, in order, without duplicates. */
  outboundLinks: string[];
  /** False when nothing visible is left (no text and no image). */
  hasContent: boolean;
}

/** Elements that separate words, so `<p>one</p><p>two</p>` reads "one two". */
const BLOCK_TAGS = new Set([
  'address', 'article', 'aside', 'blockquote', 'br', 'caption', 'dd', 'details', 'div', 'dl',
  'dt', 'figcaption', 'figure', 'footer', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'header',
  'hgroup', 'hr', 'li', 'main', 'nav', 'ol', 'p', 'pre', 'section', 'summary', 'table',
  'td', 'th', 'tr', 'ul',
]); // prettier-ignore

function collapseWhitespace(text: string): string {
  return text.replace(/\s+/g, ' ').trim();
}

/** Visible text of some nodes: `<style>` content is skipped, block elements separate words. */
function visibleText(nodes: readonly AnyNode[]): string {
  const parts: string[] = [];
  const walk = (children: readonly AnyNode[]): void => {
    for (const node of children) {
      if (isText(node)) {
        parts.push(node.data);
      } else if (isTag(node) && node.name !== 'style') {
        const block = BLOCK_TAGS.has(node.name);
        if (block) parts.push(' ');
        walk(node.children);
        if (block) parts.push(' ');
      }
    }
  };
  walk(nodes);
  return collapseWhitespace(parts.join(''));
}

function truncateTitle(title: string): string {
  const characters = Array.from(title);
  return characters.length <= MAX_SITE_TITLE_LENGTH
    ? title
    : characters.slice(0, MAX_SITE_TITLE_LENGTH).join('').trimEnd();
}

/**
 * Turns an author's raw HTML (a whole document or a fragment) into the page
 * that is stored and served. Pure and deterministic: publishing and the seed
 * both use it, so seeded sites are exactly what publishing would produce.
 */
export function processPageHtml(
  rawHtml: string,
  address: string,
): ProcessedPage {
  // The title is read from the raw document: <title> lives in <head>, which
  // sanitizing removes. It is stored and shown as plain text only.
  const raw = parseDocument(rawHtml);
  const titleElement = DomUtils.findOne(
    (element) => element.name === 'title',
    raw.children,
  );
  const documentTitle = titleElement
    ? collapseWhitespace(DomUtils.textContent(titleElement))
    : '';

  const html = scrubStyleElements(
    sanitizeHtml(rawHtml, SANITIZE_OPTIONS),
  ).trim();

  // Everything else is derived from the sanitized output, the only HTML anyone sees.
  const page = parseDocument(html);
  const firstHeading = DomUtils.findOne(
    (element) => element.name === 'h1',
    page.children,
  );
  const headingTitle = firstHeading ? visibleText(firstHeading.children) : '';

  const outboundLinks = [
    ...new Set(
      DomUtils.findAll(
        (element) => element.name === 'a' && element.attribs.href !== undefined,
        page.children,
      ).map((link) => link.attribs.href),
    ),
  ];

  const bodyText = visibleText(page.children);
  const hasImage =
    DomUtils.findOne((element) => element.name === 'img', page.children) !==
    null;

  return {
    title: truncateTitle(documentTitle || headingTitle || address),
    html,
    bodyText,
    outboundLinks,
    hasContent: bodyText.length > 0 || hasImage,
  };
}
