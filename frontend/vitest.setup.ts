import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

// jsdom has <dialog> and its `open` attribute, but not showModal() or close().
// Browsers do; this stands in for them, closely enough for the tests.
if (typeof HTMLDialogElement !== "undefined" && !("showModal" in HTMLDialogElement.prototype)) {
  Object.assign(HTMLDialogElement.prototype, {
    showModal(this: HTMLDialogElement) {
      this.setAttribute("open", "");
    },
    close(this: HTMLDialogElement) {
      if (!this.hasAttribute("open")) return;
      this.removeAttribute("open");
      this.dispatchEvent(new Event("close"));
    },
  });
}

// Testing Library only cleans up by itself when test globals are on.
afterEach(() => {
  cleanup();
  // The browser keeps its stacks in sessionStorage; each test starts with a fresh tab.
  window.sessionStorage.clear();
});
