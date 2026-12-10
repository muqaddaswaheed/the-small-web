import { useMemo } from "react";
import type { Visit } from "@/services/api-types";
import { groupByDay } from "../utils/group-by-day";
import { HistoryItem } from "./HistoryItem";

export function HistoryList({
  visits,
  now,
  onOpen,
}: {
  visits: readonly Visit[];
  now: Date;
  onOpen(address: string): void;
}) {
  const groups = useMemo(() => groupByDay(visits, now), [visits, now]);
  return (
    <>
      {groups.map((group) => (
        <section key={group.key} aria-label={group.label}>
          <h3 className="sticky top-0 z-10 border-b border-zinc-200 bg-zinc-50/95 px-4 py-1.5 text-xs font-semibold text-zinc-600 backdrop-blur dark:border-zinc-800 dark:bg-zinc-900/95 dark:text-zinc-400">
            {group.label}
          </h3>
          <ul>
            {group.visits.map((visit) => (
              <li key={visit.id}>
                <HistoryItem visit={visit} onOpen={onOpen} />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </>
  );
}
