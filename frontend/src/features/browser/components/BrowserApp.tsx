"use client";

import { use, useState } from "react";
import { browser } from "react-dom";
import { HistoryPanel } from "@/features/history/components/HistoryPanel";
import { PublishDialog } from "@/features/publish/components/PublishDialog";
import { BrowserProvider } from "../context/BrowserProvider";
import { useBrowserActions, useBrowserState } from "../hooks/useBrowser";
import { useForgetMissingPeople } from "../hooks/useForgetMissingPeople";
import { usePeople } from "../hooks/usePeople";
import { BrowserChrome } from "./BrowserChrome";
import { MessageBanner } from "./MessageBanner";
import { PersonChooser } from "./PersonPicker";
import { Viewport } from "./Viewport";

/** The whole browser. Rendered only in the browser: all of it is state held in this tab. */
export function BrowserApp() {
  use(browser("Each person's pages are held in this browser tab."));
  return (
    <BrowserProvider>
      <BrowserScreen />
    </BrowserProvider>
  );
}

export function BrowserScreen() {
  const { activePersonId } = useBrowserState();
  const { navigate } = useBrowserActions();
  const { data: people = [] } = usePeople();
  const person = people.find((candidate) => candidate.id === activePersonId);
  const [historyOpen, setHistoryOpen] = useState(false);
  /** The address the publish dialog opens with, or `null` while it is closed. */
  const [publishAt, setPublishAt] = useState<string | null>(null);
  useForgetMissingPeople();

  if (activePersonId === null) return <PersonChooser />;
  return (
    <div className="flex h-dvh flex-col">
      <BrowserChrome
        historyOpen={historyOpen}
        onToggleHistory={() => setHistoryOpen((open) => !open)}
        onPublish={() => setPublishAt("")}
      />
      <MessageBanner />
      <div className="flex min-h-0 flex-1">
        <Viewport onPublishAt={setPublishAt} />
        {historyOpen && (
          // One panel per person: switching person shows their own history from the top.
          <HistoryPanel
            key={activePersonId}
            personId={activePersonId}
            personName={person?.name}
            onOpen={(address) => void navigate({ kind: "site", address }, "history")}
            onClose={() => setHistoryOpen(false)}
          />
        )}
      </div>
      {publishAt !== null && (
        <PublishDialog
          initialAddress={publishAt}
          people={people}
          defaultAuthorId={activePersonId}
          onClose={() => setPublishAt(null)}
          onPublished={(site) => {
            setPublishAt(null);
            // Opens what was stored, sanitized: the author sees what everyone will see.
            void navigate({ kind: "site", address: site.address }, "publish");
          }}
        />
      )}
    </div>
  );
}
