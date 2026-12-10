"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { IconButton } from "@/components/ui/IconButton";
import { useIntersectionObserver } from "@/hooks/useIntersectionObserver";
import { useHistory } from "../hooks/useHistory";
import { HistoryList } from "./HistoryList";

export interface HistoryPanelProps {
  personId: string;
  personName?: string;
  /** Goes to a visited address (a new navigation, recorded `via: history`). */
  onOpen(address: string): void;
  onClose(): void;
}

/** Everywhere this person has been, newest first; scrolling down loads older visits. */
export function HistoryPanel({ personId, personName, onOpen, onClose }: HistoryPanelProps) {
  const history = useHistory(personId);
  // "Today" is fixed when the panel opens; that is precise enough for day headings.
  const [now] = useState(() => new Date());
  const canLoadMore = history.hasNextPage && !history.isFetchingNextPage;
  const sentinelRef = useIntersectionObserver<HTMLDivElement>(
    () => void history.fetchNextPage(),
    canLoadMore,
  );

  return (
    <aside
      id="history-panel"
      aria-label="History"
      className="flex w-80 shrink-0 flex-col border-l border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900"
      onKeyDown={(event) => {
        if (event.key === "Escape") onClose();
      }}
    >
      <header className="flex items-center justify-between gap-2 border-b border-zinc-200 px-4 py-2 dark:border-zinc-800">
        <div className="min-w-0">
          <h2 className="text-sm font-semibold">History</h2>
          {personName && <p className="truncate text-xs text-zinc-500">{personName}&apos;s visits</p>}
        </div>
        <IconButton label="Close history" onClick={onClose}>
          <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <path strokeLinecap="round" d="M5 5l10 10M15 5 5 15" />
          </svg>
        </IconButton>
      </header>

      <div className="flex-1 overflow-y-auto">
        {history.isPending ? (
          <p className="px-4 py-6 text-sm text-zinc-500">Loading history…</p>
        ) : history.isError ? (
          <div role="alert" className="space-y-3 px-4 py-6 text-sm">
            <p>Couldn&apos;t load history.</p>
            <Button onClick={() => void history.refetch()}>Try again</Button>
          </div>
        ) : history.data.length === 0 ? (
          <p className="px-4 py-6 text-sm text-zinc-500">No visits yet. Pages appear here as they are visited.</p>
        ) : (
          <>
            <HistoryList visits={history.data} now={now} onOpen={onOpen} />
            <div ref={sentinelRef} className="px-4 py-4 text-center text-xs text-zinc-500">
              {history.hasNextPage ? (
                <Button
                  variant="ghost"
                  disabled={history.isFetchingNextPage}
                  onClick={() => void history.fetchNextPage()}
                >
                  {history.isFetchingNextPage ? "Loading older visits…" : "Load older visits"}
                </Button>
              ) : (
                "That's everything."
              )}
            </div>
          </>
        )}
      </div>
    </aside>
  );
}
