// Layout sweep: every sitemap page + 404 at 9 sizes, light + dark, headed Chrome.
// Usage: node sweep.mjs [sizeIndex,sizeIndex,...]  (resumes from sweep-results.json)
import { launch, BASE, OUT, country, track } from "./pw.mjs";
import { readFileSync, writeFileSync, existsSync } from "node:fs";

const SIZES = [
  [1920, 1080], [1536, 864], [1440, 900], [1366, 768], [1280, 720],
  [1024, 768], [768, 1024], [390, 844], [360, 740],
];
const PATHS = [
  "", "zip-code-map/", "zip-code-distance/", "county-by-zip-code/", "zip-codes/",
  "data-sources/", "about/", "contact/", "privacy/", "terms/",
  "zip-codes/ca/", "zip-codes/tx/", "zip-codes/fl/", "zip-codes/ny/", "zip-codes/nj/",
  "zip-codes/ny/new-york/", "zip-codes/il/chicago/", "zip-codes/tx/dallas/", "zip-codes/ga/atlanta/",
  "zip-codes/ca/los-angeles/", "zip-codes/fl/orlando/", "zip-codes/fl/miami/", "zip-codes/tn/nashville/",
  "zip-codes/nv/las-vegas/", "zip-codes/tx/houston/", "zip-codes/az/phoenix/", "zip-codes/wa/seattle/",
  "zip-codes/ca/san-diego/", "zip-codes/tx/austin/", "zip-codes/tx/san-antonio/", "no-such-page-audit/",
];
const SCROLL_OK = JSON.parse(readFileSync("g:/Websites/03 - Tools_website/areazips.com/frontend/lib/ui/fit-rules.json", "utf8")).scrollOk;
const RES = new URL(`./sweep-results-${process.argv[2] ?? "all"}.json`, import.meta.url);
const results = existsSync(RES) ? JSON.parse(readFileSync(RES, "utf8")) : {};
const save = () => writeFileSync(RES, JSON.stringify(results, null, 1));
const slug = (p) => (p === "" ? "home" : p.replace(/\/$/, "").replace(/\//g, "_"));
const shots = new Map();

/** Runs in the page: layout checks of the current state (whole document + the visible screen). */
function measure(scrollOk) {
  const vw = document.documentElement.clientWidth, vh = innerHeight;
  const name = (e) => {
    const parts = [];
    for (let n = e, i = 0; n && n !== document.body && i < 3; n = n.parentElement, i++) {
      let s = n.tagName.toLowerCase();
      if (n.id) s += "#" + n.id;
      else if (typeof n.className === "string" && n.className.trim()) s += "." + n.className.trim().split(/\s+/).slice(0, 2).join(".");
      parts.unshift(s);
    }
    const t = (e.innerText || e.getAttribute("aria-label") || "").trim().replace(/\s+/g, " ").slice(0, 30);
    return parts.join(">") + (t ? ` "${t}"` : "");
  };
  const shown = (e) => {
    const s = getComputedStyle(e);
    if (s.visibility === "hidden" || s.display === "none" || +s.opacity === 0) return false;
    const r = e.getBoundingClientRect();
    return r.width > 1 && r.height > 1;
  };
  const inMap = (e) => !!e.closest("svg, .maplibregl-map, .street, canvas");
  const srOnly = (e) => !!e.closest(".sr-only, .skip-link, .skip");
  const out = { hscroll: document.documentElement.scrollWidth - vw, offscreen: [], tiny: [], small12: [], cut: [], scrolls: [], toolH: null, vh };
  const all = document.body.querySelectorAll("*");
  for (const e of all) {
    if (!shown(e) || srOnly(e)) continue;
    const r = e.getBoundingClientRect();
    if ((r.right > vw + 1 || r.left < -1) && !inMap(e)) {
      let clipped = false;
      for (let a = e.parentElement; a && a !== document.documentElement; a = a.parentElement) {
        const s = getComputedStyle(a);
        if (a !== document.body && (s.overflowX !== "visible" || s.position === "fixed")) { clipped = true; break; }
      }
      if (!clipped && getComputedStyle(e).position !== "fixed") out.offscreen.push(name(e) + ` [${Math.round(r.left)}..${Math.round(r.right)} of ${vw}]`);
    }
    const s = getComputedStyle(e);
    const scrollY = /(auto|scroll)/.test(s.overflowY) && e.scrollHeight > e.clientHeight + 2;
    const scrollX = /(auto|scroll)/.test(s.overflowX) && e.scrollWidth > e.clientWidth + 2;
    if ((scrollY || scrollX) && e !== document.body && !e.closest("[popover]")) {
      const ok = scrollOk.some((q) => e.matches(q) || e.closest(q));
      out.scrolls.push({ el: name(e), y: scrollY, x: scrollX, ok, h: Math.round(r.height) });
    }
    const hasText = [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
    if (hasText && !inMap(e)) {
      const fs = parseFloat(s.fontSize);
      if (fs < 12) out.tiny.push(`${fs}px ` + name(e));
      else if (fs < 13) out.small12.push(`${fs}px ` + name(e));
      const cutX = /(hidden|clip)/.test(s.overflowX) && e.scrollWidth > e.clientWidth + 1;
      const cutY = /(hidden|clip)/.test(s.overflowY) && e.scrollHeight > e.clientHeight + 2 && s.webkitLineClamp === "none";
      if ((cutX && s.textOverflow !== "ellipsis") || cutY) out.cut.push(name(e) + (cutY ? " (vertical)" : ""));
    }
  }
  const tool = document.querySelector("[data-tool]");
  if (tool) out.toolH = Math.round(tool.getBoundingClientRect().height);
  out.theme = document.documentElement.dataset.theme ?? "";
  out.h1 = document.querySelectorAll("h1").length;
  return out;
}

/** Runs in the page: interactive elements in the screen whose centre is covered by something else. */
function covered() {
  const vw = document.documentElement.clientWidth, vh = innerHeight;
  const res = [];
  for (const e of document.querySelectorAll("a[href], button, input, select, textarea, summary")) {
    const s = getComputedStyle(e);
    if (s.visibility === "hidden" || s.display === "none" || +s.opacity === 0 || e.closest(".sr-only, [popover]:not(:popover-open)")) continue;
    const r = e.getBoundingClientRect();
    if (r.width < 4 || r.height < 4 || r.top < 0 || r.bottom > vh || r.left < 0 || r.right > vw) continue;
    const x = r.left + r.width / 2, y = r.top + r.height / 2;
    let outside = false; // scrolled away inside a scroll box: not a real cover
    for (let a = e.parentElement; a && a !== document.body; a = a.parentElement) {
      if (getComputedStyle(a).overflow === "visible") continue;
      const c = a.getBoundingClientRect();
      if (x < c.left || x > c.right || y < c.top || y > c.bottom) { outside = true; break; }
    }
    if (outside) continue;
    const top = document.elementFromPoint(x, y);
    if (top && getComputedStyle(top.closest("th, thead") ?? top).position === "sticky") continue;
    if (!top || e.contains(top) || top.contains(e) || top.closest("label")?.contains(e) || e.closest("label")?.contains(top)) continue;
    const tag = top.tagName.toLowerCase() + (typeof top.className === "string" && top.className ? "." + top.className.split(" ")[0] : "");
    res.push(`${e.tagName.toLowerCase()} "${(e.innerText || e.getAttribute("aria-label") || e.id || "").trim().slice(0, 30)}" under ${tag}`);
  }
  return res;
}

async function shoot(p, key, kind, selText) {
  const k = key.split("|")[0] + kind + key.split("|")[2];
  const n = shots.get(k) ?? 0;
  if (n >= 2) return null;
  shots.set(k, n + 1);
  const file = `${key.replace(/\|/g, "-")}-${kind}.png`;
  await p.screenshot({ path: OUT + file }).catch(() => {});
  return file;
}

const pick = process.argv[2] ? process.argv[2].split(",").map(Number) : SIZES.map((_, i) => i);
const b = await launch();
for (const i of pick) {
  const [w, h] = SIZES[i];
  for (const theme of ["light", "dark"]) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, colorScheme: theme, isMobile: w < 500, hasTouch: w < 800, deviceScaleFactor: 1 });
    await country(ctx, "US");
    const p = await ctx.newPage();
    track(p);
    for (const path of PATHS.filter((x) => !process.env.ONLY || process.env.ONLY.split(",").includes(x || "home"))) {
      const key = `${slug(path)}|${w}x${h}|${theme}`;
      if (results[key]) continue;
      p.errs.length = 0; p.fails.length = 0;
      const r = { issues: [] };
      try {
        await p.goto(BASE + path, { waitUntil: "load", timeout: 45000 });
        await p.waitForLoadState("networkidle", { timeout: 15000 }).catch(() => {});
        await p.evaluate(() => (document.documentElement.style.scrollBehavior = "auto"));
        const coveredAll = new Set();
        const docH = await p.evaluate(() => document.documentElement.scrollHeight);
        for (let y = 0; y < docH; y += Math.round(h * 0.9)) {
          await p.evaluate((v) => scrollTo(0, v), y);
          await p.waitForTimeout(250);
          for (const c of await p.evaluate(covered)) coveredAll.add(c);
        }
        await p.waitForLoadState("networkidle", { timeout: 10000 }).catch(() => {});
        // Tool in view (like a visitor that jumped to it), then measure.
        await p.evaluate(() => { const t = document.querySelector("[data-tool]"); scrollTo(0, t ? t.getBoundingClientRect().top + scrollY - 8 : 0); });
        await p.waitForTimeout(700);
        const m = await p.evaluate(measure, SCROLL_OK);
        for (const c of await p.evaluate(covered)) coveredAll.add(c);
        Object.assign(r, m, { covered: [...coveredAll], errs: [...p.errs], fails: [...p.fails] });
        if (m.theme !== theme) r.issues.push(`theme is "${m.theme}"`);
        if (m.hscroll > 0) r.issues.push("hscroll " + m.hscroll), (r.shot = await shoot(p, key, "hscroll"));
        if (m.offscreen.length) r.issues.push("offscreen"), await shoot(p, key, "offscreen");
        if (m.tiny.length) r.issues.push("tiny-text");
        if (m.cut.length) r.issues.push("cut-text");
        if (m.scrolls.some((s) => !s.ok)) r.issues.push("inner-scroll"), await shoot(p, key, "inner-scroll");
        if (m.toolH && w >= 1024 && m.toolH > h) r.issues.push(`tool ${m.toolH} > ${h}`), await shoot(p, key, "tool-too-tall");
        if (r.covered.length) r.issues.push("covered");
        if (r.errs.length) r.issues.push("console");
        if (r.fails.length) r.issues.push("net-fail");
        if (m.h1 !== 1) r.issues.push("h1=" + m.h1);
        // Viewport screenshot of the tool area for review.
        await p.screenshot({ path: `C:/Users/suleman/AppData/Local/Temp/claude/s/802292316205/scratchpad/sweep/${key.replace(/\|/g, "-")}.png` }).catch(() => {});
      } catch (e) {
        r.issues.push("FAILED " + String(e).slice(0, 200));
      }
      results[key] = r;
      save();
      console.log(key, r.issues.join(", ") || "ok");
    }
    await ctx.close();
  }
}
await b.close();
