"use client";

import { Button } from "@/components/ui/Button";
import { SearchBox } from "@/features/search/components/SearchBox";
import { useBrowserActions, useBrowserState } from "../hooks/useBrowser";
import { currentEntry } from "../model/navigation.selectors";
import { AddressBar } from "./AddressBar";
import { LoadingBar } from "./LoadingBar";
import { NavigationControls } from "./NavigationControls";
import { PersonSwitcher } from "./PersonPicker";

export interface BrowserChromeProps {
  historyOpen: boolean;
  onToggleHistory(): void;
  onPublish(): void;
}

/** The toolbar. Everything here is ours: no site can draw over it. */
export function BrowserChrome({ historyOpen, onToggleHistory, onPublish }: BrowserChromeProps) {
  const state = useBrowserState();
  const { navigate } = useBrowserActions();
  const entry = currentEntry(state);

  return (
    <header className="relative z-10 border-b border-zinc-200 bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900">
      <div className="flex items-center gap-2 px-3 py-2">
        <NavigationControls />
        {/* Remounted per person, so a half-typed address never follows someone else. */}
        <AddressBar key={state.activePersonId} />
        {/* Remounted per page shown, so it always shows that page's search, if any. */}
        <SearchBox
          key={`${state.activePersonId}:${entry?.id ?? "start"}`}
          initialQuery={entry?.page.kind === "search" ? entry.page.query : ""}
          onSearch={(query) => void navigate({ kind: "search", query }, "search")}
        />
        <button
          type="button"
          aria-expanded={historyOpen}
          aria-controls={historyOpen ? "history-panel" : undefined}
          onClick={onToggleHistory}
          className={`inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500 ${
            historyOpen
              ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900"
              : "text-zinc-700 hover:bg-zinc-200 dark:text-zinc-300 dark:hover:bg-zinc-800"
          }`}
        >
          <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <circle cx="10" cy="10" r="7" />
            <path strokeLinecap="round" d="M10 6v4l2.5 2.5" />
          </svg>
          History
        </button>
        <Button variant="secondary" className="h-9 rounded-full" onClick={onPublish} aria-haspopup="dialog">
          Publish
        </Button>
        <PersonSwitcher />
      </div>
      {entry?.page.kind === "site" && (
        <p className="truncate px-4 pb-1.5 text-xs text-zinc-600 dark:text-zinc-400">
          <span className="font-medium text-zinc-800 dark:text-zinc-200">{entry.page.site.title}</span>
          {" · by "}
          {entry.page.site.author.name}
        </p>
      )}
      <LoadingBar active={state.pending !== null} />
    </header>
  );
}
