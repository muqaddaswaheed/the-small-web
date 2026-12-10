import { ApiError, NETWORK_ERROR } from "@/services/api-client";
import { searchSites } from "@/services/search.service";
import { getSite } from "@/services/sites.service";
import type { Page, Target } from "./navigation.types";

/**
 * Fetches what a target shows. Nothing living at an address is a page of its
 * own (Nowhere), not an error; an unreachable API is an error.
 */
export async function loadPage(target: Target, signal: AbortSignal): Promise<Page> {
  if (target.kind === "search") {
    const { query, results } = await searchSites(target.query, signal);
    return { kind: "search", query, results };
  }
  try {
    const site = await getSite(target.address, signal);
    return { kind: "site", address: site.address, site };
  } catch (error) {
    if (
      error instanceof ApiError &&
      error.status === 404 &&
      error.code === "SITE_NOT_FOUND"
    ) {
      return { kind: "nowhere", address: target.address };
    }
    throw error;
  }
}

/** What to tell the user when a page could not be loaded. */
export function describeLoadError(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.code === NETWORK_ERROR) {
      return "Couldn't reach the small web. Check that the API is running, then try again.";
    }
    if (error.status >= 500) {
      return `The small web had a problem (${error.status}). Try again in a moment.`;
    }
    return error.message;
  }
  return "Something went wrong while loading that page.";
}
