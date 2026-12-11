import { act, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/services/api-client";
import type { PublishSiteInput, Visit } from "@/services/api-types";
import { listPeople } from "@/services/people.service";
import { publishSite } from "@/services/publish.service";
import { getSite } from "@/services/sites.service";
import { listVisits, recordVisit } from "@/services/visits.service";
import { activeSession, canGoForward, currentEntry, pageLabel } from "../model/navigation.selectors";
import { renderBrowser, siteAt } from "../test-utils";
import { BrowserScreen } from "./BrowserApp";

vi.mock("@/services/sites.service", () => ({ getSite: vi.fn() }));
vi.mock("@/services/visits.service", () => ({ recordVisit: vi.fn(), listVisits: vi.fn() }));
vi.mock("@/services/people.service", () => ({ listPeople: vi.fn() }));
vi.mock("@/services/publish.service", () => ({ publishSite: vi.fn(), MAX_HTML_LENGTH: 100_000 }));

/** Addresses that have a site; anything else is Nowhere until it is published. */
let live: Set<string>;

beforeEach(() => {
  live = new Set(["lighthouse.zz", "saltmarsh.zz"]);
  vi.mocked(getSite).mockReset();
  vi.mocked(getSite).mockImplementation(async (address) => {
    if (!live.has(address)) {
      throw new ApiError(404, "SITE_NOT_FOUND", `Nothing lives at ${address}`, { address });
    }
    return siteAt(address);
  });
  vi.mocked(recordVisit).mockReset();
  vi.mocked(recordVisit).mockResolvedValue({} as Visit);
  vi.mocked(listVisits).mockResolvedValue({ items: [], nextCursor: null });
  vi.mocked(listPeople).mockResolvedValue([
    { id: "p-muqaddas", slug: "muqaddas", name: "Muqaddas" },
    { id: "p-abdullah", slug: "abdullah", name: "Abdullah" },
  ]);
  vi.mocked(publishSite).mockReset();
  vi.mocked(publishSite).mockImplementation(async (input: PublishSiteInput) => {
    live.add(input.address);
    return {
      id: "new",
      address: input.address,
      title: "A new page",
      author: { id: input.authorId, name: "Muqaddas" },
      publishedAt: "2026-12-10T12:00:00.000Z",
    };
  });
});

async function start() {
  const user = userEvent.setup();
  const view = renderBrowser(<BrowserScreen />);
  act(() => view.live.actions.selectPerson("p-muqaddas"));
  await screen.findByRole("option", { name: "Abdullah" }); // people loaded
  return { ...view, user };
}

const addresses = (state: Parameters<typeof activeSession>[0]) =>
  activeSession(state).entries.map((entry) => pageLabel(entry.page));

describe("publishing from the browser", () => {
  it("publishes at a Nowhere address and shows the stored page in its place", async () => {
    const { live: browser, user } = await start();
    await act(() => browser.actions.navigate({ kind: "site", address: "lighthouse.zz" }, "typed"));
    await act(() => browser.actions.followLink("foghorn.zz"));
    expect(currentEntry(browser.state)?.page.kind).toBe("nowhere");

    await user.click(screen.getByRole("button", { name: "Publish something here" }));
    const dialog = screen.getByRole("dialog", { name: "Publish a site" });
    expect(within(dialog).getByRole<HTMLInputElement>("textbox", { name: "Address" }).value).toBe(
      "foghorn.zz",
    );
    await user.click(within(dialog).getByRole("button", { name: "Publish" }));

    await waitFor(() => expect(currentEntry(browser.state)?.page.kind).toBe("site"));
    expect(dialog.isConnected).toBe(false);
    expect(publishSite).toHaveBeenCalledWith(
      expect.objectContaining({ address: "foghorn.zz", authorId: "p-muqaddas" }),
    );
    // Like reloading the page: the Nowhere entry is replaced, not stacked.
    expect(addresses(browser.state)).toEqual(["lighthouse.zz", "foghorn.zz"]);
    await waitFor(() =>
      expect(vi.mocked(recordVisit).mock.calls.at(-1)).toEqual([
        "p-muqaddas",
        { address: "foghorn.zz", via: "publish", referrer: null },
      ]),
    );
  });

  it("leaves a Nowhere page gone back to as it was, even once something is published there", async () => {
    const { live: browser, user } = await start();
    await act(() => browser.actions.navigate({ kind: "site", address: "foghorn.zz" }, "typed"));
    await act(() => browser.actions.navigate({ kind: "site", address: "saltmarsh.zz" }, "typed"));

    await user.click(screen.getByRole("button", { name: "Publish" }));
    const dialog = screen.getByRole("dialog", { name: "Publish a site" });
    await user.type(within(dialog).getByRole("textbox", { name: "Address" }), "foghorn.zz");
    await user.click(within(dialog).getByRole("button", { name: "Publish" }));
    await waitFor(() => expect(addresses(browser.state)).toEqual(["foghorn.zz", "saltmarsh.zz", "foghorn.zz"]));
    expect(currentEntry(browser.state)?.page.kind).toBe("site");

    act(() => browser.actions.back());
    act(() => browser.actions.back());
    expect(currentEntry(browser.state)?.page).toEqual({ kind: "nowhere", address: "foghorn.zz" });
  });

  it("closes without publishing, and the page underneath is unchanged", async () => {
    const { live: browser, user } = await start();
    await act(() => browser.actions.navigate({ kind: "site", address: "saltmarsh.zz" }, "typed"));
    await user.click(screen.getByRole("button", { name: "Publish" }));
    await user.click(screen.getByRole("button", { name: "Cancel" }));

    expect(screen.queryByRole("dialog")).toBeNull();
    expect(publishSite).not.toHaveBeenCalled();
    expect(addresses(browser.state)).toEqual(["saltmarsh.zz"]);
  });
});

describe("jumping from history", () => {
  it("goes to the row's address as a history visit, and the pages ahead are lost", async () => {
    vi.mocked(listVisits).mockResolvedValue({
      items: [
        {
          id: "v-1",
          address: "lighthouse.zz",
          title: "Keeper's Log",
          found: true,
          via: "typed",
          referrer: null,
          at: "2026-12-10T11:00:00.000Z",
        },
      ],
      nextCursor: null,
    });
    const { live: browser, user } = await start();
    await act(() => browser.actions.navigate({ kind: "site", address: "saltmarsh.zz" }, "typed"));
    await act(() => browser.actions.navigate({ kind: "site", address: "foghorn.zz" }, "typed"));
    act(() => browser.actions.back());
    expect(canGoForward(browser.state)).toBe(true);

    await user.click(screen.getByRole("button", { name: "History" }));
    await user.click(await screen.findByTitle("Go to lighthouse.zz"));

    await waitFor(() => expect(addresses(browser.state)).toEqual(["saltmarsh.zz", "lighthouse.zz"]));
    expect(canGoForward(browser.state)).toBe(false);
    await waitFor(() =>
      expect(vi.mocked(recordVisit).mock.calls.at(-1)).toEqual([
        "p-muqaddas",
        { address: "lighthouse.zz", via: "history", referrer: null },
      ]),
    );
  });
});
