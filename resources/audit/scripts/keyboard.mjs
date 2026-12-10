// Keyboard pass: Tab through each tool page, check focus is visible, on screen, not under the header, no trap.
import { launch, BASE, log, issue, openPage, OUT } from "./pw.mjs";
const b = await launch();
const W = +(process.env.W ?? 1440), H = +(process.env.H ?? 900);
log(`\n===== KEYBOARD ${W}x${H} ${new Date().toISOString()}`);
for (const path of ["", "zip-code-map/", "zip-code-distance/", "county-by-zip-code/", "zip-codes/tx/houston/", "zip-codes/", "about/"]) {
  for (const theme of ["light", "dark"]) {
    const { ctx, p } = await openPage(b, { w: W, h: H, theme });
    await p.goto(BASE + path); await p.waitForTimeout(3000);
    const seen = [], bad = [];
    let first = null, trap = 0;
    await p.keyboard.press("Tab");
    const skip = await p.evaluate(() => { const a = document.activeElement; const r = a.getBoundingClientRect(); return `${a.innerText?.trim()} visible=${r.top >= 0 && r.width > 10}`; });
    for (let i = 0; i < 160; i++) {
      const info = await p.evaluate(() => {
        const a = document.activeElement; if (!a || a === document.body) return null;
        const s = getComputedStyle(a), r = a.getBoundingClientRect();
        const ring = (parseFloat(s.outlineWidth) > 0 && s.outlineStyle !== "none") || (s.boxShadow && s.boxShadow !== "none");
        // custom controls (hidden radio inside a label): check the label instead
        const lab = a.closest("label"); const ls = lab ? getComputedStyle(lab) : null;
        const labRing = ls && ((parseFloat(ls.outlineWidth) > 0 && ls.outlineStyle !== "none") || ls.boxShadow !== "none");
        const box = lab && (+s.opacity === 0 || r.width < 4) ? lab.getBoundingClientRect() : r;
        const hdr = document.querySelector(".hdr")?.getBoundingClientRect();
        const id = (a.id || a.getAttribute("aria-label") || a.innerText || a.value || a.tagName).trim().replace(/\s+/g, " ").slice(0, 30);
        return { id, tag: a.tagName.toLowerCase(), ring: ring || labRing, on: box.bottom > 0 && box.top < innerHeight && box.right > 0 && box.left < innerWidth, underHdr: hdr && hdr.bottom > 0 && box.top < hdr.bottom && box.bottom > hdr.top && !a.closest(".hdr"), inTool: !!a.closest("[data-tool]") };
      });
      if (!info) break;
      const key = info.id + info.tag;
      if (key === first) break; if (!first) first = key;
      if (seen.length && seen[seen.length - 1] === key) { if (++trap > 3) { bad.push("TRAP at " + key); break; } } else trap = 0;
      seen.push(key);
      if (!info.ring) bad.push(`no-ring:${info.tag}"${info.id}"`);
      if (!info.on) bad.push(`offscreen:${info.tag}"${info.id}"`);
      if (info.underHdr) bad.push(`under-header:${info.tag}"${info.id}"`);
      if (bad.length && bad.length < 3 && !info.ring) await p.screenshot({ path: OUT + `${(path || "home").replace(/\//g, "_")}-${W}x${H}-${theme}-focus-not-visible-${bad.length}.png` });
      await p.keyboard.press("Tab"); await p.waitForTimeout(60);
    }
    log(`${path || "home"} ${theme}: skip link: ${skip} | ${seen.length} stops | problems (${bad.length}): ${[...new Set(bad)].slice(0, 25).join(" ")}`);
    if (bad.length) issue(`keyboard ${path || "home"} ${theme}: ${[...new Set(bad)].slice(0, 12).join(" ")}`);
    await ctx.close();
  }
}
await b.close();
