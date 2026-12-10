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

// ---------- #3 / #24 Radius at the narrow 3-column width ----------
// 1009 = 1024 minus a classic scrollbar (headless Chrome has none).
for (const w of [1024, 1009]) {
  const { ctx, p } = await open({ viewport: { width: w, height: 768 } });
  await p.goto(BASE);
  await p.waitForSelector(HOME_READY);
  const r = await p.evaluate(() => {
    const fs = document.querySelector(".centers-fs");
    const row = fs.querySelector(".center-list ~ .row");
    const loc = document.querySelector('button[aria-label="Use my location"]');
    return {
      rowSide: row.scrollWidth > row.clientWidth + 1,
      locInside:
        loc.getBoundingClientRect().right <=
        fs.getBoundingClientRect().right + 0.5,
    };
  });
  check(
    `#3 ${w}px: "Add center" row fits, "Use my location" inside`,
    !r.rowSide && r.locInside,
    JSON.stringify(r),
  );
  const lone = await p.evaluate(() =>
    [...document.querySelectorAll("[data-tool] .totals dt")]
      .filter((d) => d.querySelector("button"))
      .filter((d) => {
        const b = d.querySelector("button").getBoundingClientRect();
        const t = d.querySelector(".lbl-end").getBoundingClientRect();
        return b.top > t.top + 4 || d.scrollWidth > d.clientWidth + 1;
      })
      .map((d) => d.textContent),
  );
  check(
    `#24 ${w}px: every stats "?" on its label line`,
    lone.length === 0,
    lone.join(),
  );
  await ctx.close();
}

await browser.close();
process.exit(failCount() ? 1 : 0);
