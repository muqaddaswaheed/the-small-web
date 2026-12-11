"use client";

import { useEffect, useId, useRef } from "react";
import { IconButton } from "@/components/ui/IconButton";
import { PublishForm, type PublishFormProps } from "./PublishForm";

export type PublishDialogProps = Omit<PublishFormProps, "onCancel"> & {
  /** The dialog was closed without publishing (Cancel, Esc or the close button). */
  onClose(): void;
};

/**
 * Publishing, in a modal dialog over the browser. Mount it to open it and
 * unmount it to close it; each opening starts a fresh form.
 */
export function PublishDialog({ onClose, ...form }: PublishDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  // No cleanup that closes it: close() fires `close`, which means "closed by the user"
  // (onClose), and React runs cleanups that are not unmounts (Strict Mode, in development).
  // Unmounting removes the element, and that takes it out of the modal layer by itself.
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (!dialog.open) dialog.showModal();
    dialog.querySelector<HTMLElement>("[data-autofocus]")?.focus();
  }, []);

  const close = () => dialogRef.current?.close();

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onClose={onClose}
      className="m-auto max-h-[calc(100dvh-2rem)] w-[min(42rem,calc(100vw-2rem))] overflow-y-auto rounded-xl border border-zinc-200 bg-white p-0 text-zinc-900 shadow-2xl backdrop:bg-zinc-950/40 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100"
    >
      <div className="flex items-start justify-between gap-4 border-b border-zinc-200 px-6 py-4 dark:border-zinc-800">
        <div>
          <h2 id={titleId} className="text-lg font-semibold">
            Publish a site
          </h2>
          <p className="text-sm text-zinc-500">An address, and a page of HTML. It is live as soon as it is published.</p>
        </div>
        <IconButton label="Close" onClick={close}>
          <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <path strokeLinecap="round" d="M5 5l10 10M15 5 5 15" />
          </svg>
        </IconButton>
      </div>
      <div className="px-6 py-5">
        <PublishForm {...form} onCancel={close} />
      </div>
    </dialog>
  );
}
