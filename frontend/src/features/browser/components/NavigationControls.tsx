"use client";

import { IconButton } from "@/components/ui/IconButton";
import { useBrowserActions, useBrowserState } from "../hooks/useBrowser";
import { backEntry, forwardEntry, pageLabel } from "../model/navigation.selectors";

function Arrow({ direction }: { direction: "left" | "right" }) {
  return (
    <svg viewBox="0 0 20 20" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d={direction === "left" ? "M12.5 4.5 7 10l5.5 5.5" : "M7.5 4.5 13 10l-5.5 5.5"}
      />
    </svg>
  );
}

/** Back and Forward through the current person's own stack. */
export function NavigationControls() {
  const state = useBrowserState();
  const { back, forward } = useBrowserActions();
  const backTo = backEntry(state);
  const forwardTo = forwardEntry(state);

  return (
    <div className="flex items-center gap-0.5">
      <IconButton
        label="Back"
        title={backTo ? `Back to ${pageLabel(backTo.page)}` : "Nothing to go back to"}
        disabled={!backTo}
        onClick={back}
      >
        <Arrow direction="left" />
      </IconButton>
      <IconButton
        label="Forward"
        title={forwardTo ? `Forward to ${pageLabel(forwardTo.page)}` : "Nothing to go forward to"}
        disabled={!forwardTo}
        onClick={forward}
      >
        <Arrow direction="right" />
      </IconButton>
    </div>
  );
}
