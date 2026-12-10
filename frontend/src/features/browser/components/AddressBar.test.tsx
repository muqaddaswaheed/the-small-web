import { act, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Visit } from "@/services/api-types";
import { searchSites } from "@/services/search.service";
import { getSite } from "@/services/sites.service";
import { recordVisit } from "@/services/visits.service";
import { activeSession } from "../model/navigation.selectors";
import { renderBrowser, siteAt } from "../test-utils";
import { AddressBar } from "./AddressBar";

vi.mock("@/services/sites.service", () => ({ getSite: vi.fn() }));
vi.mock("@/services/visits.service", () => ({ recordVisit: vi.fn() }));
vi.mock("@/services/search.service", () => ({ searchSites: vi.fn(), MAX_QUERY_LENGTH: 100 }));

beforeEach(() => {
  vi.mocked(searchSites).mockReset();
  vi.mocked(searchSites).mockImplementation(async (query) => ({ query, results: [] }));
  vi.mocked(getSite).mockReset();
  vi.mocked(getSite).mockImplementation(async (address) => siteAt(address));
  vi.mocked(recordVisit).mockResolvedValue({} as Visit);
});

function setup() {
  const user = userEvent.setup();
  const view = renderBrowser(<AddressBar />);
  act(() => view.live.actions.selectPerson("muqaddas"));
  const input = screen.getByRole<HTMLInputElement>("textbox", { name: "Address" });
  return { ...view, user, input };
}

describe("AddressBar", () => {
  it("says when the input is not an address, and fetches nothing", async () => {
    const { user, input, live } = setup();
    await user.type(input, "not an address{Enter}");

    expect(screen.getByRole("alert").textContent).toBe(
      '"not an address" is not an address. Addresses look like saltmarsh.zz.',
    );
    expect(input.getAttribute("aria-invalid")).toBe("true");
    expect(getSite).not.toHaveBeenCalled();
    expect(activeSession(live.state).entries).toEqual([]);
  });

  it("offers to search for what was typed instead, and only does so when asked", async () => {
    const { user, input, live } = setup();
    await user.type(input, "night ferry{Enter}");
    expect(searchSites).not.toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: "Search for it" }));
    await waitFor(() => expect(activeSession(live.state).entries).toHaveLength(1));
    expect(searchSites).toHaveBeenCalledWith("night ferry", expect.any(AbortSignal));
    expect(screen.queryByRole("alert")).toBeNull();
    expect(input.value).toBe(""); // search results have no address
  });

  it("normalizes what was typed and goes there", async () => {
    const { user, input, live } = setup();
    await user.type(input, "  SaltMarsh.ZZ/ {Enter}");

    await waitFor(() => expect(activeSession(live.state).entries).toHaveLength(1));
    expect(getSite).toHaveBeenCalledWith("saltmarsh.zz", expect.any(AbortSignal));
    expect(input.value).toBe("saltmarsh.zz");
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("puts the current address back on Esc", async () => {
    const { user, input, live } = setup();
    await act(() => live.actions.navigate({ kind: "site", address: "ferry.zz" }, "typed"));
    await user.clear(input);
    await user.type(input, "half-typ");
    expect(input.value).toBe("half-typ");

    await user.keyboard("{Escape}");
    expect(input.value).toBe("ferry.zz");
  });
});
