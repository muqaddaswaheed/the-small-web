import { act, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError, NETWORK_ERROR } from "@/services/api-client";
import type { Person, Site, Visit } from "@/services/api-types";
import { listPeople } from "@/services/people.service";
import { getSite } from "@/services/sites.service";
import { recordVisit } from "@/services/visits.service";
import { Viewport } from "../components/Viewport";
import { useForgetMissingPeople } from "../hooks/useForgetMissingPeople";
import { initialBrowserState } from "../model/navigation.reducer";
import { activeSession, currentEntry, pageLabel } from "../model/navigation.selectors";
import type { BrowserState } from "../model/navigation.types";
import { BROWSER_STATE_KEY, saveBrowserState } from "../model/persisted-state";
import { renderBrowser, siteAt } from "../test-utils";

vi.mock("@/services/sites.service", () => ({ getSite: vi.fn() }));
vi.mock("@/services/visits.service", () => ({ recordVisit: vi.fn() }));
vi.mock("@/services/people.service", () => ({ listPeople: vi.fn() }));

const getSiteMock = vi.mocked(getSite);
const recordVisitMock = vi.mocked(recordVisit);
const listPeopleMock = vi.mocked(listPeople);

const person = (id: string, name: string): Person => ({ id, slug: id, name });

beforeEach(() => {
  getSiteMock.mockReset();
  getSiteMock.mockImplementation(async (address) => siteAt(address));
  recordVisitMock.mockReset();
  recordVisitMock.mockResolvedValue({} as Visit);
  listPeopleMock.mockReset();
  listPeopleMock.mockResolvedValue([person("muqaddas", "Muqaddas"), person("ali", "Ali")]);
});

/** What a reload of the tab finds, once these stacks have been saved. */
function savedTab(state: BrowserState) {
  saveBrowserState(window.sessionStorage, state);
}

/** Muqaddas back on A (left at 300) with B ahead; neither page's copy was kept. */
const withoutCopies: BrowserState = {
  ...initialBrowserState,
  activePersonId: "muqaddas",
  sessions: {
    muqaddas: {
      index: 0,
      entries: [
        { id: "a", page: { kind: "unloaded", address: "a.zz" }, scrollY: 300 },
        { id: "b", page: { kind: "unloaded", address: "b.zz" }, scrollY: 0 },
      ],
    },
  },
};

describe("BrowserProvider across a reload", () => {
  it("finds every person where they were, with Back, Forward and the live scroll", async () => {
    const first = renderBrowser();
    act(() => first.live.actions.selectPerson("muqaddas"));
    await act(() => first.live.actions.navigate({ kind: "site", address: "a.zz" }, "typed"));
    await act(() => first.live.actions.navigate({ kind: "site", address: "b.zz" }, "typed"));
    await act(() => first.live.actions.navigate({ kind: "site", address: "c.zz" }, "typed"));
    act(() => first.live.actions.back());
    act(() => first.live.actions.selectPerson("ali"));
    await act(() => first.live.actions.navigate({ kind: "site", address: "x.zz" }, "typed"));
    act(() => first.live.actions.selectPerson("muqaddas"));
    first.live.actions.registerScroll(() => 222); // Muqaddas is reading B, scrolled to 222

    act(() => {
      window.dispatchEvent(new Event("pagehide"));
    });
    const before = first.live.state;
    first.unmount();

    const { live } = renderBrowser();
    expect(live.state.activePersonId).toBe("muqaddas");
    expect(live.state.sessions.ali).toEqual(before.sessions.ali);
    expect(activeSession(live.state).entries.map((entry) => pageLabel(entry.page))).toEqual([
      "a.zz",
      "b.zz",
      "c.zz",
    ]);
    expect(currentEntry(live.state)).toMatchObject({ page: { address: "b.zz" }, scrollY: 222 });

    getSiteMock.mockClear();
    act(() => live.actions.forward());
    expect(currentEntry(live.state)?.page).toEqual({ kind: "site", address: "c.zz", site: siteAt("c.zz") });
    expect(getSiteMock).not.toHaveBeenCalled(); // shown from the kept copy
  });

  it("saves shortly after each change, without waiting for the tab to close", async () => {
    const { live } = renderBrowser();
    act(() => live.actions.selectPerson("muqaddas"));
    await act(() => live.actions.navigate({ kind: "site", address: "a.zz" }, "typed"));

    await waitFor(() => {
      const saved = JSON.parse(window.sessionStorage.getItem(BROWSER_STATE_KEY) ?? "null");
      expect(saved?.sessions?.muqaddas?.entries?.[0]?.page?.address).toBe("a.zz");
    });
  });

  it("starts fresh when what was saved is not well formed", () => {
    window.sessionStorage.setItem(BROWSER_STATE_KEY, '{"version":1,"sessions":{"muqaddas":"oops"}}');
    const { live } = renderBrowser();
    expect(live.state).toEqual(initialBrowserState);
  });

  it("fetches a page whose copy was not kept again, keeping its place", async () => {
    let release: ((site: Site) => void) | undefined;
    getSiteMock.mockImplementation(
      (address) => new Promise<Site>((resolve) => (release = () => resolve(siteAt(address)))),
    );
    savedTab(withoutCopies);
    const { live } = renderBrowser(<Viewport />);

    expect(screen.getByRole("status").textContent).toBe("Opening a.zz again…");
    expect(getSiteMock).toHaveBeenCalledWith("a.zz", expect.any(AbortSignal));

    await act(async () => release?.(siteAt("a.zz")));
    expect(currentEntry(live.state)).toEqual({
      id: "a",
      page: { kind: "site", address: "a.zz", site: siteAt("a.zz") },
      scrollY: 300,
    });
    expect(screen.getByTitle("Title of a.zz").tagName).toBe("IFRAME");
    expect(recordVisitMock).not.toHaveBeenCalled(); // showing it again is not a new visit
  });

  it("keeps an unloaded page's place when it is left before it comes back", async () => {
    getSiteMock.mockImplementation(() => new Promise<Site>(() => {}));
    savedTab(withoutCopies);
    const { live } = renderBrowser(<Viewport />);

    act(() => live.actions.forward());
    act(() => live.actions.back());
    expect(currentEntry(live.state)).toMatchObject({ id: "a", scrollY: 300 });
  });

  it("offers to try again when the page cannot be fetched", async () => {
    getSiteMock.mockRejectedValueOnce(new ApiError(0, NETWORK_ERROR, "offline"));
    savedTab(withoutCopies);
    const { live } = renderBrowser(<Viewport />);

    await waitFor(() => expect(live.state.error).toMatch(/Couldn't reach the small web/));
    act(() => screen.getByRole("button", { name: "Try again" }).click());

    await waitFor(() => expect(currentEntry(live.state)?.page.kind).toBe("site"));
    expect(live.state.error).toBeNull();
  });

  it("drops the stacks of someone no longer in the list, and asks who is browsing", async () => {
    savedTab({
      ...withoutCopies,
      activePersonId: "gone",
      sessions: { ...withoutCopies.sessions, gone: { index: -1, entries: [] } },
    });
    function ForgetMissing() {
      useForgetMissingPeople();
      return null;
    }
    const { live } = renderBrowser(<ForgetMissing />);

    await waitFor(() => expect(live.state.activePersonId).toBeNull());
    expect(Object.keys(live.state.sessions)).toEqual(["muqaddas"]);
  });
});
