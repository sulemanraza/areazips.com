/** Cloudflare Pages public/_headers, read the way Pages reads it (scripts/pages-headers.mjs). */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  PAGES_HEADER_LIMITS,
  headersFor,
  parseHeaders,
} from "../../scripts/pages-headers.mjs";

const text = readFileSync("public/_headers", "utf8");
const rules = parseHeaders(text);
const HOST = "areazips.com";
const at = (path: string, host = HOST) => headersFor(rules, host, path);
const csp = (path: string) =>
  at(path)["Content-Security-Policy-Report-Only"] ?? "";

describe("public/_headers", () => {
  it("stays inside the Pages limits", () => {
    expect(rules.length).toBeLessThanOrEqual(PAGES_HEADER_LIMITS.rules);
    for (const line of text.split("\n"))
      expect(line.length).toBeLessThanOrEqual(PAGES_HEADER_LIMITS.lineLength);
  });

  it("sends the security headers on every page", () => {
    const h = at("/");
    expect(h["Strict-Transport-Security"]).toBe(
      "max-age=31536000; includeSubDomains",
    );
    expect(h["X-Content-Type-Options"]).toBe("nosniff");
    expect(h["Referrer-Policy"]).toBe("strict-origin-when-cross-origin");
    expect(h["Permissions-Policy"]).toMatch(/^geolocation=\(self\)/);
    expect(h["Permissions-Policy"]).toContain("camera=()");
    expect(h["X-Frame-Options"]).toBe("DENY");
    // frame-ancestors only works in an enforced policy, never in Report-Only.
    expect(h["Content-Security-Policy"]).toContain("frame-ancestors 'none'");
    expect(csp("/")).not.toContain("frame-ancestors");
  });

  it("allows only the CSP sources listed in handoff/50-deploy.md", () => {
    const hosts = csp("/").match(/https:\/\/[^\s;]+/g) ?? [];
    expect([...new Set(hosts)].sort()).toEqual([
      "https://*.analytics.google.com",
      "https://*.google-analytics.com",
      "https://*.googletagmanager.com",
      "https://cloudflareinsights.com",
      "https://static.cloudflareinsights.com",
      "https://tiles.openfreemap.org",
      "https://www.googletagmanager.com",
    ]);
    expect(csp("/")).toContain("worker-src 'self' blob:");
    expect(csp("/")).toMatch(/connect-src 'self'/);
  });

  it("caches hashed files for a year and leaves HTML to revalidate", () => {
    expect(at("/_next/static/chunks/a1b2.js")["Cache-Control"]).toBe(
      "public, max-age=31536000, immutable",
    );
    expect(at("/")["Cache-Control"]).toBe("public, max-age=0, must-revalidate");
    expect(at("/zip-codes/tx/")["Cache-Control"]).toContain("must-revalidate");
    expect(at("/og/tx-houston.png")["Cache-Control"]).toBe(
      "public, max-age=604800",
    );
    expect(at("/og-image.png")["Cache-Control"]).toBe("public, max-age=604800");
  });

  it("keeps /data/* out of search, same-origin only, short cache (names are not versioned)", () => {
    const h = at("/data/us/zips/tx.json");
    expect(h["X-Robots-Tag"]).toBe("noindex");
    expect(h["Cross-Origin-Resource-Policy"]).toBe("same-origin");
    expect(h["Access-Control-Allow-Origin"]).toBeUndefined();
    expect(h["Cache-Control"]).not.toContain("immutable");
  });

  it("never allows cross-origin reads anywhere", () => {
    for (const rule of rules)
      for (const [name] of rule.set)
        expect(name.toLowerCase()).not.toBe("access-control-allow-origin");
  });

  it("keeps the *.pages.dev address out of search, not areazips.com", () => {
    expect(at("/", "areazips.pages.dev")["X-Robots-Tag"]).toBe("noindex");
    expect(at("/")["X-Robots-Tag"]).toBeUndefined();
  });
});
