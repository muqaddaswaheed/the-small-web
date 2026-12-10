/**
 * The same address rules as the API (backend/src/common/address): hostnames
 * under the made-up `.zz` top-level domain, such as `lighthouse.zz`.
 * Anything else is "not an address" rather than a page that does not exist.
 */
export const MAX_ADDRESS_LENGTH = 253;

/** One hostname label: 1 to 63 letters, digits or hyphens, not starting or ending with a hyphen. */
const LABEL = "[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?";

const ADDRESS_PATTERN = new RegExp(`^(?:${LABEL}\\.)+zz$`);

/** Trims, lowercases and drops trailing slashes: ` LightHouse.ZZ/ ` becomes `lighthouse.zz`. */
export function normalizeAddress(input: string): string {
  return input.trim().toLowerCase().replace(/\/+$/, "");
}

/** Whether an already normalized string is an address. */
export function isValidAddress(address: string): boolean {
  return address.length <= MAX_ADDRESS_LENGTH && ADDRESS_PATTERN.test(address);
}

/** The normalized address, or `null` when the input is not an address. */
export function parseAddress(input: string): string | null {
  const address = normalizeAddress(input);
  return isValidAddress(address) ? address : null;
}
