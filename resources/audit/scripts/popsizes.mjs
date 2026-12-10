// Popovers at every size: "?" tips, Map PNG options, Columns – open, inside screen, anchored, close on scroll.
import { launch, BASE, OUT, log, issue, openPage } from "./pw.mjs";
const b = await launch();
const SIZES = [[1920, 1080], [1536, 864], [1366, 768], [1280, 720], [1024, 768], [768, 1024], [390, 844], [360, 740]];
const PAGES = ["", "zip-code-map/#zip=77083", "zip-code-distance/#bulk&list=02108%0A90210%0A10001&from=77002", "county-by-zip-code/?zip=77546", "zip-codes/tx/houston/"];
log(`\n===== POPOVERS ${new Date().toISOString()}`);
for (const [w, h] of SIZES) for (const path of PAGES) {
  const { ctx, p } = await openPage(b, { w, h, theme: w < 800 ? "dark" : "light" });
  await p.goto(BASE + path); await p.waitForTimeout(4000);
  await p.evaluate(() => { document.documentElement.style.scrollBehavior = "auto"; });
  const btns = p.locator("[data-tool] .help-q:visible, [data-tool] [data-export=png]:visible, [data-tool] button:has-text('Columns'):visible");
  const n = await btns.count();
  const res = [];
  for (let i = 0; i < n; i++) {
    const bt = btns.nth(i);
    const name = (await bt.getAttribute("aria-label")) || (await bt.innerText()).trim();
    await bt.scrollIntoViewIfNeeded(); await p.waitForTimeout(300);
    await bt.click().catch(() => {}); await p.waitForTimeout(350);
    const r = await p.evaluate(() => {
      const pop = document.querySelector(":popover-open"); if (!pop) return { open: false };
      const pr = pop.getBoundingClientRect(), vw = document.documentElement.clientWidth;
      const src = document.querySelector(`[popovertarget="${pop.id}"]`).getBoundingClientRect();
      const gap = Math.min(Math.abs(pr.top - src.bottom), Math.abs(src.top - pr.bottom));
      const hOver = Math.max(0, Math.min(pr.right, src.right) - Math.max(pr.left, src.left)) > 0 || Math.abs(pr.left - src.right) < 40 || Math.abs(src.left - pr.right) < 40;
      const tiny = [...pop.querySelectorAll("*")].filter((e) => [...e.childNodes].some((c) => c.nodeType === 3 && c.textContent.trim()) && parseFloat(getComputedStyle(e).fontSize) < 12).length;
      return { open: true, inside: pr.left >= 0 && pr.right <= vw + 0.5 && pr.top >= 0 && pr.bottom <= innerHeight + 0.5, gap: Math.round(gap), near: hOver, w: Math.round(pr.width), h: Math.round(pr.height), vh: innerHeight, tiny, scroll: pop.scrollHeight > pop.clientHeight + 2 };
    });
    let closedOnScroll = null;
    if (r.open) { await p.mouse.move(2, h / 2); await p.mouse.wheel(0, 200); await p.waitForTimeout(400); closedOnScroll = !(await p.evaluate(() => !!document.querySelector(":popover-open"))); await p.keyboard.press("Escape"); }
    const ok = r.open && r.inside && r.gap <= 40 && r.near && !r.tiny && closedOnScroll;
    res.push(`${ok ? "ok" : "BAD"} ${name.slice(0, 22)} ${JSON.stringify(r)} scrollClose=${closedOnScroll}`);
    if (!ok) {
      const file = `${(path.split(/[#?]/)[0] || "home").replace(/\/$/, "").replace(/\//g, "_")}-${w}x${h}-${w < 800 ? "dark" : "light"}-popover-${i}.png`;
      await bt.click().catch(() => {}); await p.waitForTimeout(350); await p.screenshot({ path: OUT + file }); await p.keyboard.press("Escape");
      issue(`popover ${path} ${w}x${h} "${name}" ${JSON.stringify(r)} scrollClose=${closedOnScroll} → ${file}`);
    }
  }
  log(`${w}x${h} ${path}: ${n} popovers; ${res.filter((x) => x.startsWith("BAD")).length} bad`);
  await ctx.close();
}
await b.close();
