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
