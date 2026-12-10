import { useInfiniteQuery } from "@tanstack/react-query";
import { listVisits } from "@/services/visits.service";
import { historyQueryKey } from "../history-keys";

export const HISTORY_PAGE_SIZE = 30;

/**
 * A person's history, newest first, one page at a time. Refetched after each
 * recorded visit; TanStack Query refetches the pages in order with fresh
 * cursors, so nothing is skipped or shown twice.
 */
export function useHistory(personId: string) {
  return useInfiniteQuery({
    queryKey: historyQueryKey(personId),
    queryFn: ({ pageParam, signal }) =>
      listVisits(personId, { cursor: pageParam, limit: HISTORY_PAGE_SIZE }, signal),
    initialPageParam: null as string | null,
    getNextPageParam: (lastPage) => lastPage.nextCursor,
    select: (data) => data.pages.flatMap((page) => page.items),
  });
}
