import { useContext } from "react";
import {
  BrowserActionsContext,
  BrowserStateContext,
  type BrowserActions,
} from "../context/browser-context";
import type { BrowserState } from "../model/navigation.types";

export function useBrowserState(): BrowserState {
  const state = useContext(BrowserStateContext);
  if (state === null) throw new Error("useBrowserState must be used inside <BrowserProvider>");
  return state;
}

export function useBrowserActions(): BrowserActions {
  const actions = useContext(BrowserActionsContext);
  if (actions === null) throw new Error("useBrowserActions must be used inside <BrowserProvider>");
  return actions;
}
