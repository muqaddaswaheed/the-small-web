import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

// Testing Library only cleans up by itself when test globals are on.
afterEach(() => {
  cleanup();
  // The browser keeps its stacks in sessionStorage; each test starts with a fresh tab.
  window.sessionStorage.clear();
});
