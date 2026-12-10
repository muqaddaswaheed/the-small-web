/** A thin moving bar under the toolbar while a page loads. */
export function LoadingBar({ active }: { active: boolean }) {
  if (!active) return null;
  return (
    <div
      role="progressbar"
      aria-label="Loading page"
      className="absolute inset-x-0 bottom-0 h-0.5 overflow-hidden"
    >
      <div className="h-full w-1/3 animate-loading-bar bg-sky-500" />
    </div>
  );
}
