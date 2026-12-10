import { describe, expect, it } from "vitest";
import { deriveTitle } from "./derive-title";

describe("deriveTitle", () => {
  it("takes the <title>, with its whitespace tidied", () => {
    expect(deriveTitle("<title>  Quiet\n  Room </title><h1>Other</h1>", "quiet-room.zz")).toEqual({
      title: "Quiet Room",
      from: "title",
    });
  });

  it("falls back to the first <h1>, then to the address", () => {
    expect(deriveTitle("<h1>Notes <em>from</em> the Shed</h1><h1>Second</h1>", "shed.zz")).toEqual({
      title: "Notes from the Shed",
      from: "h1",
    });
    expect(deriveTitle("<title>  </title><p>Just prose.</p>", "shed.zz")).toEqual({
      title: "shed.zz",
      from: "address",
    });
  });

  it("reads markup in a title as text, and runs nothing", () => {
    const html = '<title><img src=x onerror="window.__ran = true"> Quokka</title><script>window.__ran = true</script>';
    expect(deriveTitle(html, "quokka.zz").title).toBe('<img src=x onerror="window.__ran = true"> Quokka');
    expect((window as unknown as { __ran?: boolean }).__ran).toBeUndefined();
  });

  it("keeps titles to 200 characters, like the API", () => {
    expect(deriveTitle(`<title>${"a".repeat(250)}</title>`, "a.zz").title).toHaveLength(200);
  });
});
