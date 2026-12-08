// Left/right edges of header, every block in <main>, and footer content at several widths, light + dark.
// Usage: node edges.mjs <tag>   (writes shot-<tag>-<w>.png for 1440 and 360)
import { chromium } from "playwright-core";

const tag = process.argv[2] ?? "x";
const BASE = "http://localhost:4173/";
const b = await chromium.launch();
let fails = 0;
// Home (radius tool) and the ZIP code map page.
const PAGES = [
  ["home", "", '.results[data-status="ready"]'],
  [
    "zip-map",
    "zip-code-map/#zip=77002",
    '.side[data-status="ready"][data-state="tx"]',
  ],
  ["distance", "zip-code-distance/", '.resultbox[data-status="ready"]'],
  ["county", "county-by-zip-code/", '.countybox[data-status="ready"]'],
  ["hub", "zip-codes/", ".state-cards"],
  ["state-tx", "zip-codes/tx/", '.loclist[data-status="ready"]'],
  ["city-houston", "zip-codes/tx/houston/", '.loclist[data-status="ready"]'],
  ["city-nyc", "zip-codes/ny/new-york/", '.loclist[data-status="ready"]'],
  ["data-sources", "data-sources/", "article.prose"],
  ["about", "about/", "article.prose"],
  ["contact", "contact/", "article.prose"],
  ["privacy", "privacy/", "article.prose"],
  ["terms", "terms/", "article.prose"],
  ["404", "no-such-page/", ".nf-links"],
];
for (const [pageName, path, readySel] of PAGES)
  for (const theme of ["light", "dark"]) {
    for (const w of [360, 768, 1280, 1440, 1920]) {
      const p = await b.newPage({
        viewport: { width: w, height: 900 },
        colorScheme: theme,
      });
      await p.goto(BASE + path);
      await p.waitForSelector(readySel);
      const r = await p.evaluate(() => {
        const content = (el) => {
          const rc = el.getBoundingClientRect();
          const cs = getComputedStyle(el);
          return [
            rc.left + parseFloat(cs.paddingLeft),
            rc.right - parseFloat(cs.paddingRight),
          ];
        };
        const box = (el) => {
          const rc = el.getBoundingClientRect();
          return [rc.left, rc.right];
        };
        const items = [
          ["header", content(document.querySelector(".hdr .wrap"))],
        ];
        for (const el of document.querySelector("main").children) {
          if (
            el.getBoundingClientRect().height === 0 ||
            getComputedStyle(el).position === "absolute"
          )
            continue;
          items.push([
            el.tagName.toLowerCase() +
              "." +
              (el.className || el.id || "").toString().split(" ")[0],
            box(el),
          ]);
        }
        items.push(["footer", content(document.querySelector(".ftr .wrap"))]);
        return { items, scroll: document.documentElement.scrollWidth };
      });
      const [L, R] = r.items[0][1];
      const bad = r.items.filter(
        ([, [l, rr]]) => Math.abs(l - L) > 1 || Math.abs(rr - R) > 1,
      );
      const ok = bad.length === 0 && r.scroll <= w;
      if (!ok) fails++;
      console.log(
        `${ok ? "PASS" : "FAIL"} ${pageName} ${theme} ${w}px edges ${L.toFixed(1)}–${R.toFixed(1)} (${r.items.length} blocks)` +
          (bad.length
            ? " BAD: " +
              bad
                .map(([n, [l, rr]]) => `${n} ${l.toFixed(1)}–${rr.toFixed(1)}`)
                .join(", ")
            : "") +
          (r.scroll > w ? ` SCROLL ${r.scroll}` : ""),
      );
      if (theme === "light" && (w === 1440 || w === 360))
        await p.screenshot({
          path: `shot-${tag}-${pageName}-${w}.png`,
          fullPage: true,
        });
      await p.close();
    }
  }
await b.close();
process.exit(fails ? 1 : 0);
