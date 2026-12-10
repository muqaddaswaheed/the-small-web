"use client";

import { useCallback, useEffect, useRef } from "react";
import { Button } from "@/components/ui/Button";
import { SearchResultsPage } from "@/features/search/components/SearchResultsPage";
import { SiteFrame } from "../frame/SiteFrame";
import { useBrowserActions, useBrowserState } from "../hooks/useBrowser";
import { useScrollCapture } from "../hooks/useScrollCapture";
import { currentEntry } from "../model/navigation.selectors";
import type { Page } from "../model/navigation.types";
import { NowherePage } from "./NowherePage";
import { StartPage } from "./StartPage";

function pageTitle(page: Page): string {
  switch (page.kind) {
    case "site":
      return page.site.title;
    case "nowhere":
      return "Nowhere";
    case "unloaded":
      return page.address;
    case "search":
      return `Search: ${page.query}`;
  }
}

/** Shows the current entry's snapshot: a site, Nowhere, search results, or the start page. */
export function Viewport({ onPublishAt }: { onPublishAt?(address: string): void }) {
  const state = useBrowserState();
  const entry = currentEntry(state);
  const title = entry === null ? null : pageTitle(entry.page);

  useEffect(() => {
    document.title = title ? `${title} · The Small Web` : "The Small Web";
  }, [title]);

  return (
    <main className="relative flex-1 overflow-auto bg-white dark:bg-zinc-950">
      {entry === null ? (
        <StartPage />
      ) : entry.page.kind === "site" ? (
        // A fresh frame per entry: a page gone back to is rebuilt from its snapshot.
        <SitePage key={entry.id} page={entry.page} scrollY={entry.scrollY} />
      ) : entry.page.kind === "unloaded" ? (
        <RestoringPage key={entry.id} address={entry.page.address} scrollY={entry.scrollY} />
      ) : entry.page.kind === "search" ? (
        <SearchPage key={entry.id} page={entry.page} scrollY={entry.scrollY} />
      ) : (
        <NowherePage key={entry.id} address={entry.page.address} onPublishHere={onPublishAt} />
      )}
    </main>
  );
}

function SitePage({
  page,
  scrollY,
}: {
  page: Extract<Page, { kind: "site" }>;
  scrollY: number;
}) {
  const { followLink } = useBrowserActions();
  // Latest position reported by the frame; read when the person leaves the page.
  const latestScrollY = useRef(scrollY);
  const readScrollY = useCallback(() => latestScrollY.current, []);
  useScrollCapture(readScrollY);

  return (
    <SiteFrame
      html={page.site.html}
      title={page.site.title}
      restoreY={scrollY}
      onScroll={(y) => {
        latestScrollY.current = y;
      }}
      onNavigate={(href) => void followLink(href)}
    />
  );
}

/** Search results from the entry's snapshot; opening one is a new navigation, recorded `via: search`. */
function SearchPage({
  page,
  scrollY,
}: {
  page: Extract<Page, { kind: "search" }>;
  scrollY: number;
}) {
  const { navigate } = useBrowserActions();
  const latestScrollY = useRef(scrollY);
  const readScrollY = useCallback(() => latestScrollY.current, []);
  useScrollCapture(readScrollY);

  return (
    <SearchResultsPage
      query={page.query}
      results={page.results}
      initialScrollY={scrollY}
      onScroll={(y) => {
        latestScrollY.current = y;
      }}
      onOpen={(address) => void navigate({ kind: "site", address }, "search")}
    />
  );
}

/**
 * A page from before a reload whose copy could not be kept. It is being
 * fetched again; until then it holds on to the place the page was left at.
 */
function RestoringPage({ address, scrollY }: { address: string; scrollY: number }) {
  const { error } = useBrowserState();
  const { retrySnapshot } = useBrowserActions();
  const readScrollY = useCallback(() => scrollY, [scrollY]);
  useScrollCapture(readScrollY);

  return (
    <div className="flex h-full items-center justify-center p-8">
      <div className="space-y-3 text-center text-sm text-zinc-600 dark:text-zinc-400">
        {error === null ? (
          <p role="status">
            Opening <span className="font-mono text-zinc-900 dark:text-zinc-100">{address}</span>{" "}
            again…
          </p>
        ) : (
          <>
            <p>
              <span className="font-mono text-zinc-900 dark:text-zinc-100">{address}</span>{" "}
              couldn&apos;t be opened again.
            </p>
            <Button onClick={retrySnapshot}>Try again</Button>
          </>
        )}
      </div>
    </div>
  );
}
