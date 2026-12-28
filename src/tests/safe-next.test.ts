import { describe, expect, it } from "vitest";
import { safeNext } from "../lib/safe-next";
describe("OAuth redirect validation", () => {
  it("keeps internal paths", () => expect(safeNext("/home?year=2026")).toBe("/home?year=2026"));
  it.each([null, "https://evil.example", "//evil.example", "/\\evil.example", "/\n/evil.example"])("rejects unsafe path %s", (path) => expect(safeNext(path)).toBe("/home"));
});
