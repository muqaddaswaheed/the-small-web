import { useEffect, useEffectEvent, useRef } from "react";

/**
 * Calls `onVisible` when the returned element scrolls into view (or is near
 * it). The observer is recreated whenever `enabled` turns on again, so an
 * element that is still in view after a load triggers the next one.
 */
export function useIntersectionObserver<T extends Element>(
  onVisible: () => void,
  enabled: boolean,
  rootMargin = "200px",
) {
  const ref = useRef<T>(null);
  const handleVisible = useEffectEvent(onVisible);

  useEffect(() => {
    const element = ref.current;
    if (!enabled || element === null || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) handleVisible();
      },
      { rootMargin },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [enabled, rootMargin]);

  return ref;
}
