import { describe, expect, it } from "vitest";
import { isCurrentPath } from "@/lib/ui/nav";

describe("isCurrentPath", () => {
  it("matches home only on home", () => {
    expect(isCurrentPath("/", "/")).toBe(true);
    expect(isCurrentPath("/zip-code-map/", "/")).toBe(false);
  });

  it("ignores trailing slashes", () => {
    expect(isCurrentPath("/zip-code-map", "/zip-code-map/")).toBe(true);
    expect(isCurrentPath("/zip-code-map/", "/zip-code-map/")).toBe(true);
  });

  it("marks a section link current on its sub-pages", () => {
    expect(isCurrentPath("/zip-codes/tx/houston/", "/zip-codes/")).toBe(true);
  });

  it("does not match links that only share a prefix", () => {
    expect(isCurrentPath("/zip-codes-extra/", "/zip-codes/")).toBe(false);
  });
});
