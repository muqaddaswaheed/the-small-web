export interface BridgeConfig {
  /** Per-render secret: the parent drops any message without it. */
  token: string;
  /** The app's origin: the only window the bridge talks to. */
  parentOrigin: string;
  /** Where to scroll to once the page has loaded (returning to a page). */
  restoreY: number;
}

/**
 * Runs INSIDE the sandboxed frame, before the author's markup is parsed. It is
 * serialized with `toString()`, so it must not use anything from outside its
 * own body: no imports, no module constants.
 *
 * - Every click on a link is cancelled, so the frame itself never navigates;
 *   a plain left click asks the parent to navigate instead.
 * - Scroll positions are reported (at most every 100 ms, plus a final one).
 * - On load it restores the scroll position, then reports `ready`.
 */
export function installBridge(win: Window, config: BridgeConfig): void {
  // Captured now, before the author's markup can shadow anything.
  const parent = win.parent;
  const doc = win.document;
  const scrollThrottleMs = 100;

  function send(message: Record<string, unknown>): void {
    message.token = config.token;
    parent.postMessage(message, config.parentOrigin);
  }

  function onClick(event: MouseEvent): void {
    const node = event.target as Node | null;
    const element =
      node && node.nodeType === 1 ? (node as Element) : node ? node.parentElement : null;
    const anchor = element ? element.closest("a") : null;
    if (!anchor) return;

    event.preventDefault();
    const plainLeftClick =
      event.type === "click" &&
      event.button === 0 &&
      !event.ctrlKey &&
      !event.metaKey &&
      !event.shiftKey &&
      !event.altKey;
    // No tabs or windows here: middle and modified clicks do nothing.
    if (!plainLeftClick) return;

    const href = anchor.getAttribute("href");
    if (href === null) return; // the sanitizer removed a link that went nowhere on the small web
    send({ type: "navigate", href: href, scrollY: win.scrollY });
  }

  doc.addEventListener("click", onClick, true);
  doc.addEventListener("auxclick", onClick, true);

  let timer: number | null = null;
  let lastSent = 0;
  function sendScroll(): void {
    timer = null;
    lastSent = Date.now();
    send({ type: "scroll", scrollY: win.scrollY });
  }
  win.addEventListener(
    "scroll",
    function () {
      if (timer !== null) return;
      timer = win.setTimeout(
        sendScroll,
        Math.max(0, scrollThrottleMs - (Date.now() - lastSent)),
      );
    },
    { passive: true },
  );

  // The frame can finish loading before its size and layout are final (it runs
  // in its own process): a scroll made then is lost, or cut short because the
  // page briefly measures shorter than it is. So keep restoring until the
  // position holds, at the place the page was left or, if the page really is
  // shorter now, at its bottom once its height has stopped changing.
  const restoreRetryMs = 16;
  const restoreAttempts = 30;
  const stableChecksForShorterPage = 5;
  win.addEventListener("load", function () {
    const target = config.restoreY;
    let attempt = 0;
    let lastMaxY = -1;
    let stableChecks = 0;
    function settle(): void {
      attempt += 1;
      if (target > 0) win.scrollTo(0, target);
      const maxY = Math.max(0, doc.documentElement.scrollHeight - win.innerHeight);
      stableChecks = maxY === lastMaxY ? stableChecks + 1 : 0;
      lastMaxY = maxY;
      const sized = win.innerHeight > 0;
      const atTarget = sized && win.scrollY >= target - 1;
      const atBottomOfShorterPage =
        sized &&
        maxY < target &&
        win.scrollY >= maxY - 1 &&
        stableChecks >= stableChecksForShorterPage;
      if (target <= 0 || atTarget || atBottomOfShorterPage || attempt >= restoreAttempts) {
        send({ type: "ready", scrollY: win.scrollY });
      } else {
        win.setTimeout(settle, restoreRetryMs);
      }
    }
    settle();
  });
}

/** The bridge as the text of an inline script, with its configuration baked in. */
export function bridgeScriptSource(config: BridgeConfig): string {
  // `<` is escaped so no value could ever close the <script> element.
  const json = JSON.stringify(config).replace(/</g, "\\u003c");
  return `(${installBridge.toString()})(window, ${json});`;
}
