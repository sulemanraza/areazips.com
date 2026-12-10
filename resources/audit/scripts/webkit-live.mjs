// Safari engine (Playwright WebKit, headed) on the live site: every sitemap page + 404 as iPhone 13
// and desktop Safari (errors, failed requests, sideways scroll), then the 4 tools on iPhone.
import { createRequire } from "node:module";
import * as F from "./files.mjs";
import { BASE, OUT, log, issue, step, track, country, DL } from "./pw.mjs";
const require = createRequire("g:/Websites/03 - Tools_website/areazips.com/frontend/package.json");
const { webkit, devices } = require("playwright-core");

const b = await webkit.launch({ headless: process.env.HEADLESS === "1" });
log(`\n===== WEBKIT ${new Date().toISOString()}`);
const xml = await (await fetch(BASE + "sitemap.xml")).text();
const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]).concat(BASE + "no-such-page-audit/");
// Safari prints one note per page for a Report-Only CSP without report-to (known, goes away when enforced).
const known = (e) => /report-only mode, but does not specify/.test(e);

async function open(profile, theme) {
  const ctx = await b.newContext({ ...profile, colorScheme: theme, acceptDownloads: true });
  await country(ctx, "US");
  const p = await ctx.newPage(); p.setDefaultTimeout(20000); track(p);
  return { ctx, p };
}
const PROFILES = { "iphone13": devices["iPhone 13"], "safari-1440x900": { viewport: { width: 1440, height: 900 } } };

for (const [name, prof] of Object.entries(PROFILES)) for (const theme of ["light", "dark"]) {
  const { ctx, p } = await open(prof, theme);
  for (const u of urls) {
    const slug = u.replace(BASE, "").replace(/\/$/, "").replace(/\//g, "-") || "home";
    await step(p, `webkit ${name} ${theme} ${slug}`, async () => {
      const before = p.errs.length;
      const r = await p.goto(u, { waitUntil: "load" }); await p.waitForTimeout(1800);
      const m = await p.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, h1: document.querySelectorAll("h1").length, theme: document.documentElement.dataset.theme }));
      p.errs.splice(before, p.errs.length - before, ...p.errs.slice(before).filter((e) => !known(e)));
      if (m.sw > m.cw + 1) { issue(`webkit ${name} ${theme} ${slug}: sideways scroll ${m.sw}>${m.cw}`); await p.screenshot({ path: `${OUT}${slug}-webkit-${name}-${theme}-hscroll.png` }); }
      return `${r?.status()} sw=${m.sw}/${m.cw} h1=${m.h1} theme=${m.theme}`;
    });
  }
  await ctx.close();
}

// ---- tools on iPhone (light) ----
const { ctx, p } = await open(PROFILES.iphone13, "light");
const toTool = () => p.evaluate(() => { document.documentElement.style.scrollBehavior = "auto"; scrollTo(0, document.querySelector("[data-tool]").getBoundingClientRect().top + scrollY - 8); });
const save = async (click) => { const [d] = await Promise.all([p.waitForEvent("download", { timeout: 30000 }), click()]); const path = DL + "webkit-" + d.suggestedFilename(); await d.saveAs(path); return { name: d.suggestedFilename(), path }; };
const ex = (k) => p.locator(`[data-tool] [data-export="${k}"]:visible`).first();
const exports = async (tag) => {
  await step(p, `webkit ${tag} Excel`, async () => { const f = await save(() => ex("xlsx").click()); const r = F.excel(f.path); if (r.numericZips || !r.leadingZero) issue(`webkit ${tag} Excel ZIPs ${JSON.stringify(r)}`); return f.name + " " + JSON.stringify(r); });
  await step(p, `webkit ${tag} CSV`, async () => { const f = await save(() => ex("csv").click()); return f.name + " " + JSON.stringify(F.csv(f.path)); });
  await step(p, `webkit ${tag} PNG screen`, async () => { await ex("png").click(); await p.waitForTimeout(300); const f = await save(() => p.click(".png-pop:popover-open [data-png-download]")); return f.name + " " + JSON.stringify(F.png(f.path)); }, 60000);
};
const street = (tag) => step(p, `webkit ${tag} street map`, async () => { await p.locator("[data-street]").first().click(); await p.waitForSelector(".maplibregl-canvas", { timeout: 30000 }); await p.waitForTimeout(4000); const on = await p.locator("[data-street]").first().getAttribute("data-street"); await p.locator("[data-street]").first().click(); await p.waitForTimeout(800); return on; }, 60000);

await step(p, "webkit radius 02108", async () => { await p.goto(BASE); await p.waitForSelector('.results[data-status="ready"]', { timeout: 30000 }); await p.fill("#center-0", "02108"); await p.press("#center-0", "Enter"); await p.waitForTimeout(3000); await toTool(); return (await p.locator("#ztype-tab-area").innerText()).replace(/\s+/g, " "); });
await street("radius");
await exports("radius");
await step(p, "webkit radius share link", async () => { const u = p.url(); const p2 = await ctx.newPage(); await p2.goto(u); await p2.waitForTimeout(4000); const v = await p2.inputValue("#center-0"); await p2.close(); return `${u.replace(BASE, "/")} → center "${v}"`; });
await step(p, "webkit zip map 02108", async () => { await p.goto(BASE + "zip-code-map/"); await p.waitForTimeout(2500); await p.fill("#map-search", "02108"); await p.press("#map-search", "Enter"); await p.waitForTimeout(3000); return (await p.locator("#side-tab-list").innerText()).replace(/\s+/g, " "); });
await street("zip map");
await step(p, "webkit distance 77002→10001", async () => { await p.goto(BASE + "zip-code-distance/"); await p.waitForTimeout(2500); await p.fill("#from", "77002"); await p.fill("#to", "10001"); await p.click('button:has-text("Find distance")'); await p.waitForTimeout(2000); return (await p.locator("[data-tool]").first().innerText()).replace(/\s+/g, " ").match(/[\d,.]+ (mi|miles)[^|]{0,40}/)?.[0] ?? "(no distance text)"; });
await step(p, "webkit county 77083", async () => { await p.goto(BASE + "county-by-zip-code/"); await p.waitForTimeout(2500); await p.fill("#county-zip", "77083"); await p.click('button:has-text("Find county")'); await p.waitForTimeout(2500); return (await p.locator("[data-tool]").first().innerText()).replace(/\s+/g, " ").match(/[A-Z][a-z]+ County[^.]{0,40}/g)?.slice(0, 3).join(" ; ") ?? "(no county text)"; });
await step(p, "webkit theme switch", async () => { const t = p.locator('button[aria-label*="theme" i], button[aria-label*="dark" i], button[aria-label*="light" i]').first(); const a = await p.evaluate(() => document.documentElement.dataset.theme); await t.click(); await p.waitForTimeout(400); const z = await p.evaluate(() => document.documentElement.dataset.theme); return `${a}→${z}`; });
await ctx.close();
await b.close();
log("===== WEBKIT done");
