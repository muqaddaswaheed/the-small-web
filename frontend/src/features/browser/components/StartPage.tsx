"use client";

import { useHistory } from "@/features/history/hooks/useHistory";
import { recentPlaces } from "@/features/history/utils/recent-places";
import { useBrowserActions, useBrowserState } from "../hooks/useBrowser";
import { usePerson } from "../hooks/usePeople";

const RECENT_LIMIT = 6;

/** What a person sees before their first page. */
export function StartPage() {
  const { activePersonId } = useBrowserState();
  const person = usePerson(activePersonId);

  return (
    <div className="flex h-full items-center justify-center p-8">
      <div className="w-full max-w-md text-center">
        <h1 className="text-2xl font-semibold">
          Where to{person ? `, ${person.name}` : ""}?
        </h1>
        <p className="mt-3 text-zinc-600 dark:text-zinc-400">
          Type an address in the bar above, such as{" "}
          <span className="font-mono text-zinc-900 dark:text-zinc-100">saltmarsh.zz</span>, or
          search for something a page says.
        </p>
        {activePersonId !== null && <RecentlyVisited personId={activePersonId} />}
      </div>
    </div>
  );
}

function RecentlyVisited({ personId }: { personId: string }) {
  const { navigate } = useBrowserActions();
  const history = useHistory(personId);
  const places = recentPlaces(history.data ?? [], RECENT_LIMIT);
  if (places.length === 0) return null;

  return (
    <section aria-labelledby="recent-title" className="mt-8 text-left">
      <h2 id="recent-title" className="text-sm font-semibold text-zinc-500">
        Recently visited
      </h2>
      <ul className="mt-2 grid gap-2 sm:grid-cols-2">
        {places.map((place) => (
          <li key={place.address}>
            <button
              type="button"
              onClick={() => void navigate({ kind: "site", address: place.address }, "history")}
              className="w-full rounded-lg border border-zinc-200 px-3 py-2 text-left transition-colors hover:border-sky-400 hover:bg-sky-50 focus-visible:outline-2 focus-visible:outline-sky-500 dark:border-zinc-700 dark:hover:bg-zinc-800"
            >
              <span className="block truncate text-sm font-medium">{place.title}</span>
              <span className="block truncate font-mono text-xs text-zinc-500">{place.address}</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
