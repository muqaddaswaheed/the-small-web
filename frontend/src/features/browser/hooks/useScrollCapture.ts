import { useEffect } from "react";
import { useBrowserActions } from "./useBrowser";

/**
 * Lets the page on screen tell the browser where it is scrolled to, so the
 * position can be saved when the person leaves it. Pass a stable function.
 */
export function useScrollCapture(readScrollY: () => number): void {
  const { registerScroll } = useBrowserActions();
  useEffect(() => registerScroll(readScrollY), [registerScroll, readScrollY]);
}
