import { act, fireEvent, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError, NETWORK_ERROR } from "@/services/api-client";
import type { SearchResult, Visit } from "@/services/api-types";
import { searchSites } from "@/services/search.service";
import { getSite } from "@/services/sites.service";
import { recordVisit } from "@/services/visits.service";
import { Viewport } from "../components/Viewport";
import { activeSession, currentEntry, pageLabel } from "../model/navigation.selectors";
import { renderBrowser, siteAt } from "../test-utils";

vi.mock("@/services/sites.service", () => ({ getSite: vi.fn() }));
vi.mock("@/services/visits.service", () => ({ recordVisit: vi.fn() }));
vi.mock("@/services/search.service", () => ({ searchSites: vi.fn(), MAX_QUERY_LENGTH: 100 }));

const searchMock = vi.mocked(searchSites);
const recordVisitMock = vi.mocked(recordVisit);

function resultFor(address: string): SearchResult {
  return {
    address,
    title: `Title of ${address}`,
    titleHighlights: [],
    author: { id: "author-1", name: "Waniya" },
    snippet: `The tide comes in at ${address}.`,
    highlights: [[4, 8]],
    score: 1.5,
  };
}

beforeEach(() => {
  vi.mocked(getSite).mockReset();
  vi.mocked(getSite).mockImplementation(async (address) => siteAt(address));
  recordVisitMock.mockReset();
  recordVisitMock.mockResolvedValue({} as Visit);
  searchMock.mockReset();
  searchMock.mockImplementation(async (query) => ({
    query,
    results: [resultFor("saltmarsh.zz"), resultFor("ferry.zz")],
  }));
});

function start() {
  const view = renderBrowser(<Viewport />);
  act(() => view.live.actions.selectPerson("muqaddas"));
  return view;
}

const addresses = (state: Parameters<typeof activeSession>[0]) =>
  activeSession(state).entries.map((entry) => pageLabel(entry.page));

describe("searching", () => {
  it("shows results as a page, opens one as a visit via search, and comes back to them unchanged", async () => {
    const { live } = start();
    await act(() => live.actions.navigate({ kind: "search", query: "tide" }, "search"));

    expect(searchMock).toHaveBeenCalledWith("tide", expect.any(AbortSignal));
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Search results for “tide”");
    expect(recordVisitMock).not.toHaveBeenCalled(); // a search is not an address

    // Scroll the results, then open the second one.
    const list = screen.getByTestId("search-results");
    list.scrollTop = 260;
    fireEvent.scroll(list);
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /Title of ferry\.zz/ }));
    });

    expect(currentEntry(live.state)?.page).toMatchObject({ kind: "site", address: "ferry.zz" });
    expect(recordVisitMock.mock.calls).toEqual([
      ["muqaddas", { address: "ferry.zz", via: "search", referrer: null }],
    ]);

    act(() => live.actions.back());
    expect(currentEntry(live.state)).toMatchObject({
      page: { kind: "search", query: "tide", results: [resultFor("saltmarsh.zz"), resultFor("ferry.zz")] },
      scrollY: 260,
    });
    expect(searchMock).toHaveBeenCalledTimes(1); // shown from the snapshot
    expect(recordVisitMock).toHaveBeenCalledTimes(1); // going back to results is not a visit
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
  });

  it("says when nothing matched", async () => {
    searchMock.mockResolvedValueOnce({ query: "xylophone", results: [] });
    const { live } = start();
    await act(() => live.actions.navigate({ kind: "search", query: "xylophone" }, "search"));

    expect(screen.getByText("No pages mention “xylophone”.")).toBeTruthy();
    expect(addresses(live.state)).toEqual(['search for "xylophone"']);
  });

  it("keeps the page and says why when the search cannot be run", async () => {
    const { live } = start();
    await act(() => live.actions.navigate({ kind: "site", address: "lighthouse.zz" }, "typed"));
    searchMock.mockRejectedValueOnce(new ApiError(0, NETWORK_ERROR, "offline"));

    await act(() => live.actions.navigate({ kind: "search", query: "tide" }, "search"));
    expect(addresses(live.state)).toEqual(["lighthouse.zz"]);
    expect(live.state.error).toMatch(/Couldn't reach the small web/);
  });

  it("does not give search results as the referrer of a link", async () => {
    const { live } = start();
    await act(() => live.actions.navigate({ kind: "search", query: "tide" }, "search"));
    await act(() => live.actions.followLink("ferry.zz"));
    expect(recordVisitMock.mock.calls).toEqual([
      ["muqaddas", { address: "ferry.zz", via: "link", referrer: null }],
    ]);
  });
});
