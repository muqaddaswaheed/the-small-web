"use client";

import { useCallback, useEffect, useRef } from "react";
import { SiteFrame } from "../frame/SiteFrame";
import { useBrowserActions, useBrowserState } from "../hooks/useBrowser";
import { useScrollCapture } from "../hooks/useScrollCapture";
import { currentEntry } from "../model/navigation.selectors";
import type { Page } from "../model/navigation.types";
import { NowherePage } from "./NowherePage";
import { StartPage } from "./StartPage";

/** Shows the current entry's snapshot: a site, Nowhere, or the start page. */
export function Viewport() {
  const state = useBrowserState();
  const entry = currentEntry(state);
  const title =
    entry === null ? null : entry.page.kind === "site" ? entry.page.site.title : "Nowhere";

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
      ) : (
        <NowherePage key={entry.id} address={entry.page.address} />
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
