"use client";

import { useBrowserState } from "../hooks/useBrowser";
import { currentEntry } from "../model/navigation.selectors";
import { AddressBar } from "./AddressBar";
import { LoadingBar } from "./LoadingBar";
import { NavigationControls } from "./NavigationControls";
import { PersonSwitcher } from "./PersonPicker";

/** The toolbar. Everything here is ours: no site can draw over it. */
export function BrowserChrome() {
  const state = useBrowserState();
  const entry = currentEntry(state);

  return (
    <header className="relative z-10 border-b border-zinc-200 bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900">
      <div className="flex items-center gap-2 px-3 py-2">
        <NavigationControls />
        {/* Remounted per person, so a half-typed address never follows someone else. */}
        <AddressBar key={state.activePersonId} />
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
