"use client";

import { Button } from "@/components/ui/Button";
import { useBrowserActions, useBrowserState } from "../hooks/useBrowser";
import { canGoBack } from "../model/navigation.selectors";

/** An address where nothing lives (yet). A page in its own right: it is in history and Back returns to it. */
export function NowherePage({
  address,
  onPublishHere,
}: {
  address: string;
  /** Opens publishing with this address filled in. */
  onPublishHere?(address: string): void;
}) {
  const state = useBrowserState();
  const { back } = useBrowserActions();

  return (
    <div className="flex h-full items-center justify-center p-8">
      <div className="max-w-md text-center">
        <p className="text-xs font-semibold uppercase tracking-widest text-zinc-500">Nowhere</p>
        <h1 className="mt-2 text-2xl font-semibold">
          Nothing lives at <span className="break-all font-mono">{address}</span>
        </h1>
        <p className="mt-3 text-zinc-600 dark:text-zinc-400">
          No one has published a site at this address. The link that led here may be broken, or
          the address mistyped. Publish a page here, and every link to it starts working.
        </p>
        <div className="mt-6 flex justify-center gap-2">
          {canGoBack(state) && <Button onClick={back}>Go back</Button>}
          {onPublishHere && (
            <Button variant="primary" onClick={() => onPublishHere(address)} aria-haspopup="dialog">
              Publish something here
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
