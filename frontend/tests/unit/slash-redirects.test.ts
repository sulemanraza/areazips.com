/** Trailing-slash 301 rules for out/_redirects (scripts/slash-redirects.mjs). */
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import {
  GENERATED_MARK,
  countRules,
  findPageDirs,
  slashRedirectLines,
  wantsSlashRedirect,
  withSlashRedirects,
} from "../../scripts/slash-redirects.mjs";

describe("wantsSlashRedirect", () => {
  it("takes normal page folders", () => {
    for (const dir of ["about", "zip-codes", "zip-codes/tx/houston"])
      expect(wantsSlashRedirect(dir)).toBe(true);
  });

  it("never touches the root, the 404 page, /cdn-cgi/*, Next.js internals or files", () => {
    for (const dir of [
      "",
      "404",
      "404/x",
      "cdn-cgi",
      "cdn-cgi/trace",
      "_next/static",
      "_not-found",
      "zip-codes/_x",
      "og-image.png",
      "data/us/states.json",
      "a//b",
    ])
      expect(wantsSlashRedirect(dir)).toBe(false);
  });
});

describe("slashRedirectLines", () => {
  it("writes one sorted 301 line per page, skipping the rest", () => {
    expect(
      slashRedirectLines(["zip-codes/tx", "about", "404", "cdn-cgi/trace"]),
    ).toEqual(["/about /about/ 301", "/zip-codes/tx /zip-codes/tx/ 301"]);
  });
});

describe("withSlashRedirects", () => {
  const own = "# hand-written\n/404 /page-not-found/ 301\n";
  const lines = ["/about /about/ 301"];

  it("keeps the hand-written rules and adds the generated block", () => {
    const text = withSlashRedirects(own, lines);
    expect(text.startsWith(own.trimEnd())).toBe(true);
    expect(text).toContain(`${GENERATED_MARK}\n/about /about/ 301\n`);
    expect(countRules(text)).toBe(2);
  });

  it("replaces an old generated block (running twice gives the same file)", () => {
    const once = withSlashRedirects(own, lines);
    expect(withSlashRedirects(once, lines)).toBe(once);
  });

  it("works without hand-written rules", () => {
    expect(withSlashRedirects("", lines)).toBe(
      `${GENERATED_MARK}\n/about /about/ 301\n`,
    );
  });
});

describe("findPageDirs", () => {
  const dir = mkdtempSync(join(tmpdir(), "slash-redirects-"));
  afterAll(() => rmSync(dir, { recursive: true, force: true }));

  it("lists folders with an index.html (forward slashes), not the root or file folders", async () => {
    for (const page of ["", "about", "zip-codes/tx/houston", "404"]) {
      mkdirSync(join(dir, page), { recursive: true });
      writeFileSync(join(dir, page, "index.html"), "");
    }
    mkdirSync(join(dir, "data", "us"), { recursive: true });
    writeFileSync(join(dir, "data", "us", "states.json"), "{}");
    const found = (await findPageDirs(dir)).sort();
    expect(found).toEqual(["404", "about", "zip-codes/tx/houston"]);
    expect(slashRedirectLines(found)).toEqual([
      "/about /about/ 301",
      "/zip-codes/tx/houston /zip-codes/tx/houston/ 301",
    ]);
  });
});
