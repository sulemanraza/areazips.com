// Distance + county tools: single + bulk, map controls, exports, share links, edge inputs.
import { launch, BASE, log, issue, step, openPage, popoverCheck, dl, clip, shot } from "./pw.mjs";
import * as F from "./files.mjs";

const b = await launch();
const W = +(process.env.W ?? 1440), H = +(process.env.H ?? 900);
const { ctx, p } = await openPage(b, { w: W, h: H });
const toTool = () => p.evaluate(() => { document.documentElement.style.scrollBehavior = "auto"; scrollTo(0, document.querySelector("[data-tool]").getBoundingClientRect().top + scrollY - 8); });
const txt = async (sel, n = 220) => (await p.locator(sel).first().innerText().catch(() => "")).replace(/\s+/g, " ").slice(0, n);
const alerts = () => p.evaluate(() => [...document.querySelectorAll("[data-tool] [role=alert], [data-tool] .err")].map((e) => e.innerText.trim()).filter(Boolean).join(" | ").slice(0, 200));
const ex = (k) => p.locator(`[data-tool] [data-export="${k}"]:visible`).first();
const lines = (n) => { const out = []; const z = ["77002", "02108", "10001", "90210", "60601", "33101", "98101", "85001", "30301", "07030"]; for (let i = 0; i < n; i++) out.push(`${z[i % 10]}, ${z[(i * 7 + 3) % 10]}`); return out.join("\n"); };

async function pngAll(tag) {
  for (const size of ["screen", "letter-l"]) await step(p, "PNG " + size, async () => {
    const r = await popoverCheck(p, ex("png"));
    if (!r.inside) issue(`${tag} PNG popover outside ${JSON.stringify(r)}`), await shot(p, `${tag}-png-pop`);
    await p.check(`.png-pop:popover-open input[value="${size}"]`, { force: true });
    const f = await dl(p, () => p.click(".png-pop:popover-open [data-png-download]"));
    return f.name + " " + JSON.stringify(F.png(f.path)) + " pop " + JSON.stringify(r);
  }, 60000);
}
async function share(check) {
  await ex("share").click(); await p.waitForTimeout(500); const url = await clip(p);
  const p2 = await ctx.newPage(); await p2.goto(url); await p2.waitForTimeout(5000);
  const got = await check(p2); await p2.close();
  return `${url.slice(0, 160)} → ${got}`;
}
async function helps(tag) {
  const qs = p.locator("[data-tool] .help-q:visible"); const n = await qs.count(); const out = [];
  for (let i = 0; i < n; i++) { const r = await popoverCheck(p, qs.nth(i)); out.push(JSON.stringify(r)); if (!r.open || !r.inside || r.gap > 40) issue(`${tag} "?" #${i} ${JSON.stringify(r)}`), await shot(p, `${tag}-help-pop-${i}`); await p.keyboard.press("Escape"); }
  return `${n}: ${out.join(" ")}`;
}
async function mapCtl(tag, fit) {
  await step(p, "map buttons + key", async () => { for (const l of ["Zoom in", "Zoom out", fit]) { await p.click(`[data-tool] button[aria-label="${l}"]`); await p.waitForTimeout(500); } const k = p.locator("[data-tool] .key-toggle").first(); await k.click(); const a = await k.getAttribute("aria-expanded"); await k.click(); return "key " + a; });
  await step(p, "full screen", async () => { const f = p.locator("[data-tool] [data-fullscreen]").first(); await f.click(); await p.waitForTimeout(800); const on = await p.evaluate(() => !!document.fullscreenElement); await shot(p, `${tag}-fullscreen-review`); await f.click(); await p.waitForTimeout(800); return `on=${on}`; });
  await step(p, "street map", async () => { const s = p.locator("[data-tool] [data-street]").first(); await s.click(); await p.waitForSelector(".maplibregl-canvas", { timeout: 30000 }); await p.waitForTimeout(4000); await shot(p, `${tag}-street-review`); await s.click(); return "ok"; }, 60000);
}

// ---------------- DISTANCE ----------------
let tag = `zip-code-distance-${W}x${H}-light`;
log(`\n===== DISTANCE ${W}x${H} ${new Date().toISOString()}`);
const dres = () => txt("#dist-tool-right, [data-tool] .split-right", 260);
const find = async (a, z) => { await p.fill("#from", a); await p.fill("#to", z); await p.click('button:has-text("Find distance")'); await p.waitForTimeout(1800); };
await step(p, "load", async () => { await p.goto(BASE + "zip-code-distance/"); await p.waitForTimeout(3000); await toTool(); return await dres(); });
for (const [a, z] of [["02108", "90210"], ["77002", "77002"], ["77252", "77002"], ["00000", "77002"], ["77002", ""], ["", ""], ["Springfield", "Portland"], ["Springfield, IL", "Portland, ME"], ["1234", "abcde"], ["96799", "00601"]]) {
  await step(p, `distance "${a}" → "${z}"`, async () => { await find(a, z); await shot(p, `${tag}-${a.replace(/\W/g, "_") || "empty"}-${z.replace(/\W/g, "_") || "empty"}-review`); return `alerts: ${await alerts()} | ${await dres()}`; });
}
await step(p, "swap + km", async () => { await find("02108", "90210"); await p.click('button[aria-label="Swap the two places"]'); await p.waitForTimeout(1200); await p.check('input[name="dunit"][value="km"]', { force: true }); await p.waitForTimeout(800); return `${await p.inputValue("#from")}→${await p.inputValue("#to")} ${await dres()}`; });
await step(p, "help popovers", () => helps(tag));
await mapCtl(tag, "Show both ends");
await step(p, "panels", async () => { const y0 = await p.evaluate(() => scrollY); await p.click('button[aria-label="Hide inputs"]'); await p.click('button[aria-label="Hide result"]'); await p.waitForTimeout(800); await shot(p, `${tag}-panels-closed-review`); const y1 = await p.evaluate(() => scrollY); await p.click(".split-left .split-show"); await p.click(".split-right .split-show"); return `scroll ${y0}→${y1}`; });
await step(p, "copy result", async () => { await ex("copy-result").click(); await p.waitForTimeout(400); return `"${(await clip(p)).replace(/\n/g, "⏎").slice(0, 200)}"`; });
await pngAll(tag);
await step(p, "share single → new tab", () => share(async (q) => `${await q.inputValue("#from")}→${await q.inputValue("#to")} unit=${await q.evaluate(() => document.querySelector('input[name="dunit"]:checked')?.value)}`));
// bulk
await step(p, "bulk tab + example", async () => { await p.click("#dmode-tab-bulk"); await p.waitForTimeout(400); await p.click('button:has-text("Calculate all")'); await p.waitForTimeout(3000); await shot(p, `${tag}-bulk-example-review`); return await dres(); });
await step(p, "bulk 1,000 lines", async () => { await p.fill("#bulk-lines", lines(1000)); const t0 = Date.now(); await p.click('button:has-text("Calculate all")'); await p.waitForTimeout(6000); await shot(p, `${tag}-bulk-1000-review`); return `${Date.now() - t0}ms ${await dres()}`; }, 90000);
await step(p, "bulk 1,001 lines", async () => { await p.fill("#bulk-lines", lines(1001)); await p.click('button:has-text("Calculate all")'); await p.waitForTimeout(4000); return `alerts: ${await alerts()} | ${await dres(160)}`; }, 90000);
await step(p, "bulk junk lines", async () => { await p.fill("#bulk-lines", "abc\n77002\n77002, 99999\n, 77002\n02108 90210 10001\n77002;02108"); await p.click('button:has-text("Calculate all")'); await p.waitForTimeout(3000); await shot(p, `${tag}-bulk-junk-review`); return `alerts: ${await alerts()} | ${await dres(400)}`; });
await step(p, "bulk empty", async () => { await p.fill("#bulk-lines", ""); await p.click('button:has-text("Calculate all")'); await p.waitForTimeout(1500); return `alerts: ${await alerts()} | ${await dres(160)}`; });
await step(p, "bulk with From only", async () => { await p.fill("#bulk-lines", "02108\n90210\n10001\n33101"); await p.fill("#bulk-from", "77002"); await p.click('button:has-text("Calculate all")'); await p.waitForTimeout(3000); return await dres(300); });
await step(p, "columns menu", async () => { const r = await popoverCheck(p, p.locator('[data-tool] button:has-text("Columns")').first()); const cols = await p.locator(":popover-open input[type=checkbox]").evaluateAll((a) => a.map((i) => `${i.dataset.col}:${i.checked}`)); if (cols.length) { await p.locator(":popover-open input[type=checkbox]").first().click({ force: true }); } await p.keyboard.press("Escape"); return JSON.stringify(r) + " " + cols.join(","); });
await step(p, "bulk sort", async () => { const hs = p.locator("[data-tool] .split-right thead button"); const n = await hs.count(); const names = []; for (let i = 0; i < n; i++) { names.push(await hs.nth(i).innerText()); await hs.nth(i).click(); await p.waitForTimeout(200); } return names.join(","); });
await step(p, "bulk Excel", async () => { const f = await dl(p, () => ex("xlsx").click()); return f.name + " " + JSON.stringify(F.excel(f.path)); });
await step(p, "bulk CSV", async () => { const f = await dl(p, () => ex("csv").click()); return f.name + " " + JSON.stringify(F.csv(f.path)); });
await step(p, "bulk copy", async () => { await ex("copy").click(); await p.waitForTimeout(400); return (await clip(p)).split("\n").slice(0, 2).join(" ⏎ "); });
await pngAll(tag + "-bulk");
await step(p, "bulk share → new tab", () => share(async (q) => `bulkTab=${await q.locator("#dmode-tab-bulk").getAttribute("aria-selected")} lines=${(await q.inputValue("#bulk-lines").catch(() => "")).split("\n").length} from=${await q.inputValue("#bulk-from").catch(() => "")}`));

// ---------------- COUNTY ----------------
tag = `county-by-zip-code-${W}x${H}-light`;
log(`\n===== COUNTY ${W}x${H} ${new Date().toISOString()}`);
const cres = () => txt("#county-tool-right, [data-tool] .split-right", 300);
const look = async (z) => { await p.fill("#county-zip", z); await p.click('button:has-text("Find county")'); await p.waitForTimeout(2000); };
await step(p, "load", async () => { await p.goto(BASE + "county-by-zip-code/"); await p.waitForTimeout(3000); await toTool(); return await cres(); });
for (const z of ["77546", "06103", "77252", "00000", "1234", "", "abcde", "Houston, TX", "57717", "99999", "20500", "02108"]) {
  await step(p, `county "${z}"`, async () => { await look(z); await shot(p, `${tag}-${z.replace(/\W/g, "_") || "empty"}-review`); return `alerts: ${await alerts()} | ${await cres()}`; });
}
await step(p, "help popovers", () => helps(tag));
await mapCtl(tag, "Show the county");
await step(p, "other ZIPs tab + chip", async () => { await look("77083"); await p.click("#cside-tab-zips"); await p.waitForTimeout(500); const n = await p.locator("#cside-panel-zips button").count(); const c = p.locator("#cside-panel-zips button[data-zip], #cside-panel-zips .chip").first(); const z = await c.innerText().catch(() => "?"); await c.click().catch(() => {}); await p.waitForTimeout(1500); return `${n} buttons; clicked ${z} → field ${await p.inputValue("#county-zip")} details=${await p.locator("#cside-tab-details").getAttribute("aria-selected")}`; });
await step(p, "other ZIPs exports", async () => { await p.click("#cside-tab-zips"); await p.waitForTimeout(400); const f = await dl(p, () => ex("xlsx").click()); const r = F.excel(f.path); const g = await dl(p, () => ex("csv").click()); return `${f.name} ${JSON.stringify(r)} | ${g.name} ${JSON.stringify(F.csv(g.path))}`; });
await step(p, "details links", async () => { await p.click("#cside-tab-details"); return (await p.locator("#cside-panel-details a").evaluateAll((as) => as.map((a) => `${a.innerText.trim().replace(/\s+/g, " ")}→${a.getAttribute("href")}`))).join(" ; "); });
await step(p, "copy result", async () => { await ex("copy-result").click(); await p.waitForTimeout(400); return `"${(await clip(p)).replace(/\n/g, "⏎").slice(0, 200)}"`; });
await pngAll(tag);
await step(p, "share single → new tab", () => share(async (q) => `${await q.inputValue("#county-zip")} ${(await q.locator("[data-tool] .split-right").first().innerText()).replace(/\s+/g, " ").slice(0, 80)}`));
await step(p, "bulk example", async () => { await p.click("#cmode-tab-bulk"); await p.waitForTimeout(400); await p.click('button:has-text("Look up all")'); await p.waitForTimeout(3000); await shot(p, `${tag}-bulk-example-review`); return await cres(); });
await step(p, "bulk 1,000 ZIPs", async () => { const z = []; for (let i = 0; i < 1000; i++) z.push(String(1001 + i * 97).padStart(5, "0")); await p.fill("#county-bulk", z.join("\n")); const t0 = Date.now(); await p.click('button:has-text("Look up all")'); await p.waitForTimeout(8000); await shot(p, `${tag}-bulk-1000-review`); return `${Date.now() - t0}ms ${await cres(200)}`; }, 90000);
await step(p, "bulk empty", async () => { await p.fill("#county-bulk", ""); await p.click('button:has-text("Look up all")'); await p.waitForTimeout(1500); return `alerts: ${await alerts()} | ${await cres(160)}`; });
await step(p, "bulk small + columns + exports", async () => {
  await p.fill("#county-bulk", "77083\n02108\n06103\n77546\n00000\n77252"); await p.click('button:has-text("Look up all")'); await p.waitForTimeout(3000);
  const r = await popoverCheck(p, p.locator('[data-tool] button:has-text("Columns")').first()); await p.keyboard.press("Escape");
  const f = await dl(p, () => ex("xlsx").click()); const g = await dl(p, () => ex("csv").click());
  await ex("copy").click(); await p.waitForTimeout(300);
  return `cols ${JSON.stringify(r)} | ${JSON.stringify(F.excel(f.path))} | ${JSON.stringify(F.csv(g.path))} | copy: ${(await clip(p)).split("\n").slice(0, 3).join(" ⏎ ")}`;
});
await pngAll(tag + "-bulk");
await step(p, "bulk share → new tab", () => share(async (q) => `bulkTab=${await q.locator("#cmode-tab-bulk").getAttribute("aria-selected")} lines=${(await q.inputValue("#county-bulk").catch(() => "")).split("\n").length}`));
log(`console errors total: ${p.errs.length}, net fails: ${p.fails.length}`);
await b.close();
