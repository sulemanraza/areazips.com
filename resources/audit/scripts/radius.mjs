// Radius tool (home): every control, exports, share link, paste list, near me, edge inputs.
import { launch, BASE, OUT, log, issue, step, openPage, popoverCheck, dl, clip, shot } from "./pw.mjs";
import * as F from "./files.mjs";

const b = await launch();
const W = +(process.env.W ?? 1440), H = +(process.env.H ?? 900);
const { ctx, p } = await openPage(b, { w: W, h: H, geo: { latitude: 42.3587, longitude: -71.0568 } });
log(`\n===== RADIUS ${W}x${H} ${new Date().toISOString()}`);
const ready = () => p.waitForSelector('.results[data-status="ready"]', { timeout: 30000 });
const stats = async () => (await p.locator("[data-tool] .totals").first().innerText().catch(() => "")).replace(/\s+/g, " ").slice(0, 160);
const tabs = async () => (await p.locator("#ztype-tab-area").innerText()).replace(/\s+/g, " ") + " | " + (await p.locator("#ztype-tab-po").innerText()).replace(/\s+/g, " ");
const toTool = () => p.evaluate(() => { document.documentElement.style.scrollBehavior = "auto"; scrollTo(0, document.querySelector("[data-tool]").getBoundingClientRect().top + scrollY - 8); });
const setCenter = async (v, i = 0) => { await p.fill(`#center-${i}`, v); await p.press(`#center-${i}`, "Enter"); await p.waitForTimeout(1200); await ready(); };

await step(p, "load", async () => { await p.goto(BASE); await ready(); await toTool(); return await tabs(); });
await step(p, "center 02108 (Boston)", async () => { await setCenter("02108"); return await tabs(); });
await step(p, "rings 3 + slider + number", async () => {
  await p.check('input[name="ring-count"][value="3"]', { force: true });
  await p.waitForTimeout(400);
  const n = await p.locator('input[type="range"]').count();
  await p.locator('input[aria-label="Ring 1 radius in miles"]').fill("3"); await p.keyboard.press("Tab");
  const s = p.locator('input[aria-label="Ring 2 radius slider"]');
  await s.focus(); for (let i = 0; i < 5; i++) await p.keyboard.press("ArrowRight");
  await p.waitForTimeout(800); await ready();
  return `${n} sliders; ` + (await tabs());
});
await step(p, "unit km", async () => { await p.check('input[name="unit"][value="km"]', { force: true }); await p.waitForTimeout(800); return (await p.locator('input[aria-label^="Ring 1 radius in"]').getAttribute("aria-label")) + " " + (await tabs()); });
for (const m of ["any", "entire", "center"]) await step(p, "mode " + m, async () => { await p.check(`input[name="mode"][value="${m}"]`, { force: true }); await p.waitForTimeout(1500); await ready(); return await tabs(); });
await step(p, "state filter", async () => { const o = await p.locator("#state-filter option").allInnerTexts(); await p.selectOption("#state-filter", { index: 1 }); await p.waitForTimeout(800); const t = await tabs(); await p.selectOption("#state-filter", { index: 0 }); return o.join("/") + " → " + t; });
await step(p, "add center (Cambridge 02139)", async () => { await p.click('button:has-text("Add another center")'); await p.waitForTimeout(300); await setCenter("02139", 1); return await tabs(); });
await step(p, "use my location (mock Boston)", async () => { await p.locator('button[aria-label="Use my location"]').first().click(); await p.waitForTimeout(2000); return await p.inputValue("#center-0"); });
await shot(p, "home-1440x900-light-multicenter-review");
await step(p, "PO Box tab", async () => { await p.click("#ztype-tab-po"); await p.waitForTimeout(300); const rows = await p.locator("#ztype-panel-po tbody tr").count(); await p.click("#ztype-tab-area"); return rows + " PO rows"; });
await step(p, "exclude one row + include-all", async () => {
  const before = await stats();
  await p.locator('#ztype-panel-area tbody input[type="checkbox"]').first().uncheck();
  await p.waitForTimeout(400); const mid = await stats();
  await p.locator('#ztype-panel-area thead input[type="checkbox"]').uncheck(); await p.waitForTimeout(300);
  const none = await stats();
  await p.locator('#ztype-panel-area thead input[type="checkbox"]').check();
  return `${before} → ${mid} → ${none}`;
});
await step(p, "table sort (each header twice)", async () => {
  const out = [];
  for (const h of ["ZIP", "Miles", "City", "County", "State"]) {
    const btn = p.locator(`#ztype-panel-area thead button[aria-label="${h}"]`);
    for (let k = 0; k < 2; k++) {
      await btn.click(); await p.waitForTimeout(250);
      const col = { ZIP: 2, Miles: 3, City: 4, County: 5, State: 6 }[h];
      const vals = await p.locator(`#ztype-panel-area tbody tr td:nth-child(${col})`).allInnerTexts();
      const num = h === "Miles" || h === "ZIP";
      const v = vals.slice(0, 30).map((x) => (num ? parseFloat(x) : x.toLowerCase()));
      const asc = v.every((x, i) => i === 0 || v[i - 1] <= x), desc = v.every((x, i) => i === 0 || v[i - 1] >= x);
      out.push(`${h}${k}:${asc ? "asc" : desc ? "desc" : "UNSORTED"}`);
      const sortAttr = await btn.evaluate((e) => e.closest("th")?.getAttribute("aria-sort"));
      if (!asc && !desc) issue(`radius table sort ${h} click ${k + 1}: not sorted (${v.slice(0, 5)})`);
      out.push(sortAttr ?? "no-aria-sort");
    }
  }
  return out.join(" ");
});
await step(p, "help popovers", async () => {
  const out = [];
  const qs = p.locator("[data-tool] .help-q:visible");
  const n = await qs.count();
  for (let i = 0; i < n; i++) {
    const r = await popoverCheck(p, qs.nth(i));
    out.push(JSON.stringify(r));
    if (!r.open || !r.inside || r.gap > 40) issue(`radius "?" #${i} placement ${JSON.stringify(r)}`), await shot(p, `home-${W}x${H}-light-help-pop-${i}`);
    await p.keyboard.press("Escape");
  }
  return n + " visible: " + out.join(" ");
});
// Map controls
await step(p, "map zoom in/out/fit", async () => { for (const l of ["Zoom in", "Zoom in", "Zoom out", "Fit map to results"]) { await p.click(`button[aria-label="${l}"]`); await p.waitForTimeout(400); } return "ok"; });
await step(p, "move center toggle", async () => { const bt = p.locator('button[aria-label^="Move center"]'); await bt.click(); const a = await bt.getAttribute("aria-pressed"); const box = await p.locator(".mapbox").boundingBox(); await p.mouse.click(box.x + box.width * 0.6, box.y + box.height * 0.4); await p.waitForTimeout(1500); return `pressed=${a} → center ${await p.inputValue("#center-0")}`; });
await step(p, "map key toggle", async () => { const k = p.locator(".key-toggle").first(); await k.click(); const a = await k.getAttribute("aria-expanded"); await k.click(); return `${a} → ${await k.getAttribute("aria-expanded")}`; });
await step(p, "full screen on/off", async () => {
  const f = p.locator('button[aria-label="Full screen"], button[data-fullscreen]').first();
  await f.click(); await p.waitForTimeout(800);
  const st = await p.evaluate(() => ({ fs: !!document.fullscreenElement, attr: document.querySelector("[data-fullscreen]")?.dataset.fullscreen }));
  await shot(p, `home-${W}x${H}-light-fullscreen-review`);
  await p.keyboard.press("Escape"); await p.waitForTimeout(800);
  const esc = await p.evaluate(() => !!document.fullscreenElement);
  if (esc) await f.click(), await p.waitForTimeout(800);
  const after = await p.evaluate(() => ({ fs: !!document.fullscreenElement, y: scrollY }));
  return JSON.stringify(st) + ` → esc still fs=${esc} → ` + JSON.stringify(after);
});
await step(p, "street map on/off", async () => {
  const s = p.locator("[data-street]").first();
  await s.click();
  await p.waitForSelector(".maplibregl-canvas", { timeout: 30000 });
  await p.waitForTimeout(4000);
  await shot(p, `home-${W}x${H}-light-street-review`);
  for (const l of ["Zoom in", "Zoom out", "Fit map to results"]) { await p.click(`button[aria-label="${l}"]`); await p.waitForTimeout(500); }
  await s.click(); await p.waitForTimeout(800);
  return await s.getAttribute("data-street");
}, 60000);
await step(p, "panel collapse left/right + reopen", async () => {
  const y0 = await p.evaluate(() => scrollY);
  await p.click('button[aria-label="Hide controls"]'); await p.click('button[aria-label="Hide results"]'); await p.waitForTimeout(700);
  await shot(p, `home-${W}x${H}-light-panels-closed-review`);
  const y1 = await p.evaluate(() => scrollY);
  await p.click(".split-left .split-show"); await p.click(".split-right .split-show"); await p.waitForTimeout(700);
  if (Math.abs(y1 - y0) > 2) issue(`radius: closing panels moved the page ${y0}→${y1}`);
  return `scroll ${y0}→${y1}`;
});
// Exports (Boston: leading zeros)
await step(p, "reset to 02108 10 mi", async () => { await p.check('input[name="unit"][value="mi"]', { force: true }); await p.check('input[name="ring-count"][value="1"]', { force: true }); for (let i = 3; i >= 1; i--) { const rm = p.locator(`button[aria-label^="Remove center"]`); if (await rm.count()) await rm.first().click(); } await setCenter("02108"); await p.locator('input[aria-label="Ring 1 radius in miles"]').fill("10"); await p.keyboard.press("Tab"); await p.waitForTimeout(1200); await ready(); return await tabs(); });
const ex = (k) => p.locator(`[data-tool] [data-export="${k}"]`).first();
await step(p, "Excel", async () => { const f = await dl(p, () => ex("xlsx").click()); const r = F.excel(f.path); if (r.numericZips || !r.leadingZero) issue(`radius Excel ZIPs: ${JSON.stringify(r)}`); return f.name + " " + JSON.stringify(r); });
await step(p, "CSV", async () => { const f = await dl(p, () => ex("csv").click()); return f.name + " " + JSON.stringify(F.csv(f.path)); });
for (const k of ["comma", "lines", "google-ads", "meta-ads"]) await step(p, "copy " + k, async () => { await ex(k).click(); await p.waitForTimeout(500); const t = await clip(p); const toast = await p.locator(".toast, [role=status]").allInnerTexts().catch(() => []); return `${t.length} chars: ${t.slice(0, 60).replace(/\n/g, "⏎")} | toast: ${toast.join(" ").slice(0, 80)}`; });
await step(p, "KML", async () => { const f = await dl(p, () => ex("kml").click()); return f.name + " " + JSON.stringify(F.kml(f.path)); });
await step(p, "GeoJSON", async () => { const f = await dl(p, () => ex("geojson").click()); return f.name + " " + JSON.stringify(F.geojson(f.path)); });
for (const size of ["screen", "letter-p", "letter-l", "a4-p"]) await step(p, "PNG " + size, async () => {
  const r = await popoverCheck(p, ex("png"));
  if (!r.inside) issue(`radius PNG popover not inside screen ${JSON.stringify(r)}`), await shot(p, `home-${W}x${H}-light-png-pop`);
  await p.check(`.png-pop:popover-open input[value="${size}"]`, { force: true });
  if (size === "letter-l") await p.fill(".png-pop:popover-open [data-png-title]", "Boston 10 mile ZIP codes – a very long title to test wrapping in the PNG header line");
  if (size === "a4-p") await p.uncheck(".png-pop:popover-open [data-png-legend]");
  const f = await dl(p, () => p.click(".png-pop:popover-open [data-png-download]"));
  return f.name + " " + JSON.stringify(F.png(f.path)) + " pop " + JSON.stringify(r);
}, 60000);
await step(p, "share link → new tab restores", async () => {
  await p.check('input[name="mode"][value="any"]', { force: true }); await p.check('input[name="unit"][value="km"]', { force: true }); await p.waitForTimeout(1500); await ready();
  const want = await tabs();
  await ex("share").click(); await p.waitForTimeout(500);
  const url = await clip(p);
  const p2 = await ctx.newPage();
  await p2.goto(url); await p2.waitForSelector('.results[data-status="ready"]', { timeout: 30000 }); await p2.waitForTimeout(1500);
  const got = (await p2.locator("#ztype-tab-area").innerText()).replace(/\s+/g, " ") + " | " + (await p2.locator("#ztype-tab-po").innerText()).replace(/\s+/g, " ");
  const st = await p2.evaluate(() => ({ c: document.querySelector("#center-0").value, unit: document.querySelector('input[name="unit"]:checked').value, mode: document.querySelector('input[name="mode"]:checked').value }));
  await p2.close();
  if (got !== want || st.unit !== "km" || st.mode !== "any") issue(`radius share link state: want ${want}, got ${got} ${JSON.stringify(st)} (${url})`);
  return `${url} → ${got} ${JSON.stringify(st)}`;
});
// Paste list tab
await step(p, "paste list 1,000 lines", async () => {
  await p.click("#pane-tab-paste");
  const zips = []; for (let i = 0; i < 1000; i++) zips.push(String(77001 + (i % 600)).padStart(5, "0"));
  await p.fill("#paste-in", zips.join("\n"));
  await p.click('button:has-text("Check distances")'); await p.waitForTimeout(3000);
  await shot(p, `home-${W}x${H}-light-paste-1000-review`);
  const txt = (await p.locator("#pane-panel-paste").innerText()).replace(/\s+/g, " ").slice(0, 200);
  return txt;
});
await step(p, "paste empty", async () => { await p.fill("#paste-in", ""); await p.click('button:has-text("Check distances")'); await p.waitForTimeout(800); return (await p.locator("#pane-panel-paste").innerText()).replace(/\s+/g, " ").slice(0, 160); });
await step(p, "paste junk", async () => { await p.fill("#paste-in", "abc\n123\n99999\n00000\n77002"); await p.click('button:has-text("Check distances")'); await p.waitForTimeout(1200); await shot(p, `home-${W}x${H}-light-paste-junk-review`); return (await p.locator("#pane-panel-paste").innerText()).replace(/\s+/g, " ").slice(0, 300); });
await p.click("#pane-tab-radius");
// Edge inputs on the center field
for (const v of ["00000", "1234", "abcde", "", "99999", "77252", "Springfield", "Portland", "Portland, OR", "Kansas City", "77002-1234", "  77002  "]) {
  await step(p, `center "${v}"`, async () => {
    await p.fill("#center-0", v); await p.press("#center-0", "Enter"); await p.waitForTimeout(1500);
    const msg = await p.evaluate(() => [...document.querySelectorAll("[data-tool] [role=alert], [data-tool] .err, [data-tool] .error, [data-tool] [aria-invalid=true]")].map((e) => e.innerText || e.id).join(" | "));
    const list = await p.locator("[data-tool] datalist option, [role=listbox] [role=option]").allInnerTexts().catch(() => []);
    await shot(p, `home-${W}x${H}-light-center-${v.replace(/[^a-z0-9]/gi, "_") || "empty"}-review`);
    return `msg: ${msg.slice(0, 160)} | tabs ${await tabs()} | opts ${list.slice(0, 5)}`;
  });
}
await step(p, "radius 500 mi / 9999", async () => {
  await setCenter("77002");
  for (const v of ["500", "9999", "-5", "0"]) {
    await p.locator('input[aria-label="Ring 1 radius in miles"]').fill(v); await p.keyboard.press("Tab"); await p.waitForTimeout(4000);
    log(`   radius ${v}: field=${await p.inputValue('input[aria-label="Ring 1 radius in miles"]')} ${await tabs()}`);
  }
  await shot(p, `home-${W}x${H}-light-radius-big-review`);
  return "see lines";
}, 90000);
// Near me
await step(p, "hero near me", async () => { await p.evaluate(() => scrollTo(0, 0)); await p.click(".hero [data-near-me]"); await p.waitForTimeout(3000); await ready(); return `${await p.inputValue("#center-0")} ${await tabs()} y=${await p.evaluate(() => scrollY)}`; });
for (const m of [5, 50]) await step(p, `near me ${m} mi button`, async () => { await p.click(`[data-near-me="${m}"]:not(.hero *)`); await p.waitForTimeout(3000); return `${await p.inputValue("#center-0")} ${await tabs()}`; });
await step(p, "near me denied", async () => {
  const { ctx: c2, p: q } = await openPage(b, { w: W, h: H });
  await c2.clearPermissions();
  await q.addInitScript(() => { navigator.geolocation.getCurrentPosition = (_ok, fail) => setTimeout(() => fail({ code: 1, message: "denied" }), 50); });
  await q.goto(BASE); await q.waitForSelector('.results[data-status="ready"]');
  await q.click(".hero [data-near-me]"); await q.waitForTimeout(1500);
  const note = await q.locator(".hero-near-note").innerText().catch(() => "(no note)");
  const focus = await q.evaluate(() => document.activeElement?.id);
  await c2.close();
  return `${note} focus=${focus}`;
});
await step(p, "FAQ open/close", async () => { const s = p.locator("summary"); const n = await s.count(); for (let i = 0; i < n; i++) await s.nth(i).click(); const open = await p.locator("details[open]").count(); return `${n} summaries, ${open} open`; });
log(`console errors total: ${p.errs.length}, net fails: ${p.fails.length}`);
await b.close();
