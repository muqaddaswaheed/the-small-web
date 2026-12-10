"use client";

import { useLayoutEffect, useRef } from "react";
import type { SearchResult } from "@/services/api-types";
import { SearchResultItem } from "./SearchResultItem";

export interface SearchResultsPageProps {
  query: string;
  /** Best match first, exactly as they were found. */
  results: readonly SearchResult[];
  /** Where the list was scrolled to when it was left; restored before it is painted. */
  initialScrollY: number;
  onScroll(scrollY: number): void;
  /** Opens a result (a new navigation, recorded `via: search`). */
  onOpen(address: string): void;
}

/** A page of search results. It is its own scroll container, so its position can be kept and restored. */
export function SearchResultsPage({
  query,
  results,
  initialScrollY,
  onScroll,
  onOpen,
}: SearchResultsPageProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  // Mounted once per page shown: put the list back where it was, before the first paint.
  useLayoutEffect(() => {
    if (containerRef.current) containerRef.current.scrollTop = initialScrollY;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div
      ref={containerRef}
      data-testid="search-results"
      onScroll={(event) => onScroll(event.currentTarget.scrollTop)}
      className="absolute inset-0 overflow-y-auto"
    >
      <div className="mx-auto max-w-2xl px-4 py-8">
        <h1 className="px-4 text-sm font-medium text-zinc-500">
          Search results for <span className="text-zinc-900 dark:text-zinc-100">&ldquo;{query}&rdquo;</span>
        </h1>
        {results.length === 0 ? (
          <div className="mt-6 px-4">
            <p className="text-xl font-semibold">No pages mention &ldquo;{query}&rdquo;.</p>
            <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
              Search finds whole words in what pages say, their titles and their addresses.
              Try another word, or check the spelling.
            </p>
          </div>
        ) : (
          <>
            <p className="mt-1 px-4 text-xs text-zinc-500">
              {results.length === 1 ? "1 page" : `${results.length} pages`}, best match first
            </p>
            <ol className="mt-4 space-y-1">
              {results.map((result) => (
                <li key={result.address}>
                  <SearchResultItem result={result} onOpen={onOpen} />
                </li>
              ))}
            </ol>
          </>
        )}
      </div>
    </div>
  );
}
