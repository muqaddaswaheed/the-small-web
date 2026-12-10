/** TanStack Query key of a person's history; invalidated after each recorded visit. */
export function historyQueryKey(personId: string) {
  return ["history", personId] as const;
}
