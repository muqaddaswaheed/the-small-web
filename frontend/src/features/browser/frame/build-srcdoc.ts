import { bridgeScriptSource, type BridgeConfig } from "./bridge-script";

export interface SrcDocOptions extends BridgeConfig {
  /** Per-render random value; only the script carrying it may run. */
  nonce: string;
}

/**
 * The policy inside every site frame (layer 2 of 3): only our own
 * nonce-tagged bridge script runs, and nothing is ever loaded from a network.
 * Authors keep their CSS and `data:` images.
 */
export function frameContentSecurityPolicy(nonce: string): string {
  return [
    "default-src 'none'",
    `script-src 'nonce-${nonce}'`,
    "style-src 'unsafe-inline'",
    "img-src data:",
    "font-src data:",
    "form-action 'none'",
    "base-uri 'none'",
  ].join("; ");
}

/**
 * The document shown in a site frame. The policy comes first, so it applies
 * before anything else is parsed; the bridge comes next, so it runs before
 * the author's markup exists; the author's (already sanitized) HTML is last.
 */
export function buildSrcDoc(html: string, { nonce, ...bridge }: SrcDocOptions): string {
  return [
    "<!doctype html>",
    '<html><head><meta charset="utf-8">',
    `<meta http-equiv="Content-Security-Policy" content="${frameContentSecurityPolicy(nonce)}">`,
    '<meta name="referrer" content="no-referrer">',
    `<script nonce="${nonce}">${bridgeScriptSource(bridge)}</script>`,
    "</head><body>",
    html,
    "</body></html>",
  ].join("");
}
