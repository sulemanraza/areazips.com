// Compact results table: one line per row and no sideways scroll at ≥1280px (all rows,
// many cities), comfortable rows on phones, 24px checkbox hit area. Screenshots light/dark.
import { chromium } from "playwright-core";

const BASE = "http://localhost:4173/";
const b = await chromium.launch();
let ok = true;
const check = (name, pass, info = "") => {
  ok &&= pass;
  console.log(`${pass ? "PASS" : "FAIL"} ${name}${info ? " – " + info : ""}`);
};
// Big rings around cities with long place / county names.
const SEARCHES = [
  "77002&r=25",
  "10001&r=15",
  "02108&r=20",
  "90012&r=30",
  "92688&r=20",
  "33101&r=25",
  "98101&r=20",
  "70112&r=20",
  "99501&r=30",
  "06103&r=20",
];

async function rows(p) {
  // show every row (Show more) so long names further down are measured too
  while (await p.locator(".more-btn").count()) await p.click(".more-btn");
  return p.evaluate(() => {
    const wrap = document.querySelector(".tbl-wrap");
    const trs = [...wrap.querySelectorAll("tbody tr")].filter(
      (r) => !r.querySelector(".empty"),
    );
    const heights = trs.map((r) => r.getBoundingClientRect().height);
    const cb = wrap.querySelector("tbody .cb-hit").getBoundingClientRect();
    const box = wrap.querySelector("tbody input").getBoundingClientRect();
    const fs = getComputedStyle(
      wrap.querySelector("tbody td:nth-child(4)"),
    ).fontSize;
    const minFont = Math.min(
      ...[...wrap.querySelectorAll("td, th")].map((e) =>
        parseFloat(getComputedStyle(e).fontSize),
      ),
    );
    return {
      n: trs.length,
      maxH: Math.max(...heights),
      minH: Math.min(...heights),
      sideways: wrap.scrollWidth > wrap.clientWidth,
      hit: [cb.width, cb.height],
      box: [box.width, box.height],
      fs,
      minFont,
      county: wrap.querySelector("tbody td:nth-child(5)").innerText,
    };
  });
}

for (const w of [1280, 1440, 1920]) {
  const p = await b.newPage({ viewport: { width: w, height: 900 } });
  for (const s of SEARCHES) {
    await p.goto(`${BASE}#c=${s}&u=mi&m=center`);
    await p.reload();
    await p.waitForSelector('.results[data-status="ready"]');
    const r = await rows(p);
    const oneLine = r.maxH <= r.minH + 1;
    check(
      `${w}px ${s}: ${r.n} rows one line, no sideways scroll`,
      oneLine &&
        !r.sideways &&
        r.hit[0] >= 24 &&
        r.hit[1] >= 24 &&
        r.minFont >= 13,
      JSON.stringify(r),
    );
  }
  await p.close();
}
{
  const p = await b.newPage({ viewport: { width: 360, height: 800 } });
  await p.goto(BASE);
  await p.waitForSelector('.results[data-status="ready"]');
  const r = await rows(p);
  check(
    `360px: comfortable rows (≥ 36px), 18px checkbox, full county name`,
    r.minH >= 36 && r.box[0] >= 18 && /County/.test(r.county),
    JSON.stringify(r),
  );
  await p.close();
}
for (const scheme of ["light", "dark"]) {
  for (const w of [1280, 1440, 360]) {
    const p = await b.newPage({
      viewport: { width: w, height: 900 },
      colorScheme: scheme,
    });
    await p.goto(BASE);
    await p.waitForSelector('.results[data-status="ready"]');
    await p.locator(w === 360 ? ".results" : ".tool").scrollIntoViewIfNeeded();
    await p.evaluate(() => scrollBy(0, -90));
    await p.screenshot({ path: `table-${w}-${scheme}.png` });
    await p.close();
  }
}
// "Show on map" outline goes away when that ZIP is no longer a result.
{
  const p = await b.newPage({ viewport: { width: 1440, height: 1000 } });
  await p.goto(`${BASE}#c=77002&r=5&u=mi&m=any`);
  await p.waitForSelector('.results[data-status="ready"]');
  await p.evaluate(() => document.querySelector(".mapbox").scrollIntoView());
  await p.waitForSelector(".zmap path.zp.on");
  while (await p.locator(".more-btn").count()) await p.click(".more-btn");
  // The farthest row: in "any part" mode, but not entirely inside the ring.
  const zip = await p.getAttribute(
    ".tbl-wrap tbody tr[data-zip] >> nth=-1",
    "data-zip",
  );
  await p.click(`button[aria-label="Show ${zip} on the map"]`);
  await p.waitForSelector(".zmap .zp-hl");
  await p.check('input[name="mode"][value="entire"]', { force: true });
  await p.waitForFunction(
    (z) => !document.querySelector(`.tbl-wrap tr[data-zip="${z}"]`),
    zip,
  );
  await p.waitForTimeout(500);
  check(
    `show on map: outline of ${zip} cleared once it is no longer a result`,
    (await p.locator(".zmap .zp-hl").count()) === 0,
  );
  await p.close();
}
await b.close();
process.exit(ok ? 0 : 1);
