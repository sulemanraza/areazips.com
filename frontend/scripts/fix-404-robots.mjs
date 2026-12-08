// One robots meta on the 404 page.
//
// Next.js always adds <meta name="robots" content="noindex"/> to its not-found
// page, and our app/not-found.tsx metadata adds "noindex, follow" as well. Two
// robots tags are confusing for crawlers, so this keeps only ours. If Next.js
// ever stops adding its tag, there is nothing to remove and nothing changes.
//
// Runs automatically after `npm run build` (package.json "postbuild").

import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const OUT_DIR = fileURLToPath(new URL("../out/", import.meta.url));
const NOT_FOUND_FILES = ["404.html", "404/index.html", "_not-found/index.html"];
const NEXT_TAG = '<meta name="robots" content="noindex"/>';
const OUR_TAG = '<meta name="robots" content="noindex, follow"/>';

let fixed = 0;
for (const name of NOT_FOUND_FILES) {
  const file = OUT_DIR + name;
  const html = await readFile(file, "utf8").catch(() => null);
  if (!html || !html.includes(OUR_TAG) || !html.includes(NEXT_TAG)) continue;
  await writeFile(file, html.replace(NEXT_TAG, ""));
  fixed += 1;
}
if (fixed > 0)
  console.log(`fix-404-robots: one robots tag in ${fixed} file(s)`);
