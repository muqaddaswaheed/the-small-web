/**
 * Base URL of the NestJS API, without a trailing slash.
 * NEXT_PUBLIC_* values are inlined at build time and are public by design.
 */
export const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:4000/api"
).replace(/\/+$/, "");
