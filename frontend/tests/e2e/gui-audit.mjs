// Fixes from the live GUI audit (resources/docs/GUI-AUDIT.md), one block per
// high / medium issue, so none of them can come back.
import { BASE, browser, check, failCount, open, toTool } from "./helpers.mjs";

const HOME_READY = '.results[data-status="ready"]';

// ---------- #8 Radius: the center-field error is readable on wide screens ----------
for (const [w, h] of [
  [1440, 900],
  [1024, 768],
]) {
  const { ctx, p } = await open({ viewport: { width: w, height: h } });
  await p.goto(BASE);
  await p.waitForSelector(HOME_READY);
  await toTool(p);
  await p.fill("#center-0", "00000");
  await p.press("#center-0", "Enter");
  await p.waitForSelector(".center-list .err");
  const r = await p.evaluate(() => {
    const e = document.querySelector(".center-list .err");
    const l = document.querySelector(".center-list");
    const er = e.getBoundingClientRect();
    const lr = l.getBoundingClientRect();
    return {
      inside: er.top >= lr.top - 0.5 && er.bottom <= lr.bottom + 0.5,
      scrolls: l.scrollHeight > l.clientHeight + 1,
    };
  });
  check(
    `#8 ${w}px: center error fully visible, no inner scroll`,
    r.inside && !r.scrolls,
    JSON.stringify(r),
  );
  check(`#8 ${w}px: no console errors`, p.errors.length === 0, p.errors[0]);
  await ctx.close();
}

await browser.close();
process.exit(failCount() ? 1 : 0);
