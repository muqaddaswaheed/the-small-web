import { act, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError, NETWORK_ERROR } from "@/services/api-client";
import type { Site, Visit } from "@/services/api-types";
import { getSite } from "@/services/sites.service";
import { recordVisit } from "@/services/visits.service";
import { activeSession, currentEntry, pageLabel } from "../model/navigation.selectors";
import type { Entry } from "../model/navigation.types";
import { renderBrowser, siteAt } from "../test-utils";

vi.mock("@/services/sites.service", () => ({ getSite: vi.fn() }));
vi.mock("@/services/visits.service", () => ({ recordVisit: vi.fn() }));

const getSiteMock = vi.mocked(getSite);
const recordVisitMock = vi.mocked(recordVisit);

function nothingAt(address: string) {
  return new ApiError(404, "SITE_NOT_FOUND", `Nothing lives at ${address}`, { address });
}

beforeEach(() => {
  getSiteMock.mockReset();
  recordVisitMock.mockReset();
  getSiteMock.mockImplementation(async (address) => {
    if (address.startsWith("ghost")) throw nothingAt(address);
    return siteAt(address);
  });
  recordVisitMock.mockResolvedValue({} as Visit);
});

function start() {
  const view = renderBrowser();
  act(() => view.live.actions.selectPerson("muqaddas"));
  return view;
}

const addresses = (state: Parameters<typeof activeSession>[0]) =>
  activeSession(state).entries.map((entry) => pageLabel(entry.page));

/** Where an entry is: its address, or `search for "…"`. */
const where = (entry: Entry | null) => (entry === null ? null : pageLabel(entry.page));

describe("BrowserProvider", () => {
  it("records every arrival, with how it happened, in order", async () => {
    const { live } = start();
    await act(() => live.actions.navigate({ kind: "site", address: "saltmarsh.zz" }, "typed"));
    await act(() => live.actions.followLink("lighthouse.zz"));
    act(() => live.actions.back());
    act(() => live.actions.forward());
    await act(() => live.actions.followLink("ghost.zz"));

    expect(currentEntry(live.state)?.page).toEqual({ kind: "nowhere", address: "ghost.zz" });
    await waitFor(() => expect(recordVisitMock).toHaveBeenCalledTimes(5));
    expect(recordVisitMock.mock.calls).toEqual([
      ["muqaddas", { address: "saltmarsh.zz", via: "typed", referrer: null }],
      ["muqaddas", { address: "lighthouse.zz", via: "link", referrer: "saltmarsh.zz" }],
      ["muqaddas", { address: "saltmarsh.zz", via: "back", referrer: null }],
      ["muqaddas", { address: "lighthouse.zz", via: "forward", referrer: null }],
      ["muqaddas", { address: "ghost.zz", via: "link", referrer: "lighthouse.zz" }],
    ]);
  });

  it("does nothing for a link that is not an address", async () => {
    const { live } = start();
    await act(() => live.actions.navigate({ kind: "site", address: "saltmarsh.zz" }, "typed"));
    getSiteMock.mockClear();

    await act(() => live.actions.followLink("https://example.com/"));
    await act(() => live.actions.followLink("javascript:alert(1)"));
    expect(getSiteMock).not.toHaveBeenCalled();
    expect(addresses(live.state)).toEqual(["saltmarsh.zz"]);
  });

  it("never shows a slow page once Back has been pressed", async () => {
    let release: ((site: Site) => void) | undefined;
    getSiteMock.mockImplementation((address, signal) => {
      if (address !== "slow.zz") return Promise.resolve(siteAt(address));
      return new Promise<Site>((resolve, reject) => {
        release = resolve;
        signal?.addEventListener("abort", () =>
          reject(new DOMException("The load was stopped.", "AbortError")),
        );
      });
    });
    const { live } = start();
    await act(() => live.actions.navigate({ kind: "site", address: "a.zz" }, "typed"));
    await act(() => live.actions.navigate({ kind: "site", address: "b.zz" }, "typed"));

    let slow: Promise<void> | undefined;
    act(() => {
      slow = live.actions.followLink("slow.zz");
    });
    expect(live.state.pending?.target).toEqual({ kind: "site", address: "slow.zz" });

    act(() => live.actions.back());
    release?.(siteAt("slow.zz"));
    await act(() => slow!);

    expect(where(currentEntry(live.state))).toBe("a.zz");
    expect(addresses(live.state)).toEqual(["a.zz", "b.zz"]);
    expect(live.state.pending).toBeNull();
    await waitFor(() => expect(recordVisitMock).toHaveBeenCalledTimes(3));
    expect(recordVisitMock.mock.calls.map(([, visit]) => visit.address)).toEqual([
      "a.zz",
      "b.zz",
      "a.zz",
    ]);
  });

  it("keeps the page and says why when the API cannot be reached", async () => {
    const { live } = start();
    await act(() => live.actions.navigate({ kind: "site", address: "a.zz" }, "typed"));
    getSiteMock.mockRejectedValueOnce(new ApiError(0, NETWORK_ERROR, "offline"));

    await act(() => live.actions.navigate({ kind: "site", address: "b.zz" }, "typed"));

    expect(addresses(live.state)).toEqual(["a.zz"]);
    expect(live.state.error).toMatch(/Couldn't reach the small web/);
    expect(recordVisitMock).toHaveBeenCalledTimes(1);
  });

  it("keeps browsing, with a notice, when a visit cannot be saved", async () => {
    recordVisitMock.mockRejectedValueOnce(new ApiError(0, NETWORK_ERROR, "offline"));
    const { live } = start();
    await act(() => live.actions.navigate({ kind: "site", address: "a.zz" }, "typed"));

    await waitFor(() => expect(live.state.notice).toMatch(/couldn't be saved/));
    expect(where(currentEntry(live.state))).toBe("a.zz");
  });

  it("saves where the page was scrolled to when the person leaves it", async () => {
    const { live } = start();
    await act(() => live.actions.navigate({ kind: "site", address: "a.zz" }, "typed"));
    const unregister = live.actions.registerScroll(() => 345);

    await act(() => live.actions.navigate({ kind: "site", address: "b.zz" }, "typed"));
    unregister();
    act(() => live.actions.back());

    expect(currentEntry(live.state)).toMatchObject({ scrollY: 345 });
  });
});
