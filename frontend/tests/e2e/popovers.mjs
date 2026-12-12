// Popovers ("?" tips, Map PNG options, Columns menu): open next to their button,
// fully inside the screen (not under the scrollbar) and the tool box, close on
// page scroll, outside click and Esc. Also the credits rule: footer = 2 short
// lines, one short note under each tool, no OpenStreetMap line outside the
// street map. Screenshots: pop-*.png, credits-*.png.
import { BASE, browser, check, failCount, open } from "./helpers.mjs";

/** Popover box vs screen (without scrollbar) and its tool box. */
const where = (sel) => {
  const el = document.querySelector(`${sel}:popover-open`);
  if (!el) return { open: false };
  const r = el.getBoundingClientRect();
  const w = document.documentElement.clientWidth;
  const h = document.documentElement.clientHeight;
  const t = document.querySelector("[data-tool]").getBoundingClientRect();
  return {
    open: true,
    inScreen: r.left >= 0 && r.top >= 0 && r.right <= w && r.bottom <= h,
    inTool:
      r.left >= t.left &&
      r.right <= t.right &&
      (r.top >= t.top || t.top < 0) &&
      (r.bottom <= t.bottom || t.bottom > h),
  };
};

async function popCase(p, name, openIt, sel) {
  await openIt();
  await p.waitForSelector(`${sel}:popover-open`);
  const r = await p.evaluate(where, sel);
  check(
    `${name}: opens inside the screen and the tool box`,
    r.inScreen && r.inTool,
    JSON.stringify(r),
  );
  await p.screenshot({ path: `pop-${name.replace(/\W+/g, "-")}.png` });
  await p.mouse.wheel(0, 120);
  await p.waitForTimeout(300);
  check(`${name}: closes on page scroll`, !(await p.evaluate(where, sel)).open);
  await openIt();
  await p.waitForSelector(`${sel}:popover-open`);
  await p.keyboard.press("Escape");
  check(`${name}: closes on Esc`, !(await p.evaluate(where, sel)).open);
  await openIt();
  await p.waitForSelector(`${sel}:popover-open`);
  await p.mouse.click(5, 300);
  check(
    `${name}: closes on an outside click`,
    !(await p.evaluate(where, sel)).open,
  );
}

/** Scroll the page so the tool box is partly scrolled (the tricky case). */
const scrolledTo = (p, px) =>
  p.evaluate((y) => {
    document.documentElement.style.scrollBehavior = "auto";
    const t = document.querySelector("[data-tool]").getBoundingClientRect();
    scrollTo(0, t.top + scrollY + y);
  }, px);

// "?" tips show on short screens (compact): 1280 × 570.
{
  const { ctx, p } = await open({ viewport: { width: 1280, height: 570 } });
  await p.goto(BASE);
  await p.waitForSelector('.results[data-status="ready"]');
  await scrolledTo(p, 40);
  await p.waitForTimeout(500);
  const q = p.locator("[data-tool] .help-q:visible").first();
  await popCase(p, "help tip (scrolled)", () => q.click(), ".help-pop");
  // Right edge: the last "?" of the stats bar stays inside (never under the scrollbar).
  const last = p.locator("[data-tool] .help-q:visible").last();
  await last.click();
  await p.waitForSelector(".help-pop:popover-open");
  const r = await p.evaluate(where, ".help-pop");
  check(
    "help tip at the right edge: inside screen + tool",
    r.inScreen && r.inTool,
    JSON.stringify(r),
  );
  await p.keyboard.press("Escape");
  check(
    "no console errors (tips)",
    p.errors.length === 0,
    p.errors.join(" | "),
  );
  await ctx.close();
}
// PNG options + Columns menu (location page).
{
  const { ctx, p } = await open({ viewport: { width: 1366, height: 768 } });
  await p.goto(BASE + "zip-codes/tx/houston/");
  await p.waitForSelector('.loclist[data-status="ready"]');
  await scrolledTo(p, 20);
  await p.waitForTimeout(500);
  await popCase(
    p,
    "map PNG options",
    () => p.click('.loctool button:has-text("Map PNG")'),
    ".png-pop",
  );
  await popCase(
    p,
    "Columns menu",
    () => p.click(".cols-menu > button"),
    ".cols-list",
  );
  check(
    "no console errors (PNG / Columns)",
    p.errors.length === 0,
    p.errors.join(" | "),
  );
  await ctx.close();
}

// Credits rule (SR 2026-12-07).
{
  const { ctx, p } = await open({ viewport: { width: 1440, height: 900 } });
  for (const path of [
    "",
    "zip-code-map/",
    "zip-code-distance/",
    "county-by-zip-code/",
    "zip-codes/tx/houston/",
  ]) {
    await p.goto(BASE + path);
    const lines = await p.$$eval(".ftr-legal p", (ps) =>
      ps.map((x) => x.textContent.trim()),
    );
    check(
      `/${path}: footer = 2 short lines`,
      lines.length === 2 &&
        /^© \d{4} AreaZips · Data: US Census, HUD, GeoNames \(CC BY 4\.0\) · Data sources$/.test(
          lines[0],
        ) &&
        lines[1] ===
          "AreaZips is not affiliated with USPS. ZIP Code™ is a USPS trademark.",
      lines.join(" | "),
    );
    const notes = await p.$$eval("[data-tool-note]", (n) =>
      n.map((x) => x.textContent.trim()),
    );
    check(
      `/${path}: one short tool note`,
      notes.length === 1 &&
        notes[0] ===
          "Shapes: Census 2020 ZCTAs, not USPS delivery areas · Data sources",
      notes.join(" | "),
    );
    const osm = await p.evaluate(() =>
      document.body.innerText.includes("OpenStreetMap"),
    );
    check(`/${path}: no OpenStreetMap line outside the street map`, !osm);
  }
  await p.goto(BASE + "zip-codes/tx/houston/");
  await p.waitForSelector(".zmap path.zp.on", { timeout: 30000 });
  await p.evaluate(() => {
    document.documentElement.style.scrollBehavior = "auto";
    const n = document
      .querySelector("[data-tool-note]")
      .getBoundingClientRect();
    scrollTo(0, n.bottom + scrollY - innerHeight + 120);
  });
  await p.waitForTimeout(800);
  await p.screenshot({ path: "credits-tool-note.png" });
  await p.evaluate(() => scrollTo(0, document.body.scrollHeight));
  await p.waitForTimeout(400);
  await p.screenshot({ path: "credits-footer.png" });
  await ctx.close();
}

// County tool: "?" next to "Share of addresses" and "Share of land" at every
// size (not only compact); each explains its own measure and names the other.
for (const viewport of [
  { width: 1440, height: 1000 },
  { width: 390, height: 844 },
]) {
  const { ctx, p } = await open({ viewport });
  await p.goto(BASE + "county-by-zip-code/");
  await p.waitForSelector('.countybox[data-status="ready"]');
  for (const [id, own, other] of [
    ["hud-shares", "Address share", "land area"],
    ["land-shares", "Land share", "mail addresses"],
  ]) {
    const q = p.locator(`#${id} .help-q`);
    check(
      `county ${id} "?" visible at ${viewport.width}px`,
      await q.isVisible(),
    );
    await q.click();
    const pop = p.locator(`#${id} .help-pop`);
    await pop.waitFor({ state: "visible" });
    const text = (await pop.textContent()) ?? "";
    const box = await pop.boundingBox();
    check(
      `county ${id} tip explains the difference (${viewport.width}px)`,
      text.startsWith(own) && text.includes(other),
      text,
    );
    check(
      `county ${id} tip inside the screen (${viewport.width}px)`,
      box !== null && box.x >= 0 && box.x + box.width <= viewport.width,
    );
    await p.keyboard.press("Escape");
  }
  check(
    "no console errors (county tips)",
    p.errors.length === 0,
    p.errors.join(" | "),
  );
  await ctx.close();
}

await browser.close();
process.exit(failCount() ? 1 : 0);
