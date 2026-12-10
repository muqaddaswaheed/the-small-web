import { formatTime } from "@/lib/format";
import type { Visit, VisitVia } from "@/services/api-types";

const VIA_LABELS: Record<VisitVia, string> = {
  typed: "Typed",
  link: "Link",
  back: "Back",
  forward: "Forward",
  history: "History",
  search: "Search",
  publish: "Published",
};

/** Back and Forward are returns to pages already listed, so they are shown quieter. */
const QUIET_VIAS = new Set<VisitVia>(["back", "forward"]);

export function HistoryItem({ visit, onOpen }: { visit: Visit; onOpen(address: string): void }) {
  const quiet = QUIET_VIAS.has(visit.via);
  return (
    <button
      type="button"
      onClick={() => onOpen(visit.address)}
      title={`Go to ${visit.address}`}
      className={`grid w-full grid-cols-[3rem_1fr_auto] items-baseline gap-x-2 px-4 py-2 text-left transition-colors hover:bg-zinc-100 focus-visible:bg-zinc-100 focus-visible:outline-none dark:hover:bg-zinc-800 dark:focus-visible:bg-zinc-800 ${
        quiet ? "opacity-60" : ""
      }`}
    >
      <time dateTime={visit.at} className="font-mono text-xs text-zinc-500">
        {formatTime(new Date(visit.at))}
      </time>
      <span className="min-w-0">
        <span
          className={`block truncate text-sm ${
            visit.found ? "font-medium text-zinc-900 dark:text-zinc-100" : "italic text-zinc-500"
          }`}
        >
          {visit.found ? (visit.title ?? visit.address) : "Nowhere"}
        </span>
        <span className="block truncate font-mono text-xs text-zinc-500">{visit.address}</span>
      </span>
      <span className="rounded-full bg-zinc-200 px-2 py-0.5 text-[11px] font-medium text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
        {VIA_LABELS[visit.via]}
      </span>
    </button>
  );
}
