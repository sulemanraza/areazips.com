// Every /data/ request must be 200 and come from /data/us/ (home, all tools, street map, detail shapes, exports).
import { chromium } from "playwright-core";
const BASE = "http://localhost:4173";
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
const data = [],
  bad = [];
page.on("response", (r) => {
  const u = new URL(r.url());
  if (u.origin === BASE && u.pathname.startsWith("/data/"))
    data.push(`${r.status()} ${u.pathname}`);
  if (u.origin === BASE && r.status() >= 400)
    bad.push(`${r.status()} ${u.pathname}`);
});
const check = (n, ok, info = "") =>
  console.log(`${ok ? "PASS" : "FAIL"} ${n}${info ? " – " + info : ""}`);
const ready = () => page.waitForSelector('.results[data-status="ready"]');
for (const hash of [
  "c=77002&r=5,10&u=mi&m=any",
  "c=02108&r=20&u=mi&m=entire",
  "c=10001|90012&r=10&u=km&m=center",
]) {
  await page.goto(`${BASE}/#${hash}`);
  await page.reload();
  await ready();
  await page.waitForLoadState("networkidle");
}
// Street map + zoom past DETAIL_MIN_ZOOM loads shapes-detail.
await page.goto(`${BASE}/#c=02108&r=2&u=mi&m=center`);
await page.reload();
await ready();
await page
  .getByRole("button", { name: /street map/i })
  .first()
  .click();
await page.waitForSelector('.street-map[data-status="ready"]');
for (let i = 0; i < 6; i++)
  await page.getByRole("button", { name: "Zoom in" }).first().click();
await page.waitForLoadState("networkidle");
for (const p of [
  "/zip-code-map/",
  "/zip-code-distance/",
  "/county-by-zip-code/",
  "/zip-codes/",
  "/zip-codes/tx/",
  "/zip-codes/tx/houston/",
  "/data-sources/",
]) {
  await page.goto(BASE + p);
  await page.waitForLoadState("networkidle");
}
const kinds = [
  "states.json",
  "zip3.json",
  "/zips/",
  "/shapes/",
  "/shapes-detail/",
];
for (const k of kinds)
  check(
    `requested ${k}`,
    data.some((d) => d.includes(k)),
  );
check(
  "all data requests under /data/us/",
  data.every((d) => d.split(" ")[1].startsWith("/data/us/")),
);
check(
  `all ${data.length} data requests 200`,
  data.every((d) => d.startsWith("200 ")),
);
check("no 4xx/5xx at all", bad.length === 0, bad.slice(0, 5).join(", "));
await browser.close();
