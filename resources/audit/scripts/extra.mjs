// Leftover checks: street-map PNG (radius + ZIP map) and touch drag / pinch / tap on both maps (390x844).
import { launch, BASE, log, issue, step, openPage, dl, shot, SCRATCH } from "./pw.mjs";
import * as F from "./files.mjs";
import { copyFileSync } from "node:fs";

const b = await launch();
log(`\n===== EXTRA ${new Date().toISOString()}`);
const toTool = (p) => p.evaluate(() => { document.documentElement.style.scrollBehavior = "auto"; scrollTo(0, document.querySelector("[data-tool]").getBoundingClientRect().top + scrollY - 8); });

// ---------- A. street-map PNG ----------
async function streetPng(path, prep, tag) {
  const { ctx, p } = await openPage(b, { w: 1440, h: 900 });
  await step(p, `${tag} load + prep`, async () => { await p.goto(BASE + path); await p.waitForTimeout(2500); await prep(p); await toTool(p); });
  await step(p, `${tag} street on + zoom`, async () => {
    await p.locator("[data-street]").first().click();
    await p.waitForSelector(".maplibregl-canvas", { timeout: 30000 }); await p.waitForTimeout(4000);
    await p.click('button[aria-label="Zoom in"]'); await p.waitForTimeout(1500);
    await shot(p, `${tag}-street-before-png-review`);
    return await p.locator("[data-street]").first().getAttribute("data-street");
  }, 60000);
  for (const size of ["screen", "letter-l"]) await step(p, `${tag} street PNG ${size}`, async () => {
    if (await p.locator("#side-tab-list").count()) await p.click("#side-tab-list");
    await p.locator('[data-tool] [data-export="png"]:visible').first().click(); await p.waitForTimeout(300);
    await p.check(`.png-pop:popover-open input[value="${size}"]`, { force: true });
    const f = await dl(p, () => p.click(".png-pop:popover-open [data-png-download]"));
    copyFileSync(f.path, SCRATCH + "review/" + tag + "-street-" + size + ".png");
    await p.waitForTimeout(1200);
    const still = await p.locator("[data-street]").first().getAttribute("data-street");
    const canvas = await p.locator(".maplibregl-canvas").count();
    if (!canvas) issue(`${tag}: street map gone after PNG ${size}`);
    return `${f.name} ${JSON.stringify(F.png(f.path))} street-after=${still} canvas=${canvas}`;
  }, 60000);
  await ctx.close();
}
if (!process.env.SKIP_PNG) await streetPng("", async (p) => { await p.waitForSelector('.results[data-status="ready"]', { timeout: 30000 }); await p.fill("#center-0", "77083"); await p.press("#center-0", "Enter"); await p.waitForTimeout(3000); }, "home-1440x900-light");
await streetPng("zip-code-map/", async (p) => { await p.fill("#map-search", "02108"); await p.press("#map-search", "Enter"); await p.waitForTimeout(3000); }, "zip-code-map-1440x900-light");

// ---------- B. touch (CDP touch events, phone size) ----------
async function touch(p, cdp, type, pts) { await cdp.send("Input.dispatchTouchEvent", { type, touchPoints: pts.map(([x, y], id) => ({ x, y, id })) }); }
async function drag(p, cdp, x, y, dx, dy) { await touch(p, cdp, "touchStart", [[x, y]]); for (let i = 1; i <= 8; i++) await touch(p, cdp, "touchMove", [[x + (dx * i) / 8, y + (dy * i) / 8]]); await touch(p, cdp, "touchEnd", []); await p.waitForTimeout(700); }
async function pinch(p, cdp, x, y, from, to) { await touch(p, cdp, "touchStart", [[x - from, y], [x + from, y]]); for (let i = 1; i <= 8; i++) { const d = from + ((to - from) * i) / 8; await touch(p, cdp, "touchMove", [[x - d, y], [x + d, y]]); } await touch(p, cdp, "touchEnd", []); await p.waitForTimeout(900); }
// Camera of whichever map shows: SVG viewBox or MapLibre zoom/center (read from the URL-free DOM).
const cam = (p) => p.evaluate(() => {
  const c = document.querySelector(".maplibregl-canvas");
  const svg = document.querySelector(".zmap");
  const g = document.querySelector("[data-tool] svg g[transform]");
  return { scrollY: Math.round(scrollY), street: !!c, svg: svg?.getAttribute("viewBox"), g: g?.getAttribute("transform")?.slice(0, 60) };
});

async function touchRun(path, prep, tag) {
  const { ctx, p } = await openPage(b, { w: 390, h: 844 });
  const cdp = await ctx.newCDPSession(p);
  await step(p, `${tag} load`, async () => { await p.goto(BASE + path); await p.waitForTimeout(2500); await prep(p); await toTool(p); await p.waitForTimeout(600); });
  for (const mode of ["svg", "street"]) {
    if (mode === "street") await step(p, `${tag} street on`, async () => { await p.locator("[data-street]").first().click(); await p.waitForSelector(".maplibregl-canvas", { timeout: 30000 }); await p.waitForTimeout(4000); }, 60000);
    await p.evaluate(() => { document.documentElement.style.scrollBehavior = "auto"; document.querySelector(".mapbox").scrollIntoView({ block: "center" }); }); await p.waitForTimeout(900);
    const box = await p.locator(".mapbox").first().boundingBox();
    const cx = box.x + box.width / 2, cy = box.y + box.height / 2;
    const readStreet = async () => (await p.locator(".mapbox").first().screenshot()).toString("base64");
    await step(p, `${tag} ${mode} one-finger drag`, async () => {
      const a = await cam(p); const sa = mode === "street" ? await readStreet() : 0;
      await drag(p, cdp, cx, cy, 90, 60);
      const z = await cam(p); const sz = mode === "street" ? await readStreet() : 0;
      const moved = mode === "svg" ? a.svg !== z.svg || a.g !== z.g : sa !== sz;
      const pageMoved = a.scrollY !== z.scrollY;
      if (!moved) issue(`${tag} ${mode}: one-finger drag did not move the map`);
      if (pageMoved) issue(`${tag} ${mode}: one-finger drag on the map scrolled the page ${a.scrollY}→${z.scrollY}`);
      await shot(p, `${tag}-touch-${mode}-drag-review`);
      return `moved=${moved} page ${a.scrollY}→${z.scrollY}`;
    });
    await step(p, `${tag} ${mode} pinch zoom in/out`, async () => {
      const a = await cam(p); const sa = mode === "street" ? await readStreet() : 0;
      await pinch(p, cdp, cx, cy, 30, 110);
      const z = await cam(p); const sz = mode === "street" ? await readStreet() : 0;
      const zoomed = mode === "svg" ? a.svg !== z.svg || a.g !== z.g : sa !== sz;
      if (!zoomed) issue(`${tag} ${mode}: pinch did not zoom`);
      const pz = await p.evaluate(() => visualViewport?.scale ?? 1);
      if (pz !== 1) issue(`${tag} ${mode}: pinch zoomed the whole page (scale ${pz})`);
      await pinch(p, cdp, cx, cy, 110, 40);
      return `zoomed=${zoomed} pageScale=${pz} page ${a.scrollY}→${z.scrollY}`;
    });
    await step(p, `${tag} ${mode} tap a ZIP`, async () => {
      const before = await p.locator("[data-tool]").first().innerText();
      await p.touchscreen.tap(cx + 10, cy + 10); await p.waitForTimeout(1500);
      const tip = await p.locator(".map-tip, [role=tooltip]").first().innerText().catch(() => "");
      const after = await p.locator("[data-tool]").first().innerText();
      await shot(p, `${tag}-touch-${mode}-tap-review`);
      return `changed=${before !== after} tip="${tip.replace(/\s+/g, " ").slice(0, 80)}"`;
    });
    await step(p, `${tag} ${mode} swipe outside map scrolls page`, async () => {
      const y0 = await p.evaluate(() => scrollY);
      await drag(p, cdp, 195, 120, 0, -250).catch(() => {});
      const y1 = await p.evaluate(() => scrollY);
      await toTool(p); await p.waitForTimeout(400);
      return `page ${y0}→${y1}`;
    });
  }
  await ctx.close();
}
await touchRun("", async (p) => { await p.waitForSelector('.results[data-status="ready"]', { timeout: 30000 }); await p.fill("#center-0", "77083"); await p.press("#center-0", "Enter"); await p.waitForTimeout(3000); }, "home-390x844-light");
await touchRun("zip-code-map/", async (p) => { await p.fill("#map-search", "77002"); await p.press("#map-search", "Enter"); await p.waitForTimeout(3000); }, "zip-code-map-390x844-light");
await touchRun("zip-codes/il/chicago/", async () => {}, "zip-codes-il-chicago-390x844-light");

await b.close();
log("===== EXTRA done");
