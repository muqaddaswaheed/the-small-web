import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { SearchResult } from "@/services/api-types";
import { SearchResultsPage } from "./SearchResultsPage";

const results: SearchResult[] = [
  {
    address: "saltmarsh.zz",
    title: "Saltmarsh at Low Tide",
    titleHighlights: [[17, 21]],
    author: { id: "w", name: "Waniya" },
    snippet: "…when the tide turns, the barnacles close…",
    highlights: [[10, 14]],
    score: 2.4,
  },
  {
    address: "ferry.zz",
    title: "The Night Ferry",
    titleHighlights: [],
    author: { id: "a", name: "Abdullah" },
    snippet: "We left on the tide.",
    highlights: [[15, 19]],
    score: 1.2,
  },
];

function renderPage(props: Partial<Parameters<typeof SearchResultsPage>[0]> = {}) {
  const onOpen = vi.fn();
  const onScroll = vi.fn();
  render(
    <SearchResultsPage
      query="tide"
      results={results}
      initialScrollY={0}
      onOpen={onOpen}
      onScroll={onScroll}
      {...props}
    />,
  );
  return { onOpen, onScroll };
}

describe("SearchResultsPage", () => {
  it("lists the results best first, with the matching words marked", () => {
    renderPage();
    const items = screen.getAllByRole("listitem");
    expect(items.map((item) => item.textContent)).toEqual([
      "Saltmarsh at Low Tidesaltmarsh.zz · by Waniya…when the tide turns, the barnacles close…",
      "The Night Ferryferry.zz · by AbdullahWe left on the tide.",
    ]);
    expect([...items[0].querySelectorAll("mark")].map((mark) => mark.textContent)).toEqual([
      "Tide",
      "tide",
    ]);
    expect(screen.getByText("2 pages, best match first")).toBeTruthy();
  });

  it("opens a result", () => {
    const { onOpen } = renderPage();
    fireEvent.click(screen.getByRole("button", { name: /The Night Ferry/ }));
    expect(onOpen).toHaveBeenCalledWith("ferry.zz");
  });

  it("says plainly when nothing matched", () => {
    renderPage({ query: "xylophone", results: [] });
    expect(screen.getByText("No pages mention “xylophone”.")).toBeTruthy();
    expect(screen.queryAllByRole("listitem")).toEqual([]);
  });

  it("puts the list back where it was left, and reports where it is scrolled to", () => {
    const { onScroll } = renderPage({ initialScrollY: 340 });
    const list = screen.getByTestId("search-results");
    expect(list.scrollTop).toBe(340);

    list.scrollTop = 120;
    fireEvent.scroll(list);
    expect(onScroll).toHaveBeenLastCalledWith(120);
  });
});
