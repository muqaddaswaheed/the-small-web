"use client";

import { use } from "react";
import { browser } from "react-dom";
import { BrowserProvider } from "../context/BrowserProvider";
import { useBrowserState } from "../hooks/useBrowser";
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

function BrowserScreen() {
  const { activePersonId } = useBrowserState();
  if (activePersonId === null) return <PersonChooser />;
  return (
    <div className="flex h-dvh flex-col">
      <BrowserChrome />
      <MessageBanner />
      <Viewport />
    </div>
  );
}
