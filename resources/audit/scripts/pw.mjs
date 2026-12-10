// Shared launcher for the GUI audit (headed Chrome, live site). Not part of the app.
import { createRequire } from "node:module";
const require = createRequire("g:/Websites/03 - Tools_website/areazips.com/frontend/package.json");
export const { chromium } = require("playwright-core");
export const BASE = process.env.BASE ?? "https://areazips.com/";
export const OUT = "g:/Websites/03 - Tools_website/areazips.com/resources/audit/gui/";
export const HEADLESS = process.env.HEADLESS === "1";
export const launch = () => chromium.launch({ headless: HEADLESS, channel: "chrome", args: ["--window-position=0,0"] });
/** Trace answer for the consent country check (US by default: no banner). */
export async function country(ctx, loc = "US") {
  await ctx.route("**/cdn-cgi/trace", (r) => r.fulfill({ contentType: "text/plain", body: `fl=1\nh=areazips.com\nloc=${loc}\n` }));
}
export function track(p) {
  p.errs = []; p.fails = [];
  p.on("pageerror", (e) => p.errs.push("pageerror: " + String(e).slice(0, 300)));
  p.on("console", (m) => (m.type() === "error" || m.type() === "warning") && p.errs.push(m.type() + ": " + m.text().slice(0, 300)));
  p.on("requestfailed", (r) => { const f = r.failure()?.errorText ?? ""; if (!/ERR_ABORTED/.test(f)) p.fails.push(r.url() + " " + f); });
  p.on("response", (r) => r.status() >= 400 && p.fails.push(r.status() + " " + r.url()));
}

// ---- interaction helpers ----
import { appendFileSync, mkdirSync } from "node:fs";
export const SCRATCH = "C:/Users/suleman/AppData/Local/Temp/claude/s/802292316205/scratchpad/";
export const DL = SCRATCH + "downloads/";
mkdirSync(DL, { recursive: true });
const LOG = new URL("./interact-log.txt", import.meta.url);
export function log(...a) { const s = a.join(" "); console.log(s); appendFileSync(LOG, s + "\n"); }
/** Run one audit step; a failure or hang is logged and skipped. */
export async function step(p, name, fn, ms = 60000) {
  const before = p.errs.length, fb = p.fails.length;
  try {
    const run = fn(); run.catch(() => {});
    const r = await Promise.race([run, new Promise((_, no) => setTimeout(() => no(new Error("timeout " + ms)), ms))]);
    log(`STEP ok   ${name}${r ? " – " + (typeof r === "string" ? r : JSON.stringify(r)) : ""}`);
  } catch (e) {
    log(`STEP FAIL ${name} – ${String(e.message ?? e).split("\n")[0].slice(0, 250)}`);
  }
  for (const e of p.errs.slice(before)) log(`  CONSOLE ${name}: ${e}`);
  for (const f of p.fails.slice(fb)) log(`  NETFAIL ${name}: ${f}`);
}
export const issue = (s) => log("ISSUE " + s);
export async function openPage(b, { w = 1440, h = 900, theme = "light", loc = "US", tz, geo } = {}) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, colorScheme: theme, acceptDownloads: true, isMobile: w < 500, hasTouch: w < 800, timezoneId: tz, geolocation: geo, permissions: geo ? ["geolocation"] : [] });
  await ctx.grantPermissions(["clipboard-read", "clipboard-write", ...(geo ? ["geolocation"] : [])], { origin: BASE.replace(/\/$/, "") });
  if (loc) await country(ctx, loc);
  const p = await ctx.newPage();
  p.setDefaultTimeout(15000);
  track(p);
  return { ctx, p };
}
/** Popover placement: open, inside screen, near its button. */
export async function popoverCheck(p, btn) {
  await btn.click();
  await p.waitForTimeout(250);
  return p.evaluate(() => {
    const pop = document.querySelector(":popover-open");
    if (!pop) return { open: false };
    const r = pop.getBoundingClientRect(), vw = document.documentElement.clientWidth;
    const src = document.querySelector(`[popovertarget="${pop.id}"]`)?.getBoundingClientRect();
    const gap = src ? Math.min(Math.abs(r.top - src.bottom), Math.abs(src.top - r.bottom)) : -1;
    return { open: true, inside: r.left >= 0 && r.right <= vw && r.top >= 0 && r.bottom <= innerHeight, gap: Math.round(gap), w: Math.round(r.width), h: Math.round(r.height) };
  });
}
export async function dl(p, click) {
  const [d] = await Promise.all([p.waitForEvent("download", { timeout: 30000 }), click()]);
  const path = DL + d.suggestedFilename();
  await d.saveAs(path);
  return { name: d.suggestedFilename(), path };
}
export const clip = (p) => p.evaluate(() => navigator.clipboard.readText());
export const shot = (p, name) => p.screenshot({ path: (name.endsWith("-review") ? SCRATCH + "review/" : OUT) + name + ".png" }).catch(() => {});
