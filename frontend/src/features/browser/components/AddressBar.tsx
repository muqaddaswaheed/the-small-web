"use client";

import { useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { parseAddress } from "@/lib/address";
import { MAX_QUERY_LENGTH } from "@/services/search.service";
import { useBrowserActions, useBrowserState } from "../hooks/useBrowser";
import { currentEntry, pageAddress } from "../model/navigation.selectors";

/**
 * Shows where the person is (or is headed), and takes a typed address.
 * Enter checks it before anything is fetched; Esc puts the bar back and stops
 * a page that is still loading.
 */
export function AddressBar() {
  const state = useBrowserState();
  const { navigate, cancel } = useBrowserActions();
  const inputRef = useRef<HTMLInputElement>(null);
  const errorId = useId();
  const [draft, setDraft] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const entry = currentEntry(state);
  const pendingAddress = state.pending?.target.kind === "site" ? state.pending.target.address : null;
  // Search results have no address: the bar is left empty, ready for one.
  const shown = pendingAddress ?? (entry ? pageAddress(entry.page) : null) ?? "";
  const value = draft ?? shown;
  const typed = value.trim();
  const onStartPage = entry === null;

  // Mounted once per person: on their start page, the bar is where to begin.
  useEffect(() => {
    if (onStartPage) inputRef.current?.focus();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function submit(event: FormEvent) {
    event.preventDefault();
    const address = parseAddress(typed);
    if (address === null) {
      setError(
        typed === ""
          ? "Type an address, such as saltmarsh.zz."
          : `"${typed}" is not an address. Addresses look like saltmarsh.zz.`,
      );
      return;
    }
    setDraft(null);
    setError(null);
    inputRef.current?.blur();
    void navigate({ kind: "site", address }, "typed");
  }

  /** Not an address, but maybe words a page says: offered, never done without asking. */
  function searchInstead() {
    setDraft(null);
    setError(null);
    void navigate({ kind: "search", query: typed.slice(0, MAX_QUERY_LENGTH) }, "search");
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key !== "Escape") return;
    setDraft(null);
    setError(null);
    cancel();
  }

  return (
    <form role="search" aria-label="Address" className="relative min-w-0 flex-1" onSubmit={submit}>
      <input
        ref={inputRef}
        type="text"
        name="address"
        aria-label="Address"
        aria-invalid={error !== null}
        aria-describedby={error ? errorId : undefined}
        autoComplete="off"
        autoCapitalize="none"
        spellCheck={false}
        placeholder="Type an address, like saltmarsh.zz"
        value={value}
        onChange={(event) => {
          setDraft(event.target.value);
          setError(null);
        }}
        onKeyDown={onKeyDown}
        onFocus={(event) => event.currentTarget.select()}
        className="h-9 w-full rounded-full border border-zinc-300 bg-white px-4 font-mono text-sm text-zinc-900 outline-none transition-colors placeholder:font-sans placeholder:text-zinc-400 focus:border-sky-500 focus:ring-2 focus:ring-sky-500/30 aria-invalid:border-red-500 aria-invalid:ring-red-500/30 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
      />
      {error && (
        <div className="absolute left-3 top-full z-20 mt-1 flex items-center gap-3 rounded-md border border-red-200 bg-red-50 px-3 py-1.5 text-sm text-red-800 shadow-sm dark:border-red-900 dark:bg-red-950 dark:text-red-200">
          <p id={errorId} role="alert">
            {error}
          </p>
          {typed !== "" && (
            <button
              type="button"
              onClick={searchInstead}
              className="shrink-0 rounded px-2 py-0.5 font-medium text-sky-800 underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-sky-500 dark:text-sky-300"
            >
              Search for it
            </button>
          )}
        </div>
      )}
    </form>
  );
}
