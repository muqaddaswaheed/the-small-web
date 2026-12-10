import { API_BASE_URL } from "@/lib/config";
import type { ApiErrorBody } from "./api-types";

/** Status 0 with this code: the API could not be reached at all. */
export const NETWORK_ERROR = "NETWORK_ERROR";

/** Any failed API call. `code` is the API's machine-readable error code. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly details: Record<string, unknown> = {},
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export function isAbortError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    (error as { name?: unknown }).name === "AbortError"
  );
}

interface RequestOptions {
  method?: "GET" | "POST";
  body?: unknown;
  signal?: AbortSignal;
}

/** The only place the app calls `fetch`. Throws `ApiError`, or the AbortError of an aborted request. */
export async function apiRequest<T>(
  path: string,
  { method = "GET", body, signal }: RequestOptions = {},
): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers:
        body === undefined
          ? { Accept: "application/json" }
          : { Accept: "application/json", "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal,
      credentials: "omit",
      cache: "no-store",
    });
  } catch (error) {
    if (isAbortError(error)) throw error;
    throw new ApiError(0, NETWORK_ERROR, "Couldn't reach the small web.");
  }

  if (!response.ok) throw await toApiError(response);
  return (await response.json()) as T;
}

function isErrorBody(body: unknown): body is ApiErrorBody {
  if (typeof body !== "object" || body === null) return false;
  const { code, message } = body as Record<string, unknown>;
  const readable =
    typeof message === "string" ||
    (Array.isArray(message) && message.every((line) => typeof line === "string"));
  return typeof code === "string" && readable;
}

async function toApiError(response: Response): Promise<ApiError> {
  const body: unknown = await response.json().catch(() => null);
  if (!isErrorBody(body)) {
    return new ApiError(
      response.status,
      "HTTP_ERROR",
      `The small web answered with status ${response.status}.`,
    );
  }
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { statusCode, error, code, message, ...details } = body;
  // Validation errors list every problem; one sentence each.
  const text = Array.isArray(message) ? message.join(". ") : message;
  return new ApiError(response.status, code, text, details);
}
