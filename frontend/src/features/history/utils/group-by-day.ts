import { formatDay, localDayKey } from "@/lib/format";
import type { Visit } from "@/services/api-types";

export interface DayGroup {
  key: string;
  label: string;
  visits: Visit[];
}

/** Splits visits (newest first) into one group per local day, keeping their order. */
export function groupByDay(visits: readonly Visit[], now: Date): DayGroup[] {
  const groups: DayGroup[] = [];
  for (const visit of visits) {
    const at = new Date(visit.at);
    const key = localDayKey(at);
    const last = groups.at(-1);
    if (last?.key === key) {
      last.visits.push(visit);
    } else {
      groups.push({ key, label: formatDay(at, now), visits: [visit] });
    }
  }
  return groups;
}
