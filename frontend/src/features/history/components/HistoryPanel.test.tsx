import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Visit, VisitPage } from "@/services/api-types";
import { listVisits } from "@/services/visits.service";
import { HistoryPanel } from "./HistoryPanel";

vi.mock("@/services/visits.service", () => ({ listVisits: vi.fn() }));
const listVisitsMock = vi.mocked(listVisits);

let counter = 0;

/** A visit at a local time, so the tests pass in any time zone. */
function visitAt(date: Date, address: string, extra: Partial<Visit> = {}): Visit {
  return {
    id: `visit-${++counter}`,
    address,
    title: `Title of ${address}`,
    found: true,
    via: "link",
    referrer: null,
    at: date.toISOString(),
    ...extra,
  };
}

function page(items: Visit[], nextCursor: string | null = null): VisitPage {
  return { items, nextCursor };
}

function renderPanel() {
  const onOpen = vi.fn();
  const onClose = vi.fn();
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <HistoryPanel personId="muqaddas" personName="Muqaddas" onOpen={onOpen} onClose={onClose} />
    </QueryClientProvider>,
  );
  return { onOpen, onClose };
}

const dayHeadings = () => screen.getAllByRole("heading", { level: 3 }).map((h) => h.textContent);
const rowFor = (address: string) =>
  screen.getByRole("button", { name: new RegExp(address.replace(".", "\\.")) });

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(2026, 11, 10, 18, 30));
  listVisitsMock.mockReset();
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("HistoryPanel", () => {
  it("lists visits under their day, newest first, and goes to one when it is clicked", async () => {
    listVisitsMock.mockResolvedValueOnce(
      page([
        visitAt(new Date(2026, 11, 10, 9, 15), "ferry.zz", { via: "typed" }),
        visitAt(new Date(2026, 11, 10, 9, 0), "ghost.zz", { found: false, title: null }),
        visitAt(new Date(2026, 11, 1, 9, 50), "moths.zz", { via: "back" }),
      ]),
    );
    const { onOpen } = renderPanel();

    await screen.findByText("That's everything.");
    expect(dayHeadings()).toEqual(["Today", "Tue 1 Dec"]);
    expect(rowFor("ferry.zz").textContent).toBe("09:15Title of ferry.zzferry.zzTyped");
    expect(rowFor("ghost.zz").textContent).toBe("09:00Nowhereghost.zzLink");
    expect(rowFor("moths.zz").textContent).toBe("09:50Title of moths.zzmoths.zzBack");
    expect(listVisitsMock).toHaveBeenCalledWith("muqaddas", { cursor: null, limit: 30 }, expect.any(AbortSignal));

    fireEvent.click(rowFor("moths.zz"));
    expect(onOpen).toHaveBeenCalledWith("moths.zz");
  });

  it("loads older visits with the cursor it was given", async () => {
    listVisitsMock
      .mockResolvedValueOnce(page([visitAt(new Date(2026, 11, 10, 9, 0), "ferry.zz")], "cursor-1"))
      .mockResolvedValueOnce(page([visitAt(new Date(2026, 11, 9, 20, 0), "moths.zz")]));
    renderPanel();

    fireEvent.click(await screen.findByRole("button", { name: "Load older visits" }));

    await screen.findByText("That's everything.");
    expect(listVisitsMock).toHaveBeenLastCalledWith(
      "muqaddas",
      { cursor: "cursor-1", limit: 30 },
      expect.any(AbortSignal),
    );
    expect(dayHeadings()).toEqual(["Today", "Yesterday"]);
    expect(rowFor("moths.zz")).toBeTruthy();
  });

  it("loads older visits when the end of the list scrolls into view", async () => {
    const observers: Array<(entries: Array<{ isIntersecting: boolean }>) => void> = [];
    vi.stubGlobal(
      "IntersectionObserver",
      class {
        constructor(callback: (entries: Array<{ isIntersecting: boolean }>) => void) {
          observers.push(callback);
        }
        observe() {}
        disconnect() {}
      },
    );
    listVisitsMock
      .mockResolvedValueOnce(page([visitAt(new Date(2026, 11, 10, 9, 0), "ferry.zz")], "cursor-1"))
      .mockResolvedValueOnce(page([visitAt(new Date(2026, 11, 10, 8, 0), "moths.zz")]));
    renderPanel();

    await screen.findByRole("button", { name: "Load older visits" });
    act(() => observers.at(-1)?.([{ isIntersecting: true }]));

    await screen.findByText("That's everything.");
    expect(listVisitsMock).toHaveBeenCalledTimes(2);
    expect(rowFor("moths.zz")).toBeTruthy();
  });

  it("says so when nothing has been visited yet", async () => {
    listVisitsMock.mockResolvedValueOnce(page([]));
    renderPanel();
    expect((await screen.findByText(/No visits yet/)).textContent).toMatch(/appear here/);
  });

  it("offers to try again when history cannot be loaded", async () => {
    listVisitsMock
      .mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValueOnce(page([visitAt(new Date(2026, 11, 10, 9, 0), "ferry.zz")]));
    renderPanel();

    fireEvent.click(await screen.findByRole("button", { name: "Try again" }));
    await waitFor(() => expect(rowFor("ferry.zz")).toBeTruthy());
  });

  it("closes with its button or Escape", async () => {
    listVisitsMock.mockResolvedValueOnce(page([]));
    const { onClose } = renderPanel();

    fireEvent.click(screen.getByRole("button", { name: "Close history" }));
    fireEvent.keyDown(screen.getByRole("complementary", { name: "History" }), { key: "Escape" });
    expect(onClose).toHaveBeenCalledTimes(2);
  });
});
