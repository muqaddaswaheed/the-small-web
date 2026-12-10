import type { RecordVisitInput } from "@/services/api-types";

export interface VisitRecorderOptions {
  send(personId: string, input: RecordVisitInput): Promise<unknown>;
  onRecorded?(personId: string): void;
  onFailed?(personId: string, error: unknown): void;
}

export type RecordVisit = (personId: string, input: RecordVisitInput) => Promise<void>;

/**
 * Sends each person's visits one at a time, in the order they happened. The
 * API stamps a visit's time when it arrives, so a quick Back, Back, Forward
 * must not race: each request waits for the one before it. A failed request
 * is reported and does not hold up the ones after it.
 */
export function createVisitRecorder({
  send,
  onRecorded,
  onFailed,
}: VisitRecorderOptions): RecordVisit {
  const queues = new Map<string, Promise<void>>();
  return (personId, input) => {
    const previous = queues.get(personId) ?? Promise.resolve();
    const next = previous.then(async () => {
      try {
        await send(personId, input);
        onRecorded?.(personId);
      } catch (error) {
        onFailed?.(personId, error);
      }
    });
    queues.set(personId, next);
    return next;
  };
}
