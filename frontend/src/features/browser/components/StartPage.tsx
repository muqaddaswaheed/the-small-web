"use client";

import { useBrowserState } from "../hooks/useBrowser";
import { usePerson } from "../hooks/usePeople";

/** What a person sees before their first page. */
export function StartPage() {
  const { activePersonId } = useBrowserState();
  const person = usePerson(activePersonId);

  return (
    <div className="flex h-full items-center justify-center p-8">
      <div className="max-w-md text-center">
        <h1 className="text-2xl font-semibold">
          Where to{person ? `, ${person.name}` : ""}?
        </h1>
        <p className="mt-3 text-zinc-600 dark:text-zinc-400">
          Type an address in the bar above, such as{" "}
          <span className="font-mono text-zinc-900 dark:text-zinc-100">saltmarsh.zz</span>, and
          press Enter.
        </p>
      </div>
    </div>
  );
}
