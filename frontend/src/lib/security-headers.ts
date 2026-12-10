/**
 * Headers on every response from the browser app itself. Site frames are not
 * covered by these alone: each carries its own stricter policy (build-srcdoc.ts).
 *
 * Imported by next.config.ts, so this file must stay free of imports.
 */

/**
 * The app's own policy. It is static and deliberately has no `script-src`
 * and no `default-src`: a srcdoc frame inherits the policy of the page that
 * embeds it, so either would also apply inside every site frame and block the
 * bridge script, whose nonce is different.
 */
export const APP_CONTENT_SECURITY_POLICY = [
  // Site frames are srcdoc, which loads nothing. So no frame may ever load a URL:
  // if a link ever got past the bridge, the frame could not open our app or anywhere else.
  "frame-src 'none'",
  "object-src 'none'",
  "base-uri 'none'",
  // No one may frame the browser itself (clickjacking).
  "frame-ancestors 'none'",
].join("; ");

export const SECURITY_HEADERS: { key: string; value: string }[] = [
  { key: "Content-Security-Policy", value: APP_CONTENT_SECURITY_POLICY },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "no-referrer" },
  { key: "X-Content-Type-Options", value: "nosniff" },
];
