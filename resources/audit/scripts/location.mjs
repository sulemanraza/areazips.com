// State + city pages: filters, list, details, map, exports, share link (#c=), county cards, folds.
import { launch, BASE, log, issue, step, openPage, popoverCheck, dl, clip, shot } from "./pw.mjs";
import * as F from "./files.mjs";

const b = await launch();
const W = +(process.env.W ?? 1440), H = +(process.env.H ?? 900);
const PAGES = (process.env.PAGES ?? "zip-codes/tx/houston/,zip-codes/tx/,zip-codes/ny/new-york/,zip-codes/nj/").split(",");
for (const path of PAGES) {
  const { ctx, p } = await openPage(b, { w: W, h: H });
  const tag = `${path.replace(/\/$/, "").replace(/\//g, "_")}-${W}x${H}-light`;
  log(`\n===== LOCATION ${path} ${W}x${H} ${new Date().toISOString()}`);
  const toTool = () => p.evaluate(() => { document.documentElement.style.scrollBehavior = "auto"; scrollTo(0, document.querySelector("[data-tool]").getBoundingClientRect().top + scrollY - 8); });
  const st = async () => (await p.locator("[data-tool] .totals").first().innerText().catch(() => "")).replace(/\s+/g, " ").slice(0, 120) + " | " + (await p.locator("#loc-tab-list").innerText()).replace(/\s+/g, " ");
  const rows = () => p.locator("#loc-panel-list tbody tr").count();
  const ex = (k) => p.locator(`[data-tool] [data-export="${k}"]:visible`).first();
  await step(p, "load", async () => { await p.goto(BASE + path); await p.waitForTimeout(3500); await toTool(); return `${await st()} rows=${await rows()}`; });
  await step(p, "search filter", async () => { await p.fill("#loc-q", "770"); await p.waitForTimeout(1200); const a = await st(); await p.fill("#loc-q", "zzzz"); await p.waitForTimeout(1200); const empty = (await p.locator("#loc-panel-list").innerText()).replace(/\s+/g, " ").slice(0, 120); await shot(p, `${tag}-filter-empty-review`); await p.fill("#loc-q", ""); await p.waitForTimeout(800); return `${a} | no match: ${empty}`; });
  for (const t of ["area", "po", "all"]) await step(p, "type " + t, async () => { await p.check(`input[name="loc-type"][value="${t}"]`, { force: true }); await p.waitForTimeout(800); return await st(); });
  await step(p, "county select + clear", async () => { await p.selectOption("#loc-county", { index: 1 }); await p.waitForTimeout(1200); const a = await st(); const hash = await p.evaluate(() => location.hash); await p.click('button:has-text("Clear filters")'); await p.waitForTimeout(800); return `${a} hash=${hash} → cleared ${await st()} hash=${await p.evaluate(() => location.hash)}`; });
  await step(p, "help popovers", async () => { const qs = p.locator("[data-tool] .help-q:visible"); const n = await qs.count(); const out = []; for (let i = 0; i < n; i++) { const r = await popoverCheck(p, qs.nth(i)); out.push(JSON.stringify(r)); if (!r.open || !r.inside || r.gap > 40) issue(`${path} "?" #${i} ${JSON.stringify(r)}`), await shot(p, `${tag}-help-pop-${i}`); await p.keyboard.press("Escape"); } return `${n}: ${out.join(" ")}`; });
  await step(p, "sort headers", async () => { const hs = p.locator("#loc-panel-list thead button"); const n = await hs.count(); const out = []; for (let i = 0; i < n; i++) { const name = await hs.nth(i).innerText(); for (let k = 0; k < 2; k++) { await hs.nth(i).click(); await p.waitForTimeout(300); const col = await hs.nth(i).evaluate((e) => [...e.closest("tr").children].indexOf(e.closest("th")) + 1); const v = (await p.locator(`#loc-panel-list tbody tr td:nth-child(${col})`).allInnerTexts()).slice(0, 20).map((x) => (/^[\d,.\s–-]+$/.test(x) ? parseFloat(x.replace(/,/g, "")) || 0 : x.toLowerCase())); const asc = v.every((x, j) => !j || v[j - 1] <= x), desc = v.every((x, j) => !j || v[j - 1] >= x); out.push(`${name}${k}:${asc ? "asc" : desc ? "desc" : "UNSORTED"}`); if (!asc && !desc) issue(`${path} sort ${name} not sorted: ${v.slice(0, 6)}`); } } return out.join(" "); });
  await step(p, "columns menu", async () => { const r = await popoverCheck(p, p.locator('[data-tool] button:has-text("Columns")').first()); const cols = await p.locator(":popover-open input[type=checkbox]").evaluateAll((a) => a.map((i) => `${i.dataset.col}:${i.checked}`)); await p.locator(":popover-open input[type=checkbox]").first().click({ force: true }); await p.waitForTimeout(300); const hdr = await p.locator("#loc-panel-list thead").innerText(); await p.locator(":popover-open input[type=checkbox]").first().click({ force: true }).catch(() => {}); await p.keyboard.press("Escape"); if (!r.inside) issue(`${path} Columns popover outside ${JSON.stringify(r)}`); return `${JSON.stringify(r)} ${cols.join(",")} → ${hdr.replace(/\s+/g, " ")}`; });
  await step(p, "row ZIP → details", async () => { await p.locator("#loc-panel-list tbody .zip-btn").first().click(); await p.waitForTimeout(1500); const d = (await p.locator("#loc-panel-details").innerText().catch(() => "")).replace(/\s+/g, " ").slice(0, 160); await shot(p, `${tag}-details-review`); return `${await p.locator("#loc-tab-details").getAttribute("aria-selected")} ${d}`; });
  await step(p, "show more / less in list", async () => { await p.click("#loc-tab-list"); const m = p.locator('#loc-panel-list button:has-text("Show")'); const n = await m.count(); if (!n) return "no Show more button; rows=" + (await rows()); const before = await rows(); await m.first().click(); await p.waitForTimeout(600); return `${await m.first().innerText().catch(() => "")} rows ${before} → ${await rows()}`; });
  await step(p, "map buttons + key", async () => { const fit = await p.locator('[data-tool] button[aria-label^="Show all of"]').getAttribute("aria-label"); for (const l of ["Zoom in", "Zoom out", fit]) { await p.click(`[data-tool] button[aria-label="${l}"]`); await p.waitForTimeout(500); } const k = p.locator("[data-tool] .key-toggle").first(); await k.click(); const a = await k.getAttribute("aria-expanded"); await k.click(); return `${fit}; key ${a}`; });
  await step(p, "full screen", async () => { const f = p.locator("[data-tool] [data-fullscreen]").first(); await f.click(); await p.waitForTimeout(900); const on = await p.evaluate(() => !!document.fullscreenElement); await shot(p, `${tag}-fullscreen-review`); await f.click(); await p.waitForTimeout(800); return `on=${on}`; });
  await step(p, "street map", async () => { const s = p.locator("[data-tool] [data-street]").first(); await s.click(); await p.waitForSelector(".maplibregl-canvas", { timeout: 30000 }); await p.waitForTimeout(4000); await shot(p, `${tag}-street-review`); await s.click(); return "ok"; }, 60000);
  await step(p, "panels", async () => { const y0 = await p.evaluate(() => scrollY); await p.click('button[aria-label="Hide filters"]'); await p.click('button[aria-label="Hide list"]'); await p.waitForTimeout(800); await shot(p, `${tag}-panels-closed-review`); const y1 = await p.evaluate(() => scrollY); await p.click(".split-left .split-show"); await p.click(".split-right .split-show"); return `scroll ${y0}→${y1}`; });
  await step(p, "exports", async () => {
    await p.click("#loc-tab-list");
    const f = await dl(p, () => ex("xlsx").click()); const x = F.excel(f.path);
    const g = await dl(p, () => ex("csv").click());
    await ex("copy").click(); await p.waitForTimeout(300); const c = await clip(p);
    if (x.numericZips) issue(`${path} Excel numeric ZIPs ${JSON.stringify(x)}`);
    return `${f.name} ${JSON.stringify(x)} | ${g.name} ${JSON.stringify(F.csv(g.path))} | copy ${c.length} chars`;
  });
  await step(p, "PNG letter-p", async () => { const r = await popoverCheck(p, ex("png")); await p.check('.png-pop:popover-open input[value="letter-p"]', { force: true }); const f = await dl(p, () => p.click(".png-pop:popover-open [data-png-download]")); return `${f.name} ${JSON.stringify(F.png(f.path))} pop ${JSON.stringify(r)}`; }, 60000);
  await step(p, "share with county filter → new tab", async () => {
    await p.selectOption("#loc-county", { index: 1 }); await p.check('input[name="loc-type"][value="area"]', { force: true }); await p.waitForTimeout(1500);
    const want = await st();
    await ex("share").click(); await p.waitForTimeout(400); const url = await clip(p);
    const p2 = await ctx.newPage(); await p2.goto(url); await p2.waitForTimeout(5000);
    const got = (await p2.locator("[data-tool] .totals").first().innerText()).replace(/\s+/g, " ").slice(0, 120) + " | " + (await p2.locator("#loc-tab-list").innerText()).replace(/\s+/g, " ");
    const type = await p2.evaluate(() => document.querySelector('input[name="loc-type"]:checked')?.value);
    await p2.close();
    if (got !== want) issue(`${path} share link state: want "${want}" got "${got}" type=${type} (${url})`);
    return `${url} → ${got} type=${type}`;
  });
  await step(p, "county card link (#c=)", async () => {
    await p.click('button:has-text("Clear filters")');
    const a = p.locator('main a[href^="#c="]').first(); if (!(await a.count())) return "none";
    const href = await a.getAttribute("href"); await a.click(); await p.waitForTimeout(2000);
    const y = await p.evaluate(() => Math.round(document.querySelector("[data-tool]").getBoundingClientRect().top));
    return `${href} → ${await st()} county=${await p.locator("#loc-county").evaluate((s) => s.options[s.selectedIndex].text)} toolTop=${y}`;
  });
  await step(p, "folds (Show all … details) + FAQ", async () => { const d = p.locator("main details:not(.faq details) > summary"); const n = await d.count(); for (let i = 0; i < n; i++) await d.nth(i).click().catch(() => {}); return `${n} summaries; open ${await p.locator("main details[open]").count()}`; });
  await step(p, "links on page all 200", async () => { const hrefs = await p.evaluate(() => [...new Set([...document.querySelectorAll("main a[href^='/']")].map((a) => a.getAttribute("href").split("#")[0]))]); let bad = []; for (const h of hrefs) { const r = await ctx.request.get(new URL(h, BASE).href, { maxRedirects: 0 }); if (r.status() !== 200) bad.push(`${h}:${r.status()}`); } if (bad.length) issue(`${path} internal links not 200: ${bad.join(" ")}`); return `${hrefs.length} links, bad: ${bad.join(" ") || "none"}`; }, 120000);
  log(`console errors: ${p.errs.length}, net fails: ${p.fails.length}`);
  await ctx.close();
}
await b.close();
