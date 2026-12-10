// Before / after checks for the GUI-audit fixes. Usage:
//   BASE=https://areazips.com/ WHEN=before node verify.mjs 8 3     (live = before)
//   BASE=http://localhost:3005/ WHEN=after node verify.mjs 8 3     (dev / local build = after)
// Screenshots: resources/audit/gui/{page}-{size}-{theme}-{issue}-{before|after}.png
import { launch, BASE, OUT, log, openPage } from "./pw.mjs";

const WHEN = process.env.WHEN ?? "after";
const want = process.argv.slice(2);
const b = await launch();
log(`\n===== VERIFY ${WHEN} ${BASE} ${want.join(",")} ${new Date().toISOString()}`);
const res = (n, ok, info = "") => log(`${ok ? "OK  " : "BAD "} #${n} ${WHEN} ${info}`);
const toTool = (p) => p.evaluate(() => { document.documentElement.style.scrollBehavior = "auto"; scrollTo(0, document.querySelector("[data-tool]").getBoundingClientRect().top + scrollY - 8); });
const snap = (p, name, clip) => p.screenshot({ path: `${OUT}${name}-${WHEN}.png`, ...(clip ? { clip } : {}) }).catch(() => {});
const pad = (r, m = 12) => ({ x: Math.max(0, r.x - m), y: Math.max(0, r.y - m), width: r.width + 2 * m, height: r.height + 2 * m });

export const CHECKS = {
  /** B: paste list with 2 centers (one a map point) at 1440 and 1024: readable center names, distance visible. */
  async B() {
    for (const [w, h] of [[1440, 900], [1024, 768]]) {
      const { ctx, p } = await openPage(b, { w, h });
      await p.goto(BASE); await p.waitForSelector('.results[data-status="ready"]', { timeout: 60000 }); await toTool(p);
      await p.click('button:has-text("center (1/")'); await p.fill("#center-1", "29.78, -95.55"); await p.press("#center-1", "Enter"); await p.waitForTimeout(2500);
      await p.click("#pane-tab-paste");
      await p.fill("#paste-in", "77001 77002 77003 77084 77450 77494 77002"); await p.click('button:has-text("Check distances")'); await p.waitForTimeout(2500);
      const r = await p.evaluate(() => { const box = document.querySelector(".paste-out"); const d = box.querySelectorAll("th")[1].getBoundingClientRect(); return { text: box.innerText.replace(/\s+/g, " ").slice(0, 260), coords: /-?\d+\.\d+,\s*-?\d+\.\d+/.test(box.textContent), side: box.scrollWidth > box.clientWidth + 1, distInside: d.right <= box.getBoundingClientRect().right + 0.5 }; });
      res("B", !r.coords && !r.side && r.distInside, `${w}x${h} ${JSON.stringify(r)}`);
      await p.locator(".paste-out").screenshot({ path: `${OUT}home-${w}x${h}-light-B-paste-centers-${WHEN}.png` });
      await ctx.close();
    }
  },
  /** A: a bare name in several states → "Did you mean" list (largest first, ZIP counts) in all 4 tools; "City, ST" → no list. */
  async A() {
    const { ctx, p } = await openPage(b, { w: 1440, h: 900 });
    const list = () => p.evaluate(() => [...document.querySelectorAll("[data-tool] .choices .choice")].map((b) => b.innerText.replace(/\s+/g, " ").trim()));
    const tools = [
      ["home", "", async (q) => { await p.fill("#center-0", q); await p.press("#center-0", "Enter"); }, '.results[data-status="ready"]'],
      ["zip-code-distance", "zip-code-distance/", async (q) => { await p.fill("#from", q); await p.fill("#to", "77002"); await p.click('button:has-text("Find distance")'); }, ".resultbox .big"],
      ["zip-code-map", "zip-code-map/", async (q) => { await p.fill("#map-search", q); await p.press("#map-search", "Enter"); }, "#map-search"],
      ["county-by-zip-code", "county-by-zip-code/", async (q) => { await p.fill("#county-zip", q); await p.click('button:has-text("Find county")'); }, '.countybox[data-status="ready"]'],
    ];
    for (const [name, path, type, ready] of tools) {
      await p.goto(BASE + path); await p.waitForSelector(ready, { timeout: 60000 }).catch(() => {}); await p.waitForTimeout(1500); await toTool(p);
      for (const q of ["Springfield", "Portland"]) {
        await type(q); await p.waitForTimeout(3500);
        const l = await list();
        res("A", l.length >= 2 && l.every((x) => /, [A-Z]{2} \d/.test(x)), `${name} "${q}" → ${l.join(" | ")}`);
        if (q === "Springfield") await snap(p, `${name}-1440x900-light-A-did-you-mean`, { x: 0, y: 0, width: 1440, height: 640 });
      }
      await type("Springfield, IL"); await p.waitForTimeout(3500);
      const l2 = await list();
      const shown = await p.evaluate(() => document.querySelector("[data-tool] .choices .cap")?.textContent ?? "");
      res("A", name === "county-by-zip-code" ? /ZIP codes in Springfield, IL/.test(shown) : l2.length === 0, `${name} "Springfield, IL" → list "${shown}" ${l2.length}`);
      // Pick from the list (bare name again, first choice).
      await type("Portland"); await p.waitForTimeout(3500);
      const first = await p.locator("[data-tool] .choices .choice").first().getAttribute("data-choice");
      await p.locator("[data-tool] .choices .choice").first().click(); await p.waitForTimeout(3500);
      const after = await p.evaluate(() => ({ choices: document.querySelectorAll("[data-tool] .choices .choice").length, err: [...document.querySelectorAll("[data-tool] [role=alert]")].map((e) => e.textContent).join(" ") }));
      res("A", name === "county-by-zip-code" ? after.choices > 0 : after.choices === 0 && !after.err, `${name} pick "${first}" → ${JSON.stringify(after)}`);
    }
    res("A", p.errs.length === 0, `console: ${p.errs.slice(0, 2).join(" | ")}`);
    await ctx.close();
  },
  /** Data sources table fits 1024 (no sideways scroll); host names break at dots only. */
  async 6() {
    for (const theme of ["light", "dark"]) {
      const { ctx, p } = await openPage(b, { w: 1024, h: 768, theme });
      await p.goto(BASE + "data-sources/"); await p.waitForTimeout(1200);
      const r = await p.evaluate(() => { const w = document.querySelector(".dtable-wrap"); return { side: w.scrollWidth > w.clientWidth + 1 }; });
      res(6, !r.side, `1024 ${theme} ${JSON.stringify(r)}`);
      await p.locator(".dtable-wrap").screenshot({ path: `${OUT}data-sources-1024x768-${theme}-6-table-${WHEN}.png` });
      await ctx.close();
    }
  },
  /** PNG popover says roads are not in the picture while the street map is on (and only then). */
  async 26() {
    const { ctx, p } = await openPage(b, { w: 1440, h: 900 });
    await p.goto(BASE); await p.waitForSelector('.results[data-status="ready"]', { timeout: 60000 }); await toTool(p);
    const note = async () => { await p.locator('[data-tool] [data-export="png"]:visible').first().click(); await p.waitForTimeout(300); const v = await p.evaluate(() => { const n = document.querySelector(":popover-open .png-street-note"); const pop = document.querySelector(":popover-open").getBoundingClientRect(); return { shown: !!n && n.getClientRects().length > 0, inside: pop.bottom <= innerHeight && pop.top >= 0 }; }); return v; };
    const off = await note(); await p.keyboard.press("Escape");
    await p.locator("[data-street]").first().click(); await p.waitForSelector(".maplibregl-canvas", { timeout: 30000 }); await p.waitForTimeout(3000);
    const on = await note();
    const pop = await p.locator(":popover-open").boundingBox();
    await snap(p, "home-1440x900-light-26-png-popover-street", pad(pop, 16));
    res(26, !off.shown && on.shown && on.inside, `svg ${JSON.stringify(off)} street ${JSON.stringify(on)}`);
    await ctx.close();
  },
  /** Hub tile map: no text under 12 px, names never cut. */
  async 5() {
    for (const [w, h, theme] of [[1440, 900, "light"], [768, 1024, "dark"], [390, 844, "light"], [360, 740, "dark"]]) {
      const { ctx, p } = await openPage(b, { w, h, theme });
      await p.goto(BASE + "zip-codes/"); await p.waitForTimeout(1500);
      const r = await p.evaluate(() => {
        const els = [...document.querySelectorAll(".tiles .t, .tiles .t small")].filter((e) => e.offsetParent && e.getClientRects().length);
        const sizes = els.map((e) => parseFloat(getComputedStyle(e).fontSize));
        const cut = [...document.querySelectorAll(".tiles .t small")].filter((s) => s.offsetParent && s.scrollWidth > s.clientWidth + 1).map((s) => s.textContent);
        return { min: Math.min(...sizes), cut };
      });
      res(5, r.min >= 12 && !r.cut.length, `${w}x${h} ${theme} ${JSON.stringify(r)}`);
      await p.locator(".tiles").screenshot({ path: `${OUT}zip-codes-${w}x${h}-${theme}-5-tile-labels-${WHEN}.png` });
      await ctx.close();
    }
  },
  /** Phone menu: after opening with the keyboard, focus is in the menu links; #22 back-to-top by keyboard → skip link. */
  async 21() {
    for (const theme of ["light", "dark"]) {
      const { ctx, p } = await openPage(b, { w: 390, h: 844, theme });
      await p.goto(BASE + "about/"); await p.waitForTimeout(1500);
      await p.focus("button.menu-btn"); await p.keyboard.press("Enter"); await p.waitForTimeout(400);
      const a = await p.evaluate(() => ({ el: document.activeElement?.textContent?.trim(), inNav: !!document.activeElement?.closest("#main-nav") }));
      await p.keyboard.press("Tab"); await p.waitForTimeout(150);
      const t = await p.evaluate(() => ({ el: document.activeElement?.textContent?.trim(), inNav: !!document.activeElement?.closest("#main-nav") }));
      res(21, a.inNav && t.inNav, `390 ${theme} open→${JSON.stringify(a)} Tab→${JSON.stringify(t)}`);
      await snap(p, `about-390x844-${theme}-21-menu-focus`, { x: 0, y: 0, width: 390, height: 520 });
      await p.keyboard.press("Escape"); await p.waitForTimeout(300);
      await p.evaluate(() => { document.documentElement.style.scrollBehavior = "auto"; scrollTo(0, document.body.scrollHeight); }); await p.waitForTimeout(800);
      await p.focus("button.to-top"); await p.keyboard.press("Enter"); await p.waitForTimeout(1200);
      const f = await p.evaluate(() => ({ y: Math.round(scrollY), el: document.activeElement?.className || document.activeElement?.tagName }));
      res(22, f.y === 0 && f.el === "skip", `390 ${theme} back-to-top by keyboard → ${JSON.stringify(f)}`);
      await ctx.close();
    }
  },
  /** Radius paste list: distance column visible without sideways scroll; repeats counted. */
  async 11() {
    for (const [w, h] of [[1440, 900], [1280, 720]]) {
      const { ctx, p } = await openPage(b, { w, h });
      await p.goto(BASE); await p.waitForSelector('.results[data-status="ready"]', { timeout: 60000 }); await toTool(p);
      await p.click("#pane-tab-paste");
      const z = []; for (let i = 0; i < 1000; i++) z.push(String(77001 + (i % 600)));
      await p.fill("#paste-in", z.join("\n")); await p.click('button:has-text("Check distances")'); await p.waitForTimeout(3000);
      const r = await p.evaluate(() => {
        const box = document.querySelector(".paste-out"); const th = [...box.querySelectorAll("th")];
        const dist = th.find((t) => /^(mi|km|miles|kilometers)/i.test(t.textContent.trim()));
        const br = box.getBoundingClientRect(), dr = dist?.getBoundingClientRect();
        return { heads: th.map((t) => t.textContent.trim()).join("|"), distVisible: !!dr && dr.right <= br.right + 0.5, side: box.scrollWidth > box.clientWidth + 1, status: box.querySelector("[role=status]").textContent };
      });
      res(11, r.distVisible && !r.side, `${w}x${h} ${JSON.stringify(r)}`);
      res(12, /repeated/.test(r.status), `${w}x${h} ${r.status}`);
      await p.locator(".paste-out").screenshot({ path: `${OUT}home-${w}x${h}-light-11-paste-results-${WHEN}.png` });
      await ctx.close();
    }
  },
  /** Distance: bare city name shows the picked state + "Also in"; km share link; "1 mile" / "(max)". */
  async 14() {
    const { ctx, p } = await openPage(b, { w: 1440, h: 900 });
    const find = async (a, z) => { await p.fill("#from", a); await p.fill("#to", z); await p.click('button:has-text("Find distance")'); await p.waitForTimeout(2500); };
    await p.goto(BASE + "zip-code-distance/"); await p.waitForTimeout(3000); await toTool(p);
    await find("Springfield", "77002");
    const f = await p.evaluate(() => ({ field: document.querySelector("#from").value, note: document.querySelector("#from-note")?.textContent ?? null }));
    res(14, /, [A-Z]{2}$/.test(f.field) && /Also in/.test(f.note ?? ""), JSON.stringify(f));
    await snap(p, "zip-code-distance-1440x900-light-14-ambiguous-city", { x: 0, y: 0, width: 1440, height: 520 });
    await p.check('input[name="dunit"][value="km"]', { force: true }); await p.waitForTimeout(500);
    await find("90210", "02108");
    await p.locator('[data-tool] [data-export="share"]:visible').first().click(); await p.waitForTimeout(500);
    const link = await p.evaluate(() => navigator.clipboard.readText());
    const p2 = await ctx.newPage(); await p2.goto(link); await p2.waitForTimeout(4000);
    const km = await p2.evaluate(() => ({ checked: document.querySelector('input[name="dunit"]:checked')?.value, big: document.querySelector(".resultbox .big")?.textContent }));
    await p2.close();
    res(15, /u=km/.test(link) && km.checked === "km" && /km|kilomet/i.test(km.big ?? ""), `${link} → ${JSON.stringify(km)}`);
    await find("77002", "77010");
    const one = await p.locator(".resultbox .dact a").first().innerText();
    await find("90210", "02108");
    const max = await p.locator(".resultbox .dact a").first().innerText();
    res(16, /within 1 mile of/.test(one) && /\(max\)/.test(max), `"${one.trim()}" | "${max.trim()}"`);
    await ctx.close();
  },
  /** Distance + county: a wrong input clears the old result (no Copy / Share on it); #18 county empty text. */
  async 13() {
    const { ctx, p } = await openPage(b, { w: 1440, h: 900 });
    await p.goto(BASE + "zip-code-distance/"); await p.waitForTimeout(3000);
    await p.fill("#from", "77002"); await p.fill("#to", "10001"); await p.click('button:has-text("Find distance")'); await p.waitForTimeout(2000);
    await toTool(p);
    const okBefore = await p.locator(".resultbox .big").count();
    await p.fill("#from", "00000"); await p.click('button:has-text("Find distance")'); await p.waitForTimeout(2000);
    const d = await p.evaluate(() => ({ big: !!document.querySelector(".resultbox .big"), copy: !!document.querySelector('[data-tool] [data-export="copy-result"]:not([disabled])'), err: document.querySelector("#from-err, [id$=from-err]")?.textContent }));
    res(13, okBefore && !d.big && !d.copy && d.err, `distance ${JSON.stringify(d)}`);
    await snap(p, "zip-code-distance-1440x900-light-13-error-clears-result");
    await p.goto(BASE + "county-by-zip-code/"); await p.waitForSelector('.countybox[data-status="ready"]', { timeout: 60000 });
    await toTool(p);
    for (const v of ["00000", ""]) {
      await p.fill("#county-zip", v); await p.click('button:has-text("Find county")'); await p.waitForTimeout(2000);
      const c = await p.evaluate(() => ({ card: !!document.querySelector(".countybox .big-name"), copy: !!document.querySelector('[data-tool] [data-export="copy-result"]'), err: document.querySelector("#county-zip-err")?.textContent }));
      res(v ? 13 : 18, v ? !c.card && !c.copy && c.err : /5-digit/.test(c.err ?? ""), `county "${v}" ${JSON.stringify(c)}`);
      if (v) await snap(p, "county-by-zip-code-1440x900-light-13-error-clears-result");
    }
    await ctx.close();
  },
  /** County result card on phones / tablet: no inner scroll in shares, links not under the export bar. */
  async 1() {
    for (const [w, h, theme] of [[390, 844, "light"], [360, 740, "dark"], [768, 1024, "light"]]) {
      const { ctx, p } = await openPage(b, { w, h, theme });
      await p.goto(BASE + "county-by-zip-code/"); await p.waitForSelector('.countybox[data-status="ready"]', { timeout: 60000 }); await p.waitForTimeout(800);
      const r = await p.evaluate(() => {
        const sb = document.querySelector(".countybox > .share-box");
        const scrolls = [...document.querySelectorAll("[data-tool] *")].filter((e) => { const cs = getComputedStyle(e); return /auto|scroll/.test(cs.overflowY) && e.scrollHeight > e.clientHeight + 1 && e.clientHeight > 0 && !e.matches(".tbl-wrap, .county-zips-body, textarea"); }).map((e) => e.className.toString().slice(0, 30));
        const links = [...document.querySelectorAll(".countybox .dact a, .countybox .dact button")];
        document.documentElement.style.scrollBehavior = "auto"; const covered = links.filter((a) => { a.scrollIntoView({ block: "center", behavior: "instant" }); const r = a.getBoundingClientRect(); const el = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return !(el && (el === a || a.contains(el))); }).map((a) => a.innerText.trim());
        return { shareScroll: sb ? sb.scrollHeight > sb.clientHeight + 1 : null, scrolls, links: links.length, covered };
      });
      res(w === 768 ? 2 : 1, !r.shareScroll && !r.scrolls.length && r.links > 0 && !r.covered.length, `${w}x${h} ${theme} ${JSON.stringify(r)}`);
      const box = await p.locator(".countybox").boundingBox();
      await p.evaluate(() => { document.documentElement.style.scrollBehavior = "auto"; document.querySelector(".countybox").scrollIntoView({ block: "start" }); scrollBy(0, -10); });
      await p.waitForTimeout(400);
      await snap(p, `county-by-zip-code-${w}x${h}-${theme}-${w === 768 ? 2 : 1}-result-card`);
      await ctx.close();
    }
  },
  /** Radius left panel at 1024: no sideways scroll, "Use my location" inside; #24 "?" on the label line. */
  async 3() {
    for (const theme of ["light", "dark"]) {
      const { ctx, p } = await openPage(b, { w: 1024, h: 768, theme });
      await p.goto(BASE); await p.waitForSelector('.results[data-status="ready"]', { timeout: 60000 }); await p.waitForTimeout(800);
      await toTool(p);
      const r = await p.evaluate(() => {
        const panel = document.querySelector(".centers-fs, .center-list").closest(".split-left, aside, .panel, [class*=left]");
        const loc = document.querySelector('button[aria-label="Use my location"]').getBoundingClientRect();
        const fs = document.querySelector(".center-list").closest("fieldset").getBoundingClientRect();
        return { panelSide: panel ? panel.scrollWidth > panel.clientWidth + 1 : null, locInside: loc.right <= fs.right + 0.5 };
      });
      res(3, !r.panelSide && r.locInside, `1024x768 ${theme} ${JSON.stringify(r)}`);
      const q = await p.evaluate(() => [...document.querySelectorAll("[data-tool] .totals dt")].filter((d) => d.querySelector("button")).map((d) => { const b = d.querySelector("button").getBoundingClientRect(); const dr = d.getBoundingClientRect(); return b.top - dr.top < 8; }));
      res(24, q.every(Boolean), `1024x768 ${theme} "?" on label line ${q}`);
      await snap(p, `home-1024x768-${theme}-3-24-left-panel-stats`, { x: 0, y: 0, width: 1024, height: 330 });
      await ctx.close();
    }
  },
  /** Radius center error visible (not clipped in the center list) at wide screens. */
  async 8() {
    for (const [w, h] of [[1440, 900], [1024, 768]]) {
      const { ctx, p } = await openPage(b, { w, h });
      await p.goto(BASE); await p.waitForSelector('.results[data-status="ready"]', { timeout: 60000 });
      await toTool(p);
      for (const q of ["00000", "Portland"]) {
        await p.fill("#center-0", q); await p.press("#center-0", "Enter"); await p.waitForTimeout(1500);
        const r = await p.evaluate(() => {
          const e = document.querySelector(".center-list .err"), l = document.querySelector(".center-list");
          if (!e) return { err: false };
          const er = e.getBoundingClientRect(), lr = l.getBoundingClientRect();
          return { err: true, text: e.innerText, inside: er.bottom <= lr.bottom + 0.5 && er.top >= lr.top - 0.5, scrolls: l.scrollHeight > l.clientHeight + 1 };
        });
        res(8, r.err && r.inside && !r.scrolls, `${w}x${h} "${q}" ${JSON.stringify(r)}`);
      }
      const fs = await p.locator(".center-list").evaluate((e) => { const r = e.closest("fieldset").getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; });
      await snap(p, `home-${w}x${h}-light-8-center-error`, pad(fs));
      await ctx.close();
    }
  },
};

for (const n of want) {
  if (!CHECKS[n]) { log(`no check for #${n}`); continue; }
  try { await CHECKS[n](); } catch (e) { log(`ERR #${n} ${String(e.message ?? e).split("\n")[0]}`); }
}
await b.close();
