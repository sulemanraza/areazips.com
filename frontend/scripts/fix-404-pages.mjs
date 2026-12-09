// 404 page fixes after the static export.
//
// 1. One robots meta: Next.js always adds <meta name="robots" content="noindex"/>
//    to its not-found page, and our app/not-found.tsx metadata adds
//    "noindex, follow" as well. Two robots tags confuse crawlers, so this keeps
//    only ours. If Next.js stops adding its tag, nothing changes.
// 2. Only out/404.html: Next.js also writes out/404/index.html and
//    out/_not-found/, which Cloudflare Pages would serve as normal pages with
//    status 200 at /404/ and /_not-found/. Without them every unknown URL,
//    /404/ included, gets 404.html with status 404.
//
// Runs automatically after `npm run build` (package.json "postbuild").

import { readFile, rm, stat, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const OUT_DIR = fileURLToPath(new URL("../out/", import.meta.url));
const NOT_FOUND_PAGE = "404.html";
const EXTRA_NOT_FOUND_DIRS = ["404", "_not-found"];
const NEXT_TAG = '<meta name="robots" content="noindex"/>';
const OUR_TAG = '<meta name="robots" content="noindex, follow"/>';

const file = OUT_DIR + NOT_FOUND_PAGE;
const html = await readFile(file, "utf8");
if (html.includes(OUR_TAG) && html.includes(NEXT_TAG)) {
  await writeFile(file, html.replace(NEXT_TAG, ""));
  console.log("fix-404-pages: one robots tag in 404.html");
}
// e2e textpages + npm run smoke check that /404/ and /_not-found/ answer 404.
const removed = [];
for (const dir of EXTRA_NOT_FOUND_DIRS)
  if (await stat(OUT_DIR + dir).catch(() => null)) {
    await rm(OUT_DIR + dir, { recursive: true });
    removed.push(`${dir}/`);
  }
if (removed.length) console.log(`fix-404-pages: removed ${removed.join(", ")}`);
