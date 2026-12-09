// Permanent (301) trailing-slash redirects: one rule per page folder in out/,
// appended to out/_redirects (rules and why: scripts/slash-redirects.mjs).
// Fails the build if Cloudflare's limit of static redirect rules is passed.
//
// Runs automatically after `npm run build` (package.json "postbuild").

import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import {
  MAX_STATIC_REDIRECTS,
  countRules,
  findPageDirs,
  slashRedirectLines,
  withSlashRedirects,
} from "./slash-redirects.mjs";

const OUT_DIR = fileURLToPath(new URL("../out/", import.meta.url));
const FILE = OUT_DIR + "_redirects";

const lines = slashRedirectLines(await findPageDirs(OUT_DIR));
const text = withSlashRedirects(
  await readFile(FILE, "utf8").catch(() => ""),
  lines,
);
const rules = countRules(text);
if (rules > MAX_STATIC_REDIRECTS) {
  console.error(
    `write-slash-redirects: ${rules} rules in _redirects, Cloudflare allows ${MAX_STATIC_REDIRECTS}`,
  );
  process.exit(1);
}
await writeFile(FILE, text);
console.log(`write-slash-redirects: ${lines.length} page(s) → 301 with slash`);
