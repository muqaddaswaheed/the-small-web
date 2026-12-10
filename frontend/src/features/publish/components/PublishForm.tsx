"use client";

import { useDeferredValue, useId, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { parseAddress } from "@/lib/address";
import type { Person, PublishedSite } from "@/services/api-types";
import { MAX_HTML_LENGTH } from "@/services/publish.service";
import { usePublish } from "../hooks/usePublish";
import { deriveTitle } from "../utils/derive-title";
import { publishErrors } from "../utils/publish-errors";

export const STARTER_HTML = `<title>A new page</title>
<h1>A new page</h1>
<p>Write whatever you like here. Link to other places on the small web
by their address, like <a href="saltmarsh.zz">saltmarsh.zz</a>.</p>
`;

export interface PublishFormProps {
  initialAddress: string;
  people: readonly Person[];
  defaultAuthorId: string | null;
  onCancel(): void;
  onPublished(site: PublishedSite): void;
}

const FIELD =
  "w-full rounded-md border border-zinc-300 bg-white px-3 text-sm text-zinc-900 outline-none transition-colors focus:border-sky-500 focus:ring-2 focus:ring-sky-500/30 aria-invalid:border-red-500 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100";
const ERROR = "mt-1 text-sm text-red-700 dark:text-red-400";
const HINT = "mt-1 text-xs text-zinc-500";

const TITLE_SOURCES = { title: "from <title>", h1: "from the first <h1>", address: "no <title> or <h1>, so the address" };

/** An address, a page of HTML, and who is publishing it. The title is worked out from the HTML. */
export function PublishForm({ initialAddress, people, defaultAuthorId, onCancel, onPublished }: PublishFormProps) {
  const ids = { address: useId(), author: useId(), html: useId(), title: useId(), counter: useId() };
  const [address, setAddress] = useState(initialAddress);
  const [authorId, setAuthorId] = useState(defaultAuthorId ?? people[0]?.id ?? "");
  const [html, setHtml] = useState(STARTER_HTML);
  const [addressTouched, setAddressTouched] = useState(initialAddress !== "");
  const publish = usePublish();

  const normalized = parseAddress(address);
  const tooLong = html.length > MAX_HTML_LENGTH;
  const empty = html.trim() === "";
  const deferredHtml = useDeferredValue(html);
  const preview = deriveTitle(deferredHtml, normalized ?? (address.trim() || "the address"));

  const serverErrors = publish.isError ? publishErrors(publish.error, normalized ?? address) : {};
  const addressError =
    serverErrors.address ??
    (addressTouched && normalized === null
      ? address.trim() === ""
        ? "Choose an address."
        : "Not an address. Addresses look like quiet-room.zz: letters, digits and hyphens, ending in .zz."
      : undefined);
  const htmlError =
    serverErrors.html ??
    (tooLong ? `That is more than ${MAX_HTML_LENGTH.toLocaleString("en-GB")} characters.` : undefined);
  const authorError = serverErrors.author;

  const canSubmit = normalized !== null && authorId !== "" && !empty && !tooLong && !publish.isPending;

  /** Any edit clears what the API said about the last attempt. */
  function edited() {
    if (publish.isError) publish.reset();
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    setAddressTouched(true);
    if (!canSubmit || normalized === null) return;
    publish.mutate({ address: normalized, html, authorId }, { onSuccess: (site) => onPublished(site) });
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-5">
      <div>
        <label htmlFor={ids.address} className="block text-sm font-medium">
          Address
        </label>
        <input
          id={ids.address}
          name="address"
          value={address}
          onChange={(event) => {
            setAddress(event.target.value);
            edited();
          }}
          onBlur={() => setAddressTouched(true)}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          placeholder="quiet-room.zz"
          aria-invalid={addressError !== undefined}
          aria-describedby={`${ids.address}-note`}
          className={`${FIELD} mt-1 h-9 font-mono`}
          data-autofocus={initialAddress === "" || undefined}
        />
        {addressError ? (
          <p id={`${ids.address}-note`} role="alert" className={ERROR}>
            {addressError}
          </p>
        ) : (
          <p id={`${ids.address}-note`} className={HINT}>
            {normalized ? (
              <>
                Will be published at <span className="font-mono text-zinc-800 dark:text-zinc-200">{normalized}</span>.
                Sites can&apos;t be changed afterwards.
              </>
            ) : (
              "Something like quiet-room.zz."
            )}
          </p>
        )}
      </div>

      <div>
        <label htmlFor={ids.author} className="block text-sm font-medium">
          Published by
        </label>
        <select
          id={ids.author}
          name="author"
          value={authorId}
          onChange={(event) => {
            setAuthorId(event.target.value);
            edited();
          }}
          aria-invalid={authorError !== undefined}
          aria-describedby={authorError ? `${ids.author}-error` : undefined}
          className={`${FIELD} mt-1 h-9`}
        >
          {people.map((person) => (
            <option key={person.id} value={person.id}>
              {person.name}
            </option>
          ))}
        </select>
        {authorError && (
          <p id={`${ids.author}-error`} role="alert" className={ERROR}>
            {authorError}
          </p>
        )}
      </div>

      <div>
        <label htmlFor={ids.html} className="block text-sm font-medium">
          HTML
        </label>
        <textarea
          id={ids.html}
          name="html"
          value={html}
          onChange={(event) => {
            setHtml(event.target.value);
            edited();
          }}
          rows={12}
          spellCheck={false}
          // Arriving from a Nowhere page, the address is already chosen: start on the page itself.
          data-autofocus={initialAddress !== "" || undefined}
          aria-invalid={htmlError !== undefined}
          aria-describedby={`${ids.title} ${ids.counter}${htmlError ? ` ${ids.html}-error` : ""}`}
          className={`${FIELD} mt-1 resize-y py-2 font-mono leading-relaxed`}
        />
        <div className="mt-1 flex items-start justify-between gap-4">
          <p id={ids.title} className="min-w-0 text-sm text-zinc-600 dark:text-zinc-400">
            Will be titled{" "}
            <span className="font-medium text-zinc-900 dark:text-zinc-100">&ldquo;{preview.title}&rdquo;</span>{" "}
            <span className="text-xs text-zinc-500">({TITLE_SOURCES[preview.from]})</span>
          </p>
          <p
            id={ids.counter}
            className={`shrink-0 text-xs tabular-nums ${tooLong ? "text-red-700 dark:text-red-400" : "text-zinc-500"}`}
          >
            {html.length.toLocaleString("en-GB")} / {MAX_HTML_LENGTH.toLocaleString("en-GB")}
          </p>
        </div>
        {htmlError && (
          <p id={`${ids.html}-error`} role="alert" className={ERROR}>
            {htmlError}
          </p>
        )}
      </div>

      <div className="rounded-md bg-zinc-100 px-3 py-2 text-xs leading-relaxed text-zinc-600 dark:bg-zinc-800/60 dark:text-zinc-400">
        <p className="font-medium text-zinc-700 dark:text-zinc-300">What a page can hold</p>
        <p>
          Text, headings, lists, tables, images written into the page (<code>data:</code> URLs), your own{" "}
          <code>&lt;style&gt;</code>, and links to <code>.zz</code> addresses. Scripts, forms, embeds and
          anything loaded from elsewhere are removed before the page is stored.
        </p>
      </div>

      {serverErrors.form && (
        <p role="alert" className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800 dark:border-red-900 dark:bg-red-950 dark:text-red-200">
          {serverErrors.form}
        </p>
      )}

      <div className="flex justify-end gap-2">
        <Button variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" variant="primary" disabled={!canSubmit}>
          {publish.isPending ? "Publishing…" : "Publish"}
        </Button>
      </div>
    </form>
  );
}
