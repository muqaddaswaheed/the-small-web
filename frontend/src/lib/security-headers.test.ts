import { describe, expect, it } from "vitest";
import nextConfig from "../../next.config";
import { APP_CONTENT_SECURITY_POLICY, SECURITY_HEADERS } from "./security-headers";

function directives(policy: string): Map<string, string> {
  return new Map(
    policy
      .split(";")
      .map((part) => part.trim())
      .filter(Boolean)
      .map((part) => {
        const [name, ...values] = part.split(/\s+/);
        return [name, values.join(" ")];
      }),
  );
}

describe("the app's security headers", () => {
  it("let no frame, plugin or base URL load anything, and let no one frame the app", () => {
    const policy = directives(APP_CONTENT_SECURITY_POLICY);
    expect(policy.get("frame-src")).toBe("'none'");
    expect(policy.get("object-src")).toBe("'none'");
    expect(policy.get("base-uri")).toBe("'none'");
    expect(policy.get("frame-ancestors")).toBe("'none'");
  });

  it("restrict nothing a site frame would inherit and need: its bridge script, its styles, its data: images", () => {
    // Site frames are srcdoc and inherit this policy on top of their own. A script-src
    // (or default-src, which stands in for it) here would block the bridge in every frame.
    expect([...directives(APP_CONTENT_SECURITY_POLICY).keys()].sort()).toEqual(
      ["base-uri", "frame-ancestors", "frame-src", "object-src"],
    );
  });

  it("are sent with every response, and the server does not name itself", async () => {
    expect(nextConfig.poweredByHeader).toBe(false);
    const rules = await nextConfig.headers!();
    expect(rules).toEqual([{ source: "/:path*", headers: SECURITY_HEADERS }]);
    expect(Object.fromEntries(SECURITY_HEADERS.map(({ key, value }) => [key, value]))).toEqual({
      "Content-Security-Policy": APP_CONTENT_SECURITY_POLICY,
      "X-Frame-Options": "DENY",
      "Referrer-Policy": "no-referrer",
      "X-Content-Type-Options": "nosniff",
    });
  });
});
