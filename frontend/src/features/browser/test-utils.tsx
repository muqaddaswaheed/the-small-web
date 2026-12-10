import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render } from "@testing-library/react";
import type { ReactNode } from "react";
import type { Site } from "@/services/api-types";
import type { BrowserActions } from "./context/browser-context";
import { BrowserProvider } from "./context/BrowserProvider";
import { useBrowserActions, useBrowserState } from "./hooks/useBrowser";
import type { BrowserState } from "./model/navigation.types";

export function siteAt(address: string): Site {
  return {
    id: `id-${address}`,
    address,
    title: `Title of ${address}`,
    html: `<p>Prose at ${address}.</p>`,
    author: { id: "author-1", name: "Waniya" },
    publishedAt: "2026-12-01T08:00:00.000Z",
  };
}

/**
 * Renders `ui` inside a real BrowserProvider, and hands back live access to
 * the browser's state and actions, as the components see them.
 */
export function renderBrowser(ui: ReactNode = null) {
  const live = {} as { state: BrowserState; actions: BrowserActions };
  function Probe() {
    live.state = useBrowserState();
    live.actions = useBrowserActions();
    return null;
  }
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const view = render(
    <QueryClientProvider client={client}>
      <BrowserProvider>
        <Probe />
        {ui}
      </BrowserProvider>
    </QueryClientProvider>,
  );
  return { ...view, live };
}
