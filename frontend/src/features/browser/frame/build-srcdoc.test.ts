import { JSDOM } from "jsdom";
import { describe, expect, it, vi } from "vitest";
import { buildSrcDoc, frameContentSecurityPolicy } from "./build-srcdoc";

const PARENT_ORIGIN = "http://app.test";
const TOKEN = "t0ken";

describe("buildSrcDoc", () => {
  const doc = buildSrcDoc("<h1>Keeper's Log</h1>", {
    nonce: "n0nce",
    token: TOKEN,
    parentOrigin: PARENT_ORIGIN,
    restoreY: 0,
  });

  it("puts the policy first, then the nonce-tagged bridge, then the page", () => {
    const policy = doc.indexOf('http-equiv="Content-Security-Policy"');
    const bridge = doc.indexOf('<script nonce="n0nce">');
    const body = doc.indexOf("<body><h1>Keeper's Log</h1></body>");
    expect(policy).toBeGreaterThan(-1);
    expect(bridge).toBeGreaterThan(policy);
    expect(body).toBeGreaterThan(bridge);
    expect(doc.match(/<script/g)).toHaveLength(1);
  });

  it("lets only the nonce run and loads nothing from a network", () => {
    const policy = frameContentSecurityPolicy("n0nce");
    expect(policy).toContain("default-src 'none'");
    expect(policy).toContain("script-src 'nonce-n0nce'");
    expect(policy).toContain("img-src data:");
    expect(policy).toContain("form-action 'none'");
    expect(policy).toContain("base-uri 'none'");
    expect(policy).not.toMatch(/script-src[^;]*unsafe/);
    expect(doc).toContain(`content="${policy}"`);
  });

  it("cannot be broken out of through the bridge configuration", () => {
    const hostile = buildSrcDoc("", {
      nonce: "n",
      token: "</script><script>alert(1)</script>",
      parentOrigin: PARENT_ORIGIN,
      restoreY: 0,
    });
    expect(hostile.match(/<script/g)).toHaveLength(1);
    expect(hostile.match(/<\/script>/g)).toHaveLength(1);
  });
});

/** Loads a srcdoc into a fresh window, running its scripts as the frame would. */
function openFrame(body: string, restoreY = 0) {
  const posted: Array<{ message: Record<string, unknown>; targetOrigin: string }> = [];
  const scrollTo = vi.fn();
  const dom = new JSDOM(
    buildSrcDoc(body, { nonce: "n0nce", token: TOKEN, parentOrigin: PARENT_ORIGIN, restoreY }),
    {
      runScripts: "dangerously",
      beforeParse(window) {
        // A top-level window is its own parent, so this catches what the bridge sends.
        window.postMessage = ((message: Record<string, unknown>, targetOrigin: string) => {
          posted.push({ message, targetOrigin });
        }) as typeof window.postMessage;
        window.scrollTo = scrollTo as unknown as typeof window.scrollTo;
      },
    },
  );
  const loaded = new Promise<void>((resolve) => {
    dom.window.addEventListener("load", () => resolve());
  });
  const messages = () => posted.map((entry) => entry.message);
  return { window: dom.window, posted, messages, scrollTo, loaded };
}

function click(target: Element, init: MouseEventInit = {}, type = "click") {
  const view = target.ownerDocument.defaultView!;
  const event = new view.MouseEvent(type, { bubbles: true, cancelable: true, ...init });
  target.dispatchEvent(event);
  return event;
}

describe("the bridge inside the frame", () => {
  it("settles at the bottom of a page now shorter than where it was left, once its height holds", async () => {
    // jsdom lays nothing out: the page measures 0 high, so it cannot scroll at all.
    const frame = openFrame("<p>Short page</p>", 480);
    await frame.loaded;
    expect(frame.scrollTo).toHaveBeenCalledWith(0, 480);
    expect(frame.posted).toEqual([]); // not yet: the height may still change

    await vi.waitFor(() => expect(frame.posted).toHaveLength(1));
    expect(frame.posted).toEqual([
      { message: { type: "ready", scrollY: 0, token: TOKEN }, targetOrigin: PARENT_ORIGIN },
    ]);
    expect(frame.scrollTo).toHaveBeenCalledTimes(6);
  });

  it("is not fooled by a page that measures short for a moment after loading", async () => {
    const dom = new JSDOM(
      buildSrcDoc("<p>Long page</p>", {
        nonce: "n0nce",
        token: TOKEN,
        parentOrigin: PARENT_ORIGIN,
        restoreY: 124,
      }),
      {
        runScripts: "dangerously",
        beforeParse(window) {
          const posted: unknown[] = [];
          (window as unknown as { posted: unknown[] }).posted = posted;
          window.postMessage = ((message: unknown) => posted.push(message)) as typeof window.postMessage;
          // Seen in Chrome: at load the page measures exactly as high as the frame
          // (685), so it cannot scroll; a moment later it is 809 high.
          let height = 685;
          let calls = 0;
          Object.defineProperty(window, "innerHeight", { value: 685, configurable: true });
          Object.defineProperty(window.Element.prototype, "scrollHeight", { get: () => height });
          window.scrollTo = ((_x: number, y: number) => {
            calls += 1;
            if (calls >= 2) height = 809;
            const scrollY = Math.min(y, Math.max(0, height - 685));
            Object.defineProperty(window, "scrollY", { value: scrollY, configurable: true });
          }) as typeof window.scrollTo;
        },
      },
    );
    const posted = (dom.window as unknown as { posted: Array<Record<string, unknown>> }).posted;
    await vi.waitFor(() => expect(posted.some((m) => m.type === "ready")).toBe(true));
    expect(posted).toEqual([{ type: "ready", scrollY: 124, token: TOKEN }]);
  });

  it("keeps restoring until the frame can scroll, then reports where it got to", async () => {
    let calls = 0;
    const dom = new JSDOM(
      buildSrcDoc("<p>Long page</p>", {
        nonce: "n0nce",
        token: TOKEN,
        parentOrigin: PARENT_ORIGIN,
        restoreY: 480,
      }),
      {
        runScripts: "dangerously",
        beforeParse(window) {
          const posted: unknown[] = [];
          (window as unknown as { posted: unknown[] }).posted = posted;
          window.postMessage = ((message: unknown) => posted.push(message)) as typeof window.postMessage;
          Object.defineProperty(window.Element.prototype, "scrollHeight", { get: () => 4000 });
          // Like a frame that is not sized yet: the first two scrolls are lost.
          window.scrollTo = ((_x: number, y: number) => {
            calls += 1;
            if (calls >= 3) Object.defineProperty(window, "scrollY", { value: y, configurable: true });
          }) as typeof window.scrollTo;
        },
      },
    );
    const posted = (dom.window as unknown as { posted: Array<Record<string, unknown>> }).posted;
    await vi.waitFor(() => expect(posted.some((m) => m.type === "ready")).toBe(true));
    expect(calls).toBe(3);
    expect(posted).toEqual([{ type: "ready", scrollY: 480, token: TOKEN }]);
  });

  it("does not scroll on load for a page seen for the first time", async () => {
    const frame = openFrame("<p>Short page</p>");
    await frame.loaded;
    expect(frame.scrollTo).not.toHaveBeenCalled();
  });

  it("cancels a link click and asks the app to navigate instead", async () => {
    const frame = openFrame('<p>See <a href="lighthouse.zz"><b>the keeper</b></a>.</p>');
    await frame.loaded;
    const event = click(frame.window.document.querySelector("b")!);
    expect(event.defaultPrevented).toBe(true);
    expect(frame.messages()).toContainEqual({
      type: "navigate",
      href: "lighthouse.zz",
      scrollY: 0,
      token: TOKEN,
    });
    expect(frame.posted.every((entry) => entry.targetOrigin === PARENT_ORIGIN)).toBe(true);
  });

  it("cancels middle, modified and href-less link clicks without navigating", async () => {
    const frame = openFrame('<a id="real" href="ferry.zz">Ferry</a><a id="stripped">Gone</a>');
    await frame.loaded;
    const document = frame.window.document;
    const real = document.getElementById("real")!;

    expect(click(real, { button: 1 }, "auxclick").defaultPrevented).toBe(true);
    expect(click(real, { ctrlKey: true }).defaultPrevented).toBe(true);
    expect(click(real, { shiftKey: true }).defaultPrevented).toBe(true);
    expect(click(document.getElementById("stripped")!).defaultPrevented).toBe(true);
    expect(frame.messages().filter((message) => message.type === "navigate")).toEqual([]);
  });

  it("leaves clicks outside links alone", async () => {
    const frame = openFrame("<p id='text'>Just prose.</p>");
    await frame.loaded;
    expect(click(frame.window.document.getElementById("text")!).defaultPrevented).toBe(false);
    expect(frame.messages()).toEqual([{ type: "ready", scrollY: 0, token: TOKEN }]);
  });

  it("reports scrolling at most every 100 ms, ending with the latest position", async () => {
    const frame = openFrame("<p>Long page</p>");
    await frame.loaded;
    Object.defineProperty(frame.window, "scrollY", { value: 260, configurable: true });
    for (let i = 0; i < 5; i++) frame.window.dispatchEvent(new frame.window.Event("scroll"));
    await new Promise((resolve) => setTimeout(resolve, 150));

    const scrolls = frame.messages().filter((message) => message.type === "scroll");
    expect(scrolls).toEqual([{ type: "scroll", scrollY: 260, token: TOKEN }]);
  });
});
