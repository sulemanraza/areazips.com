import { readFileSync, readdirSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * Site rule (SR 2026-12-08): only the header prefetches. Every other
 * next/link <Link> sets prefetch={false}, so long link lists (city pages,
 * states, footer, county cards) do not download other pages' data on mobile.
 * The header (nav, its two buttons, the logo) points only at the 5 tools.
 */
const HEADER_FILES = new Set([
  "components/layout/Header.tsx",
  "components/layout/MainNav.tsx",
  "components/layout/Logo.tsx",
]);

const ROOT = process.cwd();

function tsxFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = join(dir, e.name);
    if (e.isDirectory()) return tsxFiles(p);
    return e.name.endsWith(".tsx") ? [p] : [];
  });
}

/** Opening <Link …> tags of a file (may span lines). */
const linkTags = (src: string) => src.match(/<Link(?=[\s>])[^>]*>/g) ?? [];

describe("link prefetch rule", () => {
  const files = ["components", "app"].flatMap((d) => tsxFiles(join(ROOT, d)));
  const rel = (f: string) => relative(ROOT, f).split(sep).join("/");

  it("every <Link> outside the header sets prefetch={false}", () => {
    const missing = files
      .filter((f) => !HEADER_FILES.has(rel(f)))
      .flatMap((f) =>
        linkTags(readFileSync(f, "utf8"))
          .filter((t) => !t.includes("prefetch={false}"))
          .map((t) => `${rel(f)}: ${t.replace(/\s+/g, " ")}`),
      );
    expect(missing).toEqual([]);
  });

  it("the header links keep the default prefetch", () => {
    for (const f of HEADER_FILES) {
      const tags = linkTags(readFileSync(join(ROOT, f), "utf8"));
      expect(tags.length).toBeGreaterThan(0);
      expect(tags.some((t) => t.includes("prefetch"))).toBe(false);
    }
  });
});
