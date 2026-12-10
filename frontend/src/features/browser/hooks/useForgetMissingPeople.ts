import { useEffect } from "react";
import { useBrowserActions, useBrowserState } from "./useBrowser";
import { usePeople } from "./usePeople";

/**
 * Stacks restored after a reload may belong to someone who is no longer in
 * the list (the database was reset). Their stacks are dropped, and if they
 * were the one browsing, the "Who's browsing?" screen comes back.
 */
export function useForgetMissingPeople(): void {
  const { activePersonId, sessions } = useBrowserState();
  const { forgetPerson } = useBrowserActions();
  const { data: people } = usePeople();

  let missing = "";
  if (people !== undefined) {
    const known = new Set(people.map((person) => person.id));
    const held = new Set(Object.keys(sessions));
    if (activePersonId !== null) held.add(activePersonId);
    missing = [...held].filter((id) => !known.has(id)).join(" ");
  }

  useEffect(() => {
    for (const personId of missing.split(" ")) {
      if (personId !== "") forgetPerson(personId);
    }
  }, [missing, forgetPerson]);
}
