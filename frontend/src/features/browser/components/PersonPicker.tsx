"use client";

import { Button } from "@/components/ui/Button";
import { useBrowserActions, useBrowserState } from "../hooks/useBrowser";
import { usePeople } from "../hooks/usePeople";

function Initial({ name }: { name: string }) {
  return (
    <span
      aria-hidden="true"
      className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-sky-100 text-sm font-semibold text-sky-800 dark:bg-sky-900 dark:text-sky-100"
    >
      {name.charAt(0).toUpperCase()}
    </span>
  );
}

/** "Who's browsing?": shown until someone is chosen. Nothing can be browsed before that. */
export function PersonChooser() {
  const people = usePeople();
  const { selectPerson } = useBrowserActions();

  return (
    <main className="flex min-h-dvh items-center justify-center bg-zinc-100 p-6 dark:bg-zinc-950">
      <section
        aria-labelledby="chooser-title"
        className="w-full max-w-sm rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900"
      >
        <p className="text-sm font-medium text-zinc-500">The Small Web</p>
        <h1 id="chooser-title" className="mt-1 text-xl font-semibold">
          Who&apos;s browsing?
        </h1>
        <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
          Everyone has their own Back, Forward and history.
        </p>

        <div className="mt-5">
          {people.isPending ? (
            <p className="text-sm text-zinc-500">Finding people…</p>
          ) : people.isError ? (
            <div role="alert" className="space-y-3 text-sm">
              <p>Couldn&apos;t reach the small web. Check that the API is running.</p>
              <Button onClick={() => void people.refetch()}>Try again</Button>
            </div>
          ) : people.data.length === 0 ? (
            <p className="text-sm text-zinc-600">No one lives here yet. Seed the database first.</p>
          ) : (
            <ul className="space-y-2">
              {people.data.map((person) => (
                <li key={person.id}>
                  <button
                    type="button"
                    onClick={() => selectPerson(person.id)}
                    className="flex w-full items-center gap-3 rounded-lg border border-zinc-200 px-3 py-2 text-left font-medium transition-colors hover:border-sky-400 hover:bg-sky-50 focus-visible:outline-2 focus-visible:outline-sky-500 dark:border-zinc-700 dark:hover:bg-zinc-800"
                  >
                    <Initial name={person.name} />
                    {person.name}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </main>
  );
}

/** Switches who is browsing, from the toolbar. Each person's pages stay where they were. */
export function PersonSwitcher() {
  const { activePersonId } = useBrowserState();
  const { selectPerson } = useBrowserActions();
  const { data: people = [] } = usePeople();

  return (
    <label className="flex items-center gap-2 text-sm text-zinc-600 dark:text-zinc-400">
      <span className="hidden sm:inline">Browsing as</span>
      <select
        aria-label="Who's browsing"
        value={activePersonId ?? ""}
        onChange={(event) => selectPerson(event.target.value)}
        className="h-9 rounded-full border border-zinc-300 bg-white px-3 font-medium text-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
      >
        {people.map((person) => (
          <option key={person.id} value={person.id}>
            {person.name}
          </option>
        ))}
      </select>
    </label>
  );
}
