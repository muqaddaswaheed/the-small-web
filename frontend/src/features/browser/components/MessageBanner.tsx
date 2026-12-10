"use client";

import { Button } from "@/components/ui/Button";
import { useBrowserActions, useBrowserState } from "../hooks/useBrowser";

/**
 * A failed load (the API could not be reached) is not a Nowhere page: the
 * current page stays, and this says what went wrong.
 */
export function MessageBanner() {
  const { error, notice } = useBrowserState();
  const { dismissMessages } = useBrowserActions();
  const message = error ?? notice;
  if (message === null) return null;

  return (
    <div
      role={error ? "alert" : "status"}
      className={`flex items-center justify-between gap-4 border-b px-4 py-2 text-sm ${
        error
          ? "border-red-200 bg-red-50 text-red-800 dark:border-red-900 dark:bg-red-950 dark:text-red-200"
          : "border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-200"
      }`}
    >
      <p>{message}</p>
      <Button variant="ghost" onClick={dismissMessages}>
        Dismiss
      </Button>
    </div>
  );
}
