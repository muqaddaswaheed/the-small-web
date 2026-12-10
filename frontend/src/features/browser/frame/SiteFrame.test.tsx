import { act, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { SITE_FRAME_SANDBOX, SiteFrame } from "./SiteFrame";

function renderFrame() {
  const onNavigate = vi.fn();
  const onScroll = vi.fn();
  render(
    <SiteFrame
      html="<p>Some prose.</p>"
      title="Saltmarsh at Low Tide"
      restoreY={120}
      onNavigate={onNavigate}
      onScroll={onScroll}
    />,
  );
  const frame = screen.getByTitle("Saltmarsh at Low Tide") as HTMLIFrameElement;
  const srcDoc = frame.getAttribute("srcdoc") ?? "";
  const token = /"token":"([0-9a-f]+)"/.exec(srcDoc)?.[1] ?? "";
  return { frame, srcDoc, token, onNavigate, onScroll };
}

function post(data: unknown, source: Window | null) {
  act(() => {
    window.dispatchEvent(new MessageEvent("message", { data, source }));
  });
}

describe("SiteFrame", () => {
  it("is sandboxed with allow-scripts and nothing else", () => {
    const { frame } = renderFrame();
    expect(SITE_FRAME_SANDBOX).toBe("allow-scripts");
    expect(frame.getAttribute("sandbox")).toBe("allow-scripts");
    expect(frame.getAttribute("referrerpolicy")).toBe("no-referrer");
    expect(frame.getAttribute("src")).toBeNull();
  });

  it("renders the page inside the frame's own policy, with a fresh nonce and token", () => {
    const { srcDoc, token } = renderFrame();
    const nonce = /<script nonce="([0-9a-f]{32})">/.exec(srcDoc)?.[1];
    expect(nonce).toBeDefined();
    expect(srcDoc).toContain(`script-src 'nonce-${nonce}'`);
    expect(srcDoc).toContain("<body><p>Some prose.</p></body>");
    expect(srcDoc).toContain('"restoreY":120');
    expect(token).toMatch(/^[0-9a-f]{32}$/);
    expect(token).not.toBe(nonce);
  });

  it("stays transparent and unclickable until the page reports it is ready", () => {
    const { frame, token } = renderFrame();
    expect(frame.getAttribute("aria-busy")).toBe("true");
    expect(frame.style.opacity).toBe("0");
    expect(frame.style.pointerEvents).toBe("none");

    post({ type: "ready", scrollY: 120, token }, frame.contentWindow);
    expect(frame.getAttribute("aria-busy")).toBe("false");
    expect(frame.style.opacity).toBe("");
    expect(frame.style.pointerEvents).toBe("");
  });

  it("passes on link clicks and scrolling from its own page", () => {
    const { frame, token, onNavigate, onScroll } = renderFrame();
    post({ type: "scroll", scrollY: 300, token }, frame.contentWindow);
    post({ type: "navigate", href: "lighthouse.zz", scrollY: 310, token }, frame.contentWindow);
    expect(onScroll).toHaveBeenNthCalledWith(1, 300);
    expect(onScroll).toHaveBeenNthCalledWith(2, 310);
    expect(onNavigate).toHaveBeenCalledWith("lighthouse.zz");
  });

  it("ignores messages from any other window, or without this render's token", () => {
    const { frame, token, onNavigate, onScroll } = renderFrame();
    post({ type: "navigate", href: "lighthouse.zz", scrollY: 0, token }, window);
    post({ type: "navigate", href: "lighthouse.zz", scrollY: 0, token: "forged" }, frame.contentWindow);
    post({ type: "navigate", href: "lighthouse.zz", scrollY: 0, token }, null);
    expect(onNavigate).not.toHaveBeenCalled();
    expect(onScroll).not.toHaveBeenCalled();
  });
});
