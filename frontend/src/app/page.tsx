import { Suspense } from "react";
import { BrowserApp } from "@/features/browser/components/BrowserApp";
import { BrowserShell } from "@/features/browser/components/BrowserShell";
import { Providers } from "./providers";

/** One route: the browser. Its "pages" are entries in each person's own stack, not routes. */
export default function Home() {
  return (
    <Suspense fallback={<BrowserShell />}>
      <Providers>
        <BrowserApp />
      </Providers>
    </Suspense>
  );
}
