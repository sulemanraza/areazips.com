// SVG map labels keep the same on-screen size (px): normal, panels closed, full screen,
// also right after the box changes (before the refit) and after zooming.
import { chromium } from "playwright-core";
const results = [];
const check = (name, ok, info = "") => {
  results.push(ok);
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${info ? " – " + info : ""}`);
};
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
await p.goto("http://localhost:4173/");
await p.evaluate(() => localStorage.clear());
await p.reload();
await p.waitForSelector('.results[data-status="ready"]');
await p.locator(".mapbox").scrollIntoViewIfNeeded();
// On-screen font size: font-size attribute × the SVG's real pixels per unit.
const sizes = () =>
  p.evaluate(() => {
    const svg = document.querySelector(".zmap");
    const k = svg.getScreenCTM().a;
    const px = (sel) => {
      const t = svg.querySelector(sel);
      return t
        ? Math.round(+t.getAttribute("font-size") * k * 100) / 100
        : null;
    };
    return {
      zip: px("text.lbl:not(.ring-lbl)"),
      ring: px("text.ring-lbl"),
      all: [...svg.querySelectorAll("text")].map(
        (t) => Math.round(+t.getAttribute("font-size") * k * 10) / 10,
      ),
    };
  });
const same = (a, b) => a.zip === b.zip && a.ring === b.ring && a.zip && a.ring;
await p.waitForTimeout(800);
const base = await sizes();
console.log(
  "classes",
  await p.evaluate(() => [
    ...new Set(
      [...document.querySelectorAll(".zmap text")].map((t) =>
        t.getAttribute("class"),
      ),
    ),
  ]),
);
console.log("normal", base.zip, base.ring);

await p.getByRole("button", { name: "Hide controls" }).click();
await p.getByRole("button", { name: "Hide results" }).click();
await p.waitForTimeout(150);
const mid = await sizes();
await p.waitForTimeout(900);
const closed = await sizes();
check(
  "panels closed: same label px (during + after)",
  same(base, mid) && same(base, closed),
  JSON.stringify([mid.zip, mid.ring, closed.zip, closed.ring]),
);

await p.getByRole("button", { name: "Show controls" }).click();
await p.getByRole("button", { name: /Show results/ }).click();
await p.waitForTimeout(900);
await p.getByRole("button", { name: "Full screen" }).click();
await p.waitForFunction(() => document.fullscreenElement);
await p.waitForTimeout(50);
const fsEarly = await sizes();
await p.waitForTimeout(900);
const fs = await sizes();
check(
  "full screen: same label px as normal (early + settled)",
  same(base, fsEarly) && same(base, fs),
  JSON.stringify([fsEarly.zip, fsEarly.ring, fs.zip, fs.ring]),
);
check(
  "full screen: every label same px set as normal",
  JSON.stringify([...new Set(fs.all)].sort()) ===
    JSON.stringify([...new Set(base.all)].sort()),
  JSON.stringify([[...new Set(base.all)], [...new Set(fs.all)]]),
);
await p.getByRole("button", { name: "Zoom in" }).click();
await p.waitForTimeout(600);
const zoomed = await sizes();
check(
  "full screen + zoom in: same label px",
  zoomed.zip === base.zip,
  String(zoomed.zip),
);
await p.screenshot({ path: "fullscreen-svg-labels.png" });
await p.getByRole("button", { name: "Exit full screen" }).click();
await p.waitForFunction(() => !document.fullscreenElement);
await p.waitForTimeout(900);
const back = await sizes();
check(
  "after full screen: same label px",
  same(base, back),
  JSON.stringify([back.zip, back.ring]),
);
await b.close();
console.log(`\n${results.filter(Boolean).length}/${results.length} passed`);
process.exit(results.every(Boolean) ? 0 : 1);
