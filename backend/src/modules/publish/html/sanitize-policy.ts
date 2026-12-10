import type { IOptions } from 'sanitize-html';
import { parseAddress } from '../../../common/address/address.util.js';

/**
 * THE allowlist for published HTML (layer 3 of the containment design).
 *
 * Stored HTML keeps prose, structure, author CSS, `data:` raster images and
 * links to small-web addresses. Everything that could run, load, submit,
 * embed or navigate elsewhere is removed. This is not the wall: the
 * sandboxed frame and its Content-Security-Policy hold even if something
 * slips past this list.
 */

const ALLOWED_TAGS = [
  // Sections and structure
  'address', 'article', 'aside', 'footer', 'header', 'hgroup', 'main', 'nav', 'section',
  'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
  'blockquote', 'dd', 'div', 'dl', 'dt', 'figcaption', 'figure', 'hr', 'li', 'ol', 'p', 'pre', 'ul',
  'details', 'summary',
  // Inline text
  'a', 'abbr', 'b', 'bdi', 'bdo', 'br', 'cite', 'code', 'data', 'del', 'dfn', 'em', 'i', 'ins',
  'kbd', 'mark', 'q', 'rp', 'rt', 'ruby', 's', 'samp', 'small', 'span', 'strong', 'sub', 'sup',
  'time', 'u', 'var', 'wbr',
  // Tables
  'caption', 'col', 'colgroup', 'table', 'tbody', 'td', 'tfoot', 'th', 'thead', 'tr',
  // Media and styling
  'img', 'style',
]; // prettier-ignore

/**
 * Disallowed tags removed together with everything inside them (text and
 * nested tags), instead of leaving their content behind. Never list a
 * container such as `head` here: its `<style>` blocks would be lost too.
 */
const DROP_WITH_CONTENT = [
  'script', 'style', 'textarea', 'option', 'noscript', 'title', 'iframe', 'noembed',
  'noframes', 'template', 'xmp', 'svg', 'math', 'object', 'select',
]; // prettier-ignore

/** Only inline raster images: no network, and no SVG (which can carry script). */
const DATA_IMAGE =
  /^data:image\/(?:png|jpe?g|gif|webp);base64,[a-z0-9+/=\s]+$/i;

/**
 * Removes the ways CSS can reach the network: `@import` rules and `url()`
 * targets other than `data:` images. Defence in depth only: CSS escapes can
 * dodge a pattern like this, and the frame's CSP blocks the requests anyway.
 */
export function scrubCss(css: string): string {
  return css
    .replace(/@import\b[^;]*;?/gi, '')
    .replace(
      /url\(\s*(['"]?)(.*?)\1\s*\)/gi,
      (match, _quote, target: string) =>
        DATA_IMAGE.test(target.trim()) ? match : 'none',
    );
}

/** Applies `scrubCss` to the content of every `<style>` element in sanitized output. */
export function scrubStyleElements(sanitizedHtml: string): string {
  // Safe on sanitized output only: text there has `<` escaped, so `<style`
  // can only be a real tag, and a style's content cannot contain `</style`.
  return sanitizedHtml.replace(
    /(<style\b[^>]*>)([\s\S]*?)(<\/style>)/gi,
    (_match, open: string, css: string, close: string) =>
      `${open}${scrubCss(css)}${close}`,
  );
}

export const SANITIZE_OPTIONS: IOptions = {
  allowedTags: ALLOWED_TAGS,
  // `<style>` is allowed on purpose: authors may style their own page, and
  // the frame confines that CSS to the frame.
  allowVulnerableTags: true,
  disallowedTagsMode: 'discard',
  nonTextTags: DROP_WITH_CONTENT,
  allowedAttributes: {
    '*': ['class', 'id', 'title', 'lang', 'dir', 'style'],
    a: ['href'],
    img: ['src', 'alt', 'width', 'height'],
    ol: ['start', 'reversed', 'type'],
    li: ['value'],
    td: ['colspan', 'rowspan'],
    th: ['colspan', 'rowspan', 'scope'],
    col: ['span'],
    colgroup: ['span'],
    time: ['datetime'],
    data: ['value'],
    details: ['open'],
  },
  // No scheme is allowed anywhere except data: on images. Link targets are
  // bare addresses (no scheme), set by the `a` transform below.
  allowedSchemes: [],
  allowedSchemesByTag: { img: ['data'] },
  allowProtocolRelative: false,
  transformTags: {
    '*': (tagName, attribs) => {
      if (attribs.style === undefined) {
        return { tagName, attribs };
      }
      return {
        tagName,
        attribs: { ...attribs, style: scrubCss(attribs.style) },
      };
    },
    // A link keeps its text, but its href survives only as a valid address.
    // Anything else (javascript:, https://, #fragment, mailto:) is removed.
    a: (tagName, attribs) => {
      const { href, ...rest } = attribs;
      const address = href === undefined ? null : parseAddress(href);
      return {
        tagName,
        attribs: address === null ? rest : { ...rest, href: address },
      };
    },
    img: (tagName, attribs) => {
      const { src, ...rest } = attribs;
      return {
        tagName,
        attribs:
          src !== undefined && DATA_IMAGE.test(src.trim())
            ? { ...rest, src: src.trim() }
            : rest,
      };
    },
  },
  // An image left without a usable source is dropped entirely.
  exclusiveFilter: (frame) => frame.tag === 'img' && !frame.attribs.src,
};
