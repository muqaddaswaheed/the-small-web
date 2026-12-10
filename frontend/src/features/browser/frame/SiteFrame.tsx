"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { buildSrcDoc } from "./build-srcdoc";
import { parseFrameMessage } from "./frame-messages";

/**
 * THE containment line (layer 1 of 3). `allow-scripts` alone gives the page an
 * opaque origin: it cannot reach our DOM, storage or API, navigate this tab,
 * open windows or submit forms. Never add `allow-same-origin` next to it: the
 * two together let a page remove its own sandbox.
 */
export const SITE_FRAME_SANDBOX = "allow-scripts";

/** Show the frame anyway if it has not reported `ready` by then. */
const REVEAL_FALLBACK_MS = 500;

function randomHex(bytes: number): string {
  const values = crypto.getRandomValues(new Uint8Array(bytes));
  return Array.from(values, (value) => value.toString(16).padStart(2, "0")).join("");
}

export interface SiteFrameProps {
  html: string;
  title: string;
  /** Scroll position to restore once the page has loaded. */
  restoreY: number;
  /** A link was clicked inside the page; `href` is still unchecked. */
  onNavigate(href: string): void;
  onScroll(scrollY: number): void;
}

/**
 * Renders one site page in a sandboxed frame. Mount it once per page shown
 * (key it by entry): each mount gets a fresh frame, nonce and token.
 */
export function SiteFrame({ html, title, restoreY, onNavigate, onScroll }: SiteFrameProps) {
  const frameRef = useRef<HTMLIFrameElement>(null);
  // Built once per mount: the page shown by an entry never changes.
  const [frame] = useState(() => {
    const token = randomHex(16);
    const srcDoc = buildSrcDoc(html, {
      nonce: randomHex(16),
      token,
      parentOrigin: window.location.origin,
      restoreY,
    });
    return { token, srcDoc };
  });
  const [revealed, setRevealed] = useState(false);

  const onMessage = useEffectEvent((event: MessageEvent) => {
    // Only this frame's current document, and only well-formed messages.
    const source = frameRef.current?.contentWindow;
    if (!source || event.source !== source) return;
    const message = parseFrameMessage(event.data, frame.token);
    if (!message) return;

    onScroll(message.scrollY);
    if (message.type === "ready") setRevealed(true);
    if (message.type === "navigate") onNavigate(message.href);
  });

  useEffect(() => {
    const listener = (event: MessageEvent) => onMessage(event);
    window.addEventListener("message", listener);
    // Hidden until the restored scroll is in place, so the page never visibly jumps.
    const reveal = window.setTimeout(() => setRevealed(true), REVEAL_FALLBACK_MS);
    return () => {
      window.removeEventListener("message", listener);
      window.clearTimeout(reveal);
    };
  }, []);

  return (
    <iframe
      ref={frameRef}
      sandbox={SITE_FRAME_SANDBOX}
      srcDoc={frame.srcDoc}
      referrerPolicy="no-referrer"
      title={title}
      aria-busy={!revealed}
      className="absolute inset-0 h-full w-full border-0 bg-white"
      // Transparent rather than `visibility: hidden`: Chrome deprioritizes hidden
      // cross-origin frames, and the frame needs its real size to restore scroll.
      style={revealed ? undefined : { opacity: 0, pointerEvents: "none" }}
    />
  );
}
