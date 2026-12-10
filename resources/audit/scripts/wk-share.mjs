import { createRequire } from "node:module";
import { BASE, country } from "./pw.mjs";
const require = createRequire("g:/Websites/03 - Tools_website/areazips.com/frontend/package.json");
const { webkit, devices } = require("playwright-core");
const b = await webkit.launch({ headless: false });
const ctx = await b.newContext(devices["iPhone 13"]); await country(ctx, "US");
await ctx.addInitScript(() => { window.__clip = []; const w = (t) => { window.__clip.push(t); return Promise.resolve(); }; try { Object.defineProperty(navigator, "clipboard", { value: { writeText: w, readText: async () => "" }, configurable: true }); } catch {} });
const p = await ctx.newPage();
const errs = []; p.on("pageerror", (e) => errs.push(String(e)));
await p.goto(BASE); await p.waitForSelector('.results[data-status="ready"]', { timeout: 30000 });
await p.fill("#center-0", "02108"); await p.press("#center-0", "Enter"); await p.waitForTimeout(3000);
const btn = p.locator('[data-tool] button:has-text("Share"):visible, [data-tool] [data-export="share"]:visible').first();
console.log("share buttons", await btn.count());
await btn.click(); await p.waitForTimeout(800);
const url = (await p.evaluate(() => window.__clip)).find((t) => t.startsWith("http"));
console.log("copied", url, "toast", await p.locator("[role=status]").allInnerTexts().catch(() => []));
if (url) { const p2 = await ctx.newPage(); await p2.goto(url); await p2.waitForTimeout(4000); console.log("restored center", await p2.inputValue("#center-0")); }
console.log("errors", errs);
await b.close();
