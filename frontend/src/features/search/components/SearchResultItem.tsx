import type { SearchResult } from "@/services/api-types";
import { HighlightedText } from "./HighlightedText";

export function SearchResultItem({
  result,
  onOpen,
}: {
  result: SearchResult;
  onOpen(address: string): void;
}) {
  return (
    <button
      type="button"
      onClick={() => onOpen(result.address)}
      className="group block w-full rounded-lg px-4 py-3 text-left transition-colors hover:bg-zinc-50 focus-visible:bg-zinc-50 focus-visible:outline-2 focus-visible:outline-sky-500 dark:hover:bg-zinc-900 dark:focus-visible:bg-zinc-900"
    >
      <span className="block text-lg font-medium text-sky-800 group-hover:underline dark:text-sky-300">
        <HighlightedText text={result.title} ranges={result.titleHighlights} />
      </span>
      <span className="mt-0.5 block text-xs text-zinc-500">
        <span className="font-mono text-emerald-700 dark:text-emerald-400">{result.address}</span>
        {" · by "}
        {result.author.name}
      </span>
      {result.snippet && (
        <span className="mt-1.5 block text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">
          <HighlightedText text={result.snippet} ranges={result.highlights} />
        </span>
      )}
    </button>
  );
}
