/** What a site frame's bridge may tell the app. Anything else is dropped. */
export type FrameMessage =
  | { type: "navigate"; href: string; scrollY: number }
  | { type: "scroll"; scrollY: number }
  | { type: "ready"; scrollY: number };

export const MAX_HREF_LENGTH = 300;

/**
 * Strictly checks a message event's data: an object with the current render's
 * token, a known type and well-formed fields. Returns `null` for anything
 * else, so a forged or stale message has no effect.
 */
export function parseFrameMessage(
  data: unknown,
  expectedToken: string,
): FrameMessage | null {
  if (typeof data !== "object" || data === null || Array.isArray(data)) {
    return null;
  }
  const message = data as Record<string, unknown>;
  if (expectedToken === "" || message.token !== expectedToken) return null;

  const { scrollY } = message;
  if (typeof scrollY !== "number" || !Number.isFinite(scrollY)) return null;
  const y = Math.max(0, scrollY);

  switch (message.type) {
    case "navigate":
      return typeof message.href === "string" &&
        message.href.length <= MAX_HREF_LENGTH
        ? { type: "navigate", href: message.href, scrollY: y }
        : null;
    case "scroll":
    case "ready":
      return { type: message.type, scrollY: y };
    default:
      return null;
  }
}
