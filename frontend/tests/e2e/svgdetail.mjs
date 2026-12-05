// SVG map: detailed shapes only after zooming in past the threshold; none on first load.
import { chromium } from "playwright-core";

const BASE = "http://localhost:4173/";
let ok = true;
const check = (name, pass, info = "") => {
  ok &&= pass;
  console.log(`${pass ? "PASS" : "FAIL"} ${name}${info ? " – " + info : ""}`);
};
const b = await chromium.launch();
for (const w of [1440, 390]) {
  const p = await b.newPage({ viewport: { width: w, height: 900 } });
  const detailReq = [];
  p.on("response", async (r) => {
    if (r.url().includes("/data/us/shapes-detail/"))
      detailReq.push([
        r.url().replace(/.*shapes-detail\//, ""),
        (await r.body().catch(() => Buffer.alloc(0))).length,
      ]);
  });
  const shapeReq = [];
  p.on(
    "request",
    (r) => /\/data\/us\/shapes\//.test(r.url()) && shapeReq.push(r.url()),
  );
  await p.goto(BASE);
  await p.waitForSelector('.results[data-status="ready"]');
  if (w < 1024) {
    // Phones: the map is below the first screen, so no shapes yet.
    await p.waitForTimeout(1500);
    check(
      `${w}px: no map shapes before the map is in view`,
      shapeReq.length === 0,
      shapeReq.join(" "),
    );
  }
  await p.evaluate(() => document.querySelector(".mapbox").scrollIntoView());
  await p.waitForSelector(".zmap path.zp.on"); // light shapes drawn (idle load, map in view)
  const zoomOf = () =>
    p.evaluate(() => {
      const svg = document.querySelector(".zmap");
      const [, , vw] = svg.getAttribute("viewBox").split(" ").map(Number);
      const px = svg.getBoundingClientRect().width;
      // same formula as lib/map/map-view.ts svgMapView: UNITS_PER_DEG 1000, cos(lat) for 77002
      const lngSpan = vw / (1000 * Math.cos((29.7543 * Math.PI) / 180));
      return Math.log2((360 * px) / (512 * lngSpan));
    });
  const z0 = await zoomOf();
  check(
    `${w}px first load: no detailed shapes (view zoom ${z0.toFixed(1)})`,
    detailReq.length === 0 &&
      (await p.getAttribute(".zmap", "data-detail")) === "0",
    JSON.stringify(detailReq),
  );
  const pathLen = () =>
    p.evaluate(
      () =>
        document
          .querySelector('.zmap path.zp.on[data-z="77002"]')
          ?.getAttribute("d").length ?? 0,
    );
  const before = await pathLen();
  // zoom in until past DETAIL_MIN_ZOOM (12); wait for each 250 ms animation to settle
  for (let i = 0; i < 8 && (await zoomOf()) < 11.3; i++) {
    const vb = await p.getAttribute(".zmap", "viewBox");
    await p.getByRole("button", { name: "Zoom in" }).click();
    await p.waitForFunction(
      (v) => document.querySelector(".zmap").getAttribute("viewBox") !== v,
      vb,
    );
    await p.waitForFunction(
      () =>
        new Promise((r) => {
          const get = () =>
            document.querySelector(".zmap").getAttribute("viewBox");
          const v = get();
          requestAnimationFrame(() =>
            requestAnimationFrame(() => r(get() === v)),
          );
        }),
    );
  }
  await p.waitForFunction(
    () => Number(document.querySelector(".zmap").dataset.detail) > 0,
    null,
    { timeout: 15000 },
  );
  const z1 = await zoomOf();
  const after = await pathLen();
  const kb =
    detailReq
      .filter(([u]) => u !== "index.json")
      .reduce((s, [, n]) => s + n, 0) / 1024;
  check(
    `${w}px zoomed in (zoom ${z1.toFixed(1)}): detailed shapes drawn`,
    after > before * 2,
    `77002 path ${before} → ${after} chars; files ${detailReq.map(([u]) => u).join(", ")} (${kb.toFixed(0)} KB raw)`,
  );
  await p.screenshot({
    path: `svg-detail-${w}.png`,
    clip: await p.locator(".mapbox").boundingBox(),
  });
  await p.close();
}
await b.close();
process.exit(ok ? 0 : 1);
