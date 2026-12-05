/** Cloudflare public/_headers: data files stay out of search and other sites' fetch(). */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

/** Path pattern → header lines (Cloudflare _headers format). */
function parseHeaders(text: string): Record<string, string[]> {
  const rules: Record<string, string[]> = {};
  let current = "";
  for (const line of text.split("\n")) {
    if (!line.trim() || line.startsWith("#")) continue;
    if (!line.startsWith(" ")) rules[(current = line.trim())] = [];
    else rules[current].push(line.trim());
  }
  return rules;
}

const rules = parseHeaders(readFileSync("public/_headers", "utf8"));

describe("public/_headers", () => {
  it("keeps /data/* out of search results with a cache header", () => {
    expect(rules["/data/*"]).toContain("X-Robots-Tag: noindex");
    expect(rules["/data/*"].some((h) => h.startsWith("Cache-Control:"))).toBe(
      true,
    );
  });

  it("never allows cross-origin reads", () => {
    const all = Object.values(rules).flat().join("\n").toLowerCase();
    expect(all).not.toContain("access-control-allow-origin");
  });
});
