// ZIP code map: search, state, colors, toggles, map controls, side tabs, exports, share, edge inputs.
import { launch, BASE, log, issue, step, openPage, popoverCheck, dl, clip, shot } from "./pw.mjs";
import * as F from "./files.mjs";

const b = await launch();
const W = +(process.env.W ?? 1440), H = +(process.env.H ?? 900);
const { ctx, p } = await openPage(b, { w: W, h: H });
const tag = `zip-code-map-${W}x${H}-light`;
log(`\n===== ZIP MAP ${W}x${H} ${new Date().toISOString()}`);
const toTool = () => p.evaluate(() => { document.documentElement.style.scrollBehavior = "auto"; scrollTo(0, document.querySelector("[data-tool]").getBoundingClientRect().top + scrollY - 8); });
const side = async () => (await p.locator("#side-tab-details").innerText()).replace(/\s+/g, " ") + " | " + (await p.locator("#side-tab-list").innerText()).replace(/\s+/g, " ");
const card = async () => (await p.locator("#side-panel-details").innerText().catch(() => "")).replace(/\s+/g, " ").slice(0, 220);
const msg = () => p.evaluate(() => [...document.querySelectorAll("[data-tool] [role=alert], [data-tool] .err, [data-tool] [role=status]")].map((e) => e.innerText.trim()).filter(Boolean).join(" | ").slice(0, 200));
const search = async (q) => { await p.fill("#map-search", q); await p.press("#map-search", "Enter"); await p.waitForTimeout(2500); };

await step(p, "load", async () => { await p.goto(BASE + "zip-code-map/"); await p.waitForTimeout(2500); await toTool(); return await side(); });
await step(p, "ZIPs in view at US view", async () => { await p.click("#side-tab-list"); await p.waitForTimeout(300); return (await p.locator("#side-panel-list").innerText()).replace(/\s+/g, " ").slice(0, 200); });
for (const q of ["77083", "02108", "77252", "Harris County, TX", "Springfield", "Springfield, IL", "Portland", "Houston, TX", "00000", "1234", "abcde", "", "77002-1234"]) {
  await step(p, `search "${q}"`, async () => { await search(q); await shot(p, `${tag}-search-${q.replace(/[^a-z0-9]/gi, "_") || "empty"}-review`); return `${await side()} | msg: ${await msg()} | card: ${await card()}`; });
}
await step(p, "state select Rhode Island then Texas", async () => {
  await p.selectOption("#map-state", { label: "Rhode Island" }); await p.waitForTimeout(2500);
  const ri = await side();
  const t0 = Date.now(); await p.selectOption("#map-state", { label: "Texas" }); await p.waitForFunction(() => /\d{3,}/.test(document.querySelector("#side-tab-list")?.innerText ?? ""), null, { timeout: 30000 }).catch(() => {});
  return `${ri} → TX ${Date.now() - t0} ms ${await side()} search="${await p.inputValue("#map-search")}"`;
});
for (const c of ["population", "land", "county", "plain"]) await step(p, "color " + c, async () => { await p.check(`input[name="map-color"][value="${c}"]`, { force: true }); await p.waitForTimeout(1200); const k = await p.locator(".key-toggle").first().innerText(); const legend = (await p.locator(".mapkey, .map-key, [class*=key]").first().innerText().catch(() => "")).replace(/\s+/g, " ").slice(0, 120); if (c !== "plain") await shot(p, `${tag}-color-${c}-review`); return `${k} | ${legend}`; });
await step(p, "labels + PO toggles", async () => { const cb = p.locator('[data-tool] input[type="checkbox"]:not([data-png-legend]):not([data-col])'); const n = await cb.count(); const out = []; for (let i = 0; i < Math.min(n, 2); i++) { const lbl = await cb.nth(i).evaluate((e) => e.closest("label")?.innerText.trim()); await cb.nth(i).click({ force: true }); await p.waitForTimeout(600); out.push(`${lbl}:${await cb.nth(i).isChecked()}`); await cb.nth(i).click({ force: true }); } return out.join(" "); });
await step(p, "help popovers", async () => { const qs = p.locator("[data-tool] .help-q:visible"); const n = await qs.count(); const out = []; for (let i = 0; i < n; i++) { const r = await popoverCheck(p, qs.nth(i)); out.push(JSON.stringify(r)); if (!r.open || !r.inside || r.gap > 40) issue(`zip map "?" #${i} ${JSON.stringify(r)}`), await shot(p, `${tag}-help-pop-${i}`); await p.keyboard.press("Escape"); } return `${n}: ${out.join(" ")}`; });
await step(p, "map buttons", async () => { for (const l of ["Zoom in", "Zoom in", "Zoom out", "Show the whole area"]) { await p.click(`button[aria-label="${l}"]`); await p.waitForTimeout(500); } const k = p.locator(".key-toggle").first(); await k.click(); const a = await k.getAttribute("aria-expanded"); await k.click(); return "key " + a + "→" + (await k.getAttribute("aria-expanded")); });
await step(p, "map click a ZIP (Houston)", async () => { await search("77002"); const box = await p.locator(".mapbox").boundingBox(); await p.mouse.move(box.x + box.width * 0.55, box.y + box.height * 0.5); await p.waitForTimeout(600); const tip = await p.locator(".map-tip, .tooltip, [role=tooltip]").first().innerText().catch(() => "(no tooltip)"); await p.mouse.click(box.x + box.width * 0.55, box.y + box.height * 0.5); await p.waitForTimeout(1500); return `tip: ${tip.replace(/\s+/g, " ").slice(0, 80)} → ${await side()} search="${await p.inputValue("#map-search")}"`; });
await step(p, "neighbor chip click", async () => { const c = p.locator("#side-panel-details button[data-zip]").first(); const z = await c.getAttribute("data-zip"); await c.click(); await p.waitForTimeout(2000); return `${z} → ${await p.inputValue("#map-search")} ${await side()}`; });
await step(p, "detail copy button", async () => { await p.locator('#side-panel-details button:has-text("Copy")').first().click(); await p.waitForTimeout(400); return `clip "${await clip(p)}"`; });
await step(p, "detail links", async () => { return (await p.locator("#side-panel-details a").evaluateAll((as) => as.map((a) => `${a.innerText.trim().replace(/\s+/g, " ")} → ${a.getAttribute("href")}`))).join(" ; "); });
await step(p, "full screen", async () => { const f = p.locator("[data-fullscreen]").first(); await f.click(); await p.waitForTimeout(800); const on = await p.evaluate(() => !!document.fullscreenElement); await shot(p, `${tag}-fullscreen-review`); await f.click(); await p.waitForTimeout(800); return `on=${on} off=${!(await p.evaluate(() => !!document.fullscreenElement))}`; });
await step(p, "street map", async () => { const s = p.locator("[data-street]").first(); await s.click(); await p.waitForSelector(".maplibregl-canvas", { timeout: 30000 }); await p.waitForTimeout(4000); await shot(p, `${tag}-street-review`); for (const l of ["Zoom in", "Zoom out", "Show the whole area"]) { await p.click(`button[aria-label="${l}"]`); await p.waitForTimeout(600); } await s.click(); await p.waitForTimeout(800); return await s.getAttribute("data-street"); }, 60000);
await step(p, "panels hide/show", async () => { const y0 = await p.evaluate(() => scrollY); await p.click('button[aria-label="Hide controls"]'); await p.click('button[aria-label="Hide details"]'); await p.waitForTimeout(800); await shot(p, `${tag}-panels-closed-review`); const y1 = await p.evaluate(() => scrollY); await p.click(".split-left .split-show"); await p.click(".split-right .split-show"); await p.waitForTimeout(800); return `scroll ${y0}→${y1}`; });
// List + exports (New England: leading zeros)
await step(p, "list tab + sort", async () => {
  await p.selectOption("#map-state", { label: "Rhode Island" }); await p.waitForTimeout(3000);
  await p.click("#side-tab-list"); await p.waitForTimeout(400);
  const out = [];
  for (const h of ["ZIP", "CITY", "POPULATION"]) for (let k = 0; k < 2; k++) {
    await p.locator(`#side-panel-list thead button:has-text("${h}")`).click(); await p.waitForTimeout(300);
    const col = { ZIP: 1, CITY: 2, POPULATION: 3 }[h];
    const v = (await p.locator(`#side-panel-list tbody tr td:nth-child(${col})`).allInnerTexts()).slice(0, 25).map((x) => (h === "CITY" ? x.toLowerCase() : parseFloat(x.replace(/,/g, "")) || 0));
    const asc = v.every((x, i) => !i || v[i - 1] <= x), desc = v.every((x, i) => !i || v[i - 1] >= x);
    out.push(`${h}${k}:${asc ? "asc" : desc ? "desc" : "UNSORTED"}`);
  }
  return `${await side()} ${out.join(" ")}`;
});
await step(p, "list row click → details", async () => { const r = p.locator("#side-panel-list tbody tr").first(); await r.locator("button, a, td").first().click(); await p.waitForTimeout(1500); return `${await side()} search="${await p.inputValue("#map-search")}"`; });
await p.click("#side-tab-list").catch(() => {});
const ex = (k) => p.locator(`[data-tool] [data-export="${k}"]:visible`).first();
await step(p, "Excel", async () => { const f = await dl(p, () => ex("xlsx").click()); const r = F.excel(f.path); if (r.numericZips || !r.leadingZero) issue(`zip map Excel ZIPs ${JSON.stringify(r)}`); return f.name + " " + JSON.stringify(r); });
await step(p, "CSV", async () => { const f = await dl(p, () => ex("csv").click()); return f.name + " " + JSON.stringify(F.csv(f.path)); });
for (const k of ["copy", "google-ads", "meta-ads"]) await step(p, "copy " + k, async () => { await ex(k).click(); await p.waitForTimeout(500); const t = await clip(p); return `${t.length} chars: ${t.slice(0, 60).replace(/\n/g, "⏎")}`; });
await step(p, "KML", async () => { const f = await dl(p, () => ex("kml").click()); return f.name + " " + JSON.stringify(F.kml(f.path)); });
await step(p, "GeoJSON", async () => { const f = await dl(p, () => ex("geojson").click()); return f.name + " " + JSON.stringify(F.geojson(f.path)); });
for (const size of ["screen", "letter-p", "letter-l", "a4-p"]) await step(p, "PNG " + size, async () => {
  const r = await popoverCheck(p, ex("png"));
  if (!r.inside) issue(`zip map PNG popover ${JSON.stringify(r)}`), await shot(p, `${tag}-png-pop`);
  await p.check(`.png-pop:popover-open input[value="${size}"]`, { force: true });
  if (size === "letter-p") await p.fill(".png-pop:popover-open [data-png-title]", "Rhode Island ZIP codes");
  const f = await dl(p, () => p.click(".png-pop:popover-open [data-png-download]"));
  return f.name + " " + JSON.stringify(F.png(f.path));
}, 60000);
await step(p, "share link (state) → new tab", async () => {
  await ex("share").click(); await p.waitForTimeout(500); const url = await clip(p);
  const p2 = await ctx.newPage(); await p2.goto(url); await p2.waitForTimeout(4000);
  const got = { state: await p2.locator("#map-state").evaluate((s) => s.options[s.selectedIndex].text), list: (await p2.locator("#side-tab-list").innerText()).replace(/\s+/g, " ") };
  await p2.close();
  return `${url} → ${JSON.stringify(got)} (want ${await side()})`;
});
await step(p, "share link (ZIP) → new tab", async () => {
  await search("02903"); await p.check('input[name="map-color"][value="population"]', { force: true }); await p.waitForTimeout(800);
  await ex("share").click(); await p.waitForTimeout(500); const url = await clip(p);
  const p2 = await ctx.newPage(); await p2.goto(url); await p2.waitForTimeout(4000);
  const got = { q: await p2.inputValue("#map-search"), color: await p2.evaluate(() => document.querySelector('input[name="map-color"]:checked')?.value), side: (await p2.locator("#side-tab-details").getAttribute("aria-selected")) };
  await p2.close();
  if (got.q !== "02903" || got.color !== "population") issue(`zip map share link state lost: ${url} → ${JSON.stringify(got)}`);
  return `${url} → ${JSON.stringify(got)}`;
});
await step(p, "FAQ", async () => { const s = p.locator("main summary"); const n = await s.count(); for (let i = 0; i < n; i++) await s.nth(i).click(); return `${n} → open ${await p.locator("main details[open]").count()}`; });
log(`console errors total: ${p.errs.length}, net fails: ${p.fails.length}`);
await b.close();
