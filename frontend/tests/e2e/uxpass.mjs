// UX pass (SR 2026-12-06): stats bar on all 4 tools, county details fit
// without panel scroll, share bars, Map PNG options (sizes, title, key, all
// bulk points), numbered markers + groups, line-number gutters, table
// columns, map fit after bulk and panel changes. Screenshots of each.
import { writeFile } from "node:fs/promises";
import {
  BASE,
  browser,
  check,
  failCount,
  open,
  settled,
  streetOn,
  toTool,
} from "./helpers.mjs";

const POP = ".png-pop:popover-open";
const labels = (p, scope) =>
  p.$$eval(`${scope} .totals dt`, (els) =>
    // The label text only: drop the "?" button and its tip text.
    els
      .map((e) => {
        const c = e.cloneNode(true);
        c.querySelectorAll(".help-q, .help-pop").forEach((x) => x.remove());
        return c.textContent.trim();
      })
      .join(","),
  );
/** The stats bar sits right above the map. */
/** Stats bar right above the map, as wide as map + right panel (like radius), values on one line. */
const barAboveMap = (p, scope) =>
  p.$eval(scope, (root) => {
    const bar = root.querySelector(".totals").getBoundingClientRect();
    const map = root.querySelector(".mapbox").getBoundingClientRect();
    const right = root.querySelector(".split-right").getBoundingClientRect();
    const oneLine = [...root.querySelectorAll(".totals dd > .val")].every(
      (v) =>
        v.getBoundingClientRect().height <=
        parseFloat(getComputedStyle(v).lineHeight) + 1,
    );
    return (
      Math.abs(bar.bottom - map.top) < 2 &&
      Math.abs(bar.left - map.left) < 2 &&
      Math.abs(bar.right - right.right) < 2 &&
      oneLine
    );
  });

/** Open the PNG popover of `scope`, set the options, download; px + KB. */
async function png(p, scope, { size = "screen", title = "", legend = true }) {
  await p.click(`${scope} [data-export="png"]`);
  await p.waitForSelector(POP);
  await p.check(`${POP} input[value="${size}"]`);
  await p.fill(`${POP} [data-png-title]`, title);
  await p.setChecked(`${POP} [data-png-legend]`, legend);
  const [dl] = await Promise.all([
    p.waitForEvent("download"),
    p.click(`${POP} [data-png-download]`),
  ]);
  const buf = await (
    await import("node:fs/promises")
  ).readFile(await dl.path());
  return {
    buf,
    w: buf.readUInt32BE(16),
    h: buf.readUInt32BE(20),
    kb: Math.round(buf.length / 1024),
  };
}

/** Every marker / pin of the SVG map inside the map box. */
const allInside = (p) =>
  p.$eval(".zmap", (svg) => {
    const box = svg.getBoundingClientRect();
    return [...svg.querySelectorAll(".lmark rect, .pin-lbl")].every((e) => {
      const r = e.getBoundingClientRect();
      return (
        r.left >= box.left - 1 &&
        r.right <= box.right + 1 &&
        r.top >= box.top - 1 &&
        r.bottom <= box.bottom + 1
      );
    });
  });

const { p } = await open();

// 1. Stats bar on all 4 tools, same component and place.
await p.goto(BASE);
await p.waitForSelector("#tool .totals");
check(
  "radius: stats bar kept",
  (await labels(p, "#tool")).startsWith("ZIP codes,Cities,Counties,States"),
);
await p.goto(`${BASE}zip-code-map/#zip=77002`);
await p.waitForSelector(".zcard");
check(
  "ZIP map stats: ZIP code, County, Population, Land area",
  (await labels(p, ".maptool")) === "ZIP code,County,Population,Land area",
  await labels(p, ".maptool"),
);
check("ZIP map: bar above the map", await barAboveMap(p, ".maptool"));
await p.locator(".maptool").screenshot({ path: "ux-stats-zipmap.png" });
check(
  "ZIP map stats: 77002 · Houston",
  /77002 · Houston/.test(
    await p.textContent('.maptool [data-stat="ZIP code"]'),
  ),
);
await p.goto(`${BASE}zip-code-distance/`);
await p.waitForSelector('.disttool .resultbox[data-status="ready"]');
check(
  "distance stats: Miles, Kilometers, Direction, From → To",
  (await labels(p, ".disttool")) === "Miles,Kilometers,Direction,From → To",
  await labels(p, ".disttool"),
);
check("distance: bar above the map", await barAboveMap(p, ".disttool"));
await p.goto(`${BASE}county-by-zip-code/?zip=77447`);
await p.waitForSelector('.countybox[data-zip="77447"][data-status="ready"]');
check(
  "county stats: County, FIPS, ZIP code, Split",
  (await labels(p, ".countytool")) === "County,FIPS,ZIP code,Split",
  await labels(p, ".countytool"),
);
check(
  "county: bar above map + right panel, values one line",
  await barAboveMap(p, ".countytool"),
);
check(
  "county stats: full text on hover (title)",
  (await p.getAttribute('[data-stat="County"] .val', "title")) ===
    "Harris County, TX",
);
await p.locator(".countytool").screenshot({ path: "ux-stats-county.png" });
check(
  "county stats: split yes · 3 counties",
  /Yes · 3 counties/.test(await p.textContent('[data-stat="Split"]')),
);

// 1. County details: no panel scroll at 1280 / 1440 for 1–3 counties.
for (const width of [1280, 1440]) {
  await p.setViewportSize({ width, height: 1000 });
  for (const zip of ["77083", "77447", "77336", "90007", "07410", "33133"]) {
    await p.goto(`${BASE}county-by-zip-code/?zip=${zip}`);
    await p.waitForSelector(
      `.countybox[data-zip="${zip}"][data-status="ready"]`,
    );
    await toTool(p);
    await p.waitForTimeout(500);
    const fit = await p.$eval("#cside-panel-details", (el) => ({
      panel: el.scrollHeight <= el.clientHeight + 1,
      bar: el.querySelector(".exports").getBoundingClientRect().height < 50,
      links: el.querySelector(".dact-row").getBoundingClientRect().height < 50,
    }));
    check(
      `county ${zip} @${width}: no panel scroll, links + export bar on one row`,
      fit.panel && fit.bar && fit.links,
      JSON.stringify(fit),
    );
    if (zip === "77447")
      await p.locator(".countytool").screenshot({
        path: `ux-county-77447-${width}.png`,
      });
  }
}

// 2. Share bars: rounded track and fill, fill grows from 0 (CSS only).
await p.goto(`${BASE}county-by-zip-code/?zip=77447`);
await p.waitForSelector('.countybox[data-zip="77447"][data-status="ready"]');
const bars = await p.$$eval(".share-box svg", (svgs) =>
  svgs.map((s) => {
    const [track, fill] = s.querySelectorAll("rect");
    const cs = getComputedStyle(fill);
    return {
      same: track.getAttribute("rx") === fill.getAttribute("rx"),
      clip: getComputedStyle(s).overflow === "hidden",
      anim:
        /width/.test(cs.transitionProperty) && cs.transitionDuration === "0.4s",
    };
  }),
);
check(
  "share bars: same rounded ends, clipped, 400ms width transition",
  bars.length >= 3 && bars.every((b) => b.same && b.clip && b.anim),
  JSON.stringify(bars[0]),
);
await toTool(p);
await p.locator(".share-box").first().screenshot({ path: "ux-share-bars.png" });
{
  const { p: rm, ctx } = await open({ reducedMotion: "reduce" });
  await rm.goto(`${BASE}county-by-zip-code/?zip=77447`);
  await rm.waitForSelector(".share-fill");
  check(
    "share bars: no animation with reduced motion",
    parseFloat(
      await rm.$eval(
        ".share-fill",
        (e) => getComputedStyle(e).transitionDuration,
      ),
    ) < 0.001,
  );
  await ctx.close();
}

// 4. PNG options popover + every size on the distance bulk map.
await p.setViewportSize({ width: 1440, height: 1000 });
await p.goto(`${BASE}zip-code-distance/#bulk`);
await p.waitForSelector('.bulk-out[data-status="ready"]');
await toTool(p);
await settled(p, ".zmap");
check("distance bulk: map shows every marker", await allInside(p));
await p.click('.disttool [data-export="png"]');
await p.waitForSelector(POP);
const popIn = await p.$eval(POP, (e) => {
  const r = e.getBoundingClientRect();
  return (
    r.top >= 0 &&
    r.left >= 0 &&
    r.bottom <= innerHeight &&
    r.right <= innerWidth
  );
});
check("PNG popover opens fully on screen", popIn);
check(
  "PNG popover: 4 sizes, title, key checkbox",
  (await p.$$(`${POP} input[type="radio"]`)).length === 4 &&
    !!(await p.$(`${POP} [data-png-title]`)) &&
    !!(await p.$(`${POP} [data-png-legend]`)),
);
await p.screenshot({ path: "ux-png-popover.png" });
await p.keyboard.press("Escape");
check("Esc closes the popover", !(await p.$(POP)));

const sizes = {
  screen: null,
  "letter-p": [1275, 1650],
  "letter-l": [1650, 1275],
  "a4-p": [1240, 1754],
};
const report = [];
for (const [size, px] of Object.entries(sizes)) {
  const r = await png(p, ".disttool", { size, title: "Houston distances" });
  await writeFile(`ux-png-distance-${size}.png`, r.buf);
  report.push(`${size} ${r.w}×${r.h} ${r.kb} KB`);
  check(
    `PNG ${size}: ${px ? px.join("×") : "2× map"}, under 1.5 MB`,
    (px ? r.w === px[0] && r.h === px[1] : r.w > 1000) && r.kb < 1536,
    `${r.w}×${r.h}, ${r.kb} KB`,
  );
}
console.log(`PNG sizes: ${report.join(" | ")}`);
check(
  "PNG done: map back to its own view (no picture labels left)",
  !(await p.$(".zmap .pic-lbls")),
);
const plain = await png(p, ".disttool", { legend: false });
const keyed = await png(p, ".disttool", { legend: true });
check(
  "PNG: map key on / off changes the picture",
  !plain.buf.equals(keyed.buf),
);

// 5. Markers: "n · ZIP", groups split when zoomed in, From pin label.
await p.waitForSelector(".zmap .lmarks");
const marks0 = Number(await p.getAttribute(".zmap .lmarks", "data-markers"));
check(
  "single markers read “n · ZIP”",
  (await p.textContent('.zmap .lmark[data-line="3"] text')) === "3 · 02108",
);
check(
  "Houston lines joined in one group at the US view",
  (await p.$$(".zmap .lmark.grp")).length >= 1 && marks0 < 5,
  `${marks0} markers`,
);
check(
  "From pin shows its ZIP",
  (
    await p.$$eval(".zmap .pin-lbl", (els) => els.map((e) => e.textContent))
  ).includes("77002"),
);
// Houston suburbs ~40 km apart: one group zoomed out, apart when zoomed in.
await p.fill(
  "#bulk-lines",
  ["77494", "77385", "77521", "77573"].map((z) => `77002, ${z}`).join("\n"),
);
await p.click('button:has-text("Calculate all")');
await p.waitForFunction(
  () => document.querySelector(".bulk-out")?.dataset.rows === "4",
);
await settled(p, ".zmap");
const singlesAt = async () =>
  Number(await p.getAttribute(".zmap .lmarks", "data-singles"));
const fitted = await singlesAt();
for (let i = 0; i < 8; i++) await p.click('button[aria-label="Zoom out"]');
await settled(p, ".zmap");
const out = await singlesAt();
check(
  "zoomed out: no single markers left, all 4 lines in groups",
  out === 0 &&
    (await p.$$eval(".zmap .lmark.grp text", (e) =>
      e.map((x) => x.textContent).join("|"),
    )) === "1, 4|2–3",
  await p.$$eval(".zmap .lmark text", (e) =>
    e.map((x) => x.textContent).join("|"),
  ),
);
await p.locator(".disttool").screenshot({ path: "ux-distance-groups.png" });
for (let i = 0; i < 8; i++) await p.click('button[aria-label="Zoom in"]');
await settled(p, ".zmap");
check(
  "zoomed in again: the group splits into 4 single markers",
  fitted === 4 && (await singlesAt()) === 4,
  `${fitted} → ${out} → ${await singlesAt()}`,
);
await p
  .locator(".disttool")
  .screenshot({ path: "ux-distance-bulk-zoomed.png" });

// 7. Map fit after a panel change: every point stays on the map.
await p.click('button[aria-label="Hide inputs"]');
await p.waitForSelector('.disttool[data-left="closed"]');
await settled(p, ".zmap");
await p.click(".split-left .split-show");
await p.waitForSelector('.disttool[data-left="open"]');
await p.fill(
  "#bulk-lines",
  [
    "77002, 10001",
    "77002, 90001",
    "77002, 98101",
    "77002, 33101",
    "77002, 77005",
  ].join("\n"),
);
await p.click('button:has-text("Calculate all")');
await p.waitForFunction(
  () => document.querySelector(".bulk-out")?.dataset.rows === "5",
);
await settled(p, ".zmap");
check("new bulk result: map fits all lines", await allInside(p));
await p.click('button[aria-label="Hide result"]');
await p.waitForSelector('.disttool[data-right="closed"]');
await settled(p, ".zmap");
check("right panel hidden: still all lines", await allInside(p));
await p.click(".split-right .split-show");
await p.waitForSelector('.disttool[data-right="open"]');
await settled(p, ".zmap");
check("right panel back: still all lines", await allInside(p));
await p.locator(".disttool").screenshot({ path: "ux-distance-bulk-map.png" });
const allPts = await png(p, ".disttool", {});
await writeFile("ux-png-distance-bulk.png", allPts.buf);

// 7. Distance table: default columns, Columns menu, no wider panel.
const heads = () =>
  p.$$eval(".bulk-out thead th", (els) =>
    els.map((e) => e.textContent.trim()).join(","),
  );
check(
  "distance table default: Line, To, Mi, Direction",
  (await heads()) === "Line,To,Mi,Direction",
  await heads(),
);
const sideW = await p.$eval(".disttool .side", (e) => e.clientWidth);
await p.click(".bulk-out .cols-menu > button");
for (const c of ["from", "city", "km"])
  await p.check(`.bulk-out [data-col="${c}"]`);
await p.locator(".disttool .side").screenshot({ path: "ux-columns-menu.png" });
check(
  "all columns on: Line, From, To, City, Mi, Km, Direction; panel not wider",
  (await heads()) === "Line,From,To,City,Mi,Km,Direction" &&
    (await p.$eval(".disttool .side", (e) => e.clientWidth)) === sideW,
  await heads(),
);
for (const c of ["from", "city", "km"])
  await p.uncheck(`.bulk-out [data-col="${c}"]`);
await p.click(".bulk-out .cols-menu > button");
check(
  "export note: all columns",
  /all columns/.test(await p.textContent(".disttool .exports-note")),
);

// 6. Line numbers in every bulk textarea, scrolling with the text.
async function gutter(sel, shot) {
  const lines = Array.from(
    { length: 40 },
    (_, i) => `770${String(i).padStart(2, "0")}`,
  );
  await p.fill(sel, lines.join("\n"));
  const n = await p.$$eval(
    `.numta:has(${sel}) .numta-gutter span`,
    (e) => e.length,
  );
  await p.$eval(sel, (e) => (e.scrollTop = 200));
  await p.waitForTimeout(100);
  const synced = await p.$eval(
    `.numta:has(${sel})`,
    (box) =>
      box.querySelector(".numta-gutter").scrollTop ===
      box.querySelector("textarea").scrollTop,
  );
  check(`${sel}: 40 line numbers, scroll in step`, n === 40 && synced, `${n}`);
  // Gutter inside the box: same top / bottom as the textarea, also resized.
  const inside = () =>
    p.$eval(`.numta:has(${sel})`, (box) => {
      const b = box.getBoundingClientRect();
      const g = box.querySelector(".numta-gutter").getBoundingClientRect();
      const t = box.querySelector("textarea").getBoundingClientRect();
      return (
        g.top >= b.top - 0.5 &&
        g.bottom <= b.bottom + 0.5 &&
        Math.abs(g.height - t.height) < 1 &&
        getComputedStyle(box).overflow === "hidden"
      );
    });
  const before = await inside();
  await p.$eval(sel, (e) => (e.style.height = "320px")); // like a drag resize
  const resized = await inside();
  await p.$eval(sel, (e) => (e.style.height = ""));
  check(`${sel}: gutter inside the box, also after resize`, before && resized);
  if (shot) {
    await p.$eval(sel, (e) => (e.scrollTop = 0));
    await p.locator(`.numta:has(${sel})`).screenshot({ path: shot });
  }
}
await gutter("#bulk-lines", "ux-textarea-lines.png");
await p.goto(`${BASE}county-by-zip-code/#bulk`);
await p.waitForSelector('.bulk-out[data-status="ready"]');
await toTool(p);
await settled(p, ".zmap");
const county = await png(p, ".countytool", {
  size: "letter-l",
  title: "County lookup",
});
await writeFile("ux-png-county-bulk.png", county.buf);
check(
  "county bulk PNG: letter landscape",
  county.w === 1650 && county.h === 1275,
);
await gutter("#county-bulk");
await p.goto(BASE);
await p.click("#pane-tab-paste");
await gutter("#paste-in");

// 4. PNG on the other two tools.
await p.goto(`${BASE}zip-code-map/#zip=77002`);
await p.waitForSelector(".zcard");
await p.click("#side-tab-list");
const zm = await png(p, "#side-panel-list", { size: "a4-p" });
await writeFile("ux-png-zipmap-a4.png", zm.buf);
check("ZIP map PNG: A4 portrait", zm.w === 1240 && zm.h === 1754);
await p.goto(BASE);
await p.waitForSelector("#tool .exports-box");
const rad = await png(p, "#tool", {
  size: "letter-p",
  title: "10 miles around 77002",
});
await writeFile("ux-png-radius-letter.png", rad.buf);
check("radius PNG: letter portrait", rad.w === 1275 && rad.h === 1650);

// 5. Street map: the same groups from MapLibre clustering (picture check).
await p.goto(`${BASE}zip-code-distance/#bulk`);
await p.waitForSelector('.bulk-out[data-status="ready"]');
await toTool(p);
await streetOn(p);
await settled(p, ".street-map");
await p.waitForTimeout(1500);
await p.locator(".disttool").screenshot({ path: "ux-street-groups.png" });

check("no console errors", p.errors.length === 0, p.errors.join(" | "));
await browser.close();
process.exit(failCount() ? 1 : 0);
