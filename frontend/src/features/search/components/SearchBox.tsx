"use client";

import { useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { MAX_QUERY_LENGTH } from "@/services/search.service";

export interface SearchBoxProps {
  /** The search on screen, if the page is search results; else empty. */
  initialQuery: string;
  onSearch(query: string): void;
}

/** Searches every page by what is written in it. Mount it once per page shown, so it shows that page's query. */
export function SearchBox({ initialQuery, onSearch }: SearchBoxProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [draft, setDraft] = useState(initialQuery);

  function submit(event: FormEvent) {
    event.preventDefault();
    const query = draft.trim();
    if (query === "") {
      inputRef.current?.focus();
      return;
    }
    inputRef.current?.blur();
    onSearch(query);
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape") setDraft(initialQuery);
  }

  return (
    <form role="search" aria-label="Search the small web" className="relative w-56 shrink-0" onSubmit={submit}>
      <svg
        viewBox="0 0 20 20"
        className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        aria-hidden="true"
      >
        <circle cx="9" cy="9" r="5.5" />
        <path strokeLinecap="round" d="m13.5 13.5 3 3" />
      </svg>
      <input
        ref={inputRef}
        type="search"
        name="q"
        aria-label="Search the small web"
        placeholder="Search what pages say"
        autoComplete="off"
        maxLength={MAX_QUERY_LENGTH}
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        onKeyDown={onKeyDown}
        className="h-9 w-full rounded-full border border-zinc-300 bg-white pl-9 pr-3 text-sm text-zinc-900 outline-none transition-colors placeholder:text-zinc-400 focus:border-sky-500 focus:ring-2 focus:ring-sky-500/30 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
      />
    </form>
  );
}
