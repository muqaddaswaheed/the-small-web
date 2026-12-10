import { describe, expect, it, vi } from "vitest";
import type { RecordVisitInput } from "@/services/api-types";
import { createVisitRecorder } from "./visit-recorder";

function visit(address: string, via: RecordVisitInput["via"]): RecordVisitInput {
  return { address, via, referrer: null };
}

/** A send() whose calls finish only when released, in any order. */
function controllableSend() {
  const started: string[] = [];
  const release = new Map<string, () => void>();
  const fail = new Map<string, (error: Error) => void>();
  const send = vi.fn((personId: string, input: RecordVisitInput) => {
    const key = `${personId}:${input.via}:${input.address}`;
    started.push(key);
    return new Promise<void>((resolve, reject) => {
      release.set(key, resolve);
      fail.set(key, reject);
    });
  });
  return { send, started, release, fail };
}

const tick = () => new Promise((resolve) => setTimeout(resolve, 0));

describe("createVisitRecorder", () => {
  it("sends a person's visits one at a time, in the order they happened", async () => {
    const { send, started, release } = controllableSend();
    const record = createVisitRecorder({ send });

    void record("muqaddas", visit("b.zz", "back"));
    void record("muqaddas", visit("a.zz", "back"));
    void record("muqaddas", visit("b.zz", "forward"));
    await tick();
    expect(started).toEqual(["muqaddas:back:b.zz"]);

    release.get("muqaddas:back:b.zz")!();
    await tick();
    expect(started).toEqual(["muqaddas:back:b.zz", "muqaddas:back:a.zz"]);

    release.get("muqaddas:back:a.zz")!();
    await tick();
    expect(started.at(-1)).toBe("muqaddas:forward:b.zz");
  });

  it("reports a failed visit and carries on with the next one", async () => {
    const { send, started, fail, release } = controllableSend();
    const onFailed = vi.fn();
    const onRecorded = vi.fn();
    const record = createVisitRecorder({ send, onFailed, onRecorded });

    const first = record("ali", visit("a.zz", "typed"));
    const second = record("ali", visit("b.zz", "link"));
    await tick();
    fail.get("ali:typed:a.zz")!(new Error("offline"));
    await first;
    expect(onFailed).toHaveBeenCalledWith("ali", expect.any(Error));

    await tick();
    expect(started).toEqual(["ali:typed:a.zz", "ali:link:b.zz"]);
    release.get("ali:link:b.zz")!();
    await second;
    expect(onRecorded).toHaveBeenCalledExactlyOnceWith("ali");
  });

  it("does not make one person wait for another", async () => {
    const { send, started } = controllableSend();
    const record = createVisitRecorder({ send });
    void record("muqaddas", visit("a.zz", "typed"));
    void record("ali", visit("x.zz", "typed"));
    await tick();
    expect(started).toEqual(["muqaddas:typed:a.zz", "ali:typed:x.zz"]);
  });
});
