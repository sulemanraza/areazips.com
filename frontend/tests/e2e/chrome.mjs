// Page chrome: panels never move the page, smart header never covers the tool box,
// back-to-top button (shown after ~1 screen, never over the tool, works on mobile / dark).
import { chromium } from "playwright-core";
const BASE = "http://localhost:4173/";
const results = [];
const check = (name, ok, info = "") => {
  results.push(ok);
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${info ? " – " + info : ""}`);
};
const b = await chromium.launch();

const y = (p) => p.evaluate(() => Math.round(window.scrollY));
const rects = (p) =>
  p.evaluate(() => {
    const r = (s) => {
      const e = document.querySelector(s);
      if (!e) return null;
      const b = e.getBoundingClientRect();
      return { top: b.top, bottom: b.bottom, left: b.left, right: b.right };
    };
    const tt = document.querySelector(".to-top");
    return {
      hdr: r(".hdr"),
      tool: r("[data-tool]"),
      top: r(".to-top"),
      topShown:
        tt.hasAttribute("data-shown") &&
        getComputedStyle(tt).visibility === "visible",
      vh: innerHeight,
    };
  });
const hit = (a, c) =>
  a.left < c.right && c.left < a.right && a.top < c.bottom && c.top < a.bottom;
const hdrCovers = (r) => r.hdr.bottom > 1 && hit(r.hdr, r.tool);
const hdrShown = (r) => r.hdr.bottom > 1;
const wheel = async (p, dy, steps = 1) => {
  for (let i = 0; i < steps; i++) {
    await p.mouse.wheel(0, dy);
    await p.waitForTimeout(60);
  }
  await p.waitForTimeout(350);
};
const toolTopY = (p) =>
  p.evaluate(
    () =>
      document.querySelector("[data-tool]").getBoundingClientRect().top +
      scrollY,
  );

async function open(w, h, opts = {}) {
  const ctx = await b.newContext({
    viewport: { width: w, height: h },
    ...opts,
  });
  const p = await ctx.newPage();
  p.errors = [];
  p.on("pageerror", (e) => p.errors.push(String(e)));
  await p.goto(BASE);
  await p.evaluate(() => localStorage.removeItem("az-panels-tool"));
  await p.reload();
  await p.waitForSelector('.results[data-status="ready"]');
  await p.mouse.move(4, h / 2); // page margin: the wheel scrolls the page, not the map
  return { ctx, p };
}

// 1. Panels never move the page (DOM click and keyboard, several scroll positions).
for (const w of [1280, 1100]) {
  const { ctx, p } = await open(w, 900);
  const t0 = await toolTopY(p);
  let worst = 0,
    log = [];
  for (const at of [t0 - 300, t0 + 100, t0 + 400]) {
    await p.evaluate(
      (v) => window.scrollTo({ top: v, behavior: "instant" }),
      at,
    );
    await p.waitForTimeout(400);
    for (const [name, via] of [
      ["Hide controls", "click"],
      ["Show controls", "key"],
      ["Hide results", "key"],
      [/Show results/, "click"],
    ]) {
      const y0 = await y(p);
      const btn = p.getByRole("button", { name });
      if (via === "click") await btn.evaluate((e) => e.click());
      else {
        await btn.evaluate((e) => e.focus({ preventScroll: true }));
        await p.keyboard.press("Enter");
      }
      await p.waitForTimeout(700);
      const d = Math.abs((await y(p)) - y0);
      worst = Math.max(worst, d);
      if (d > 2) log.push(`${String(name)} @${y0}: ${d}`);
    }
  }
  check(
    `${w}: open/close each panel keeps scrollY (±2px)`,
    worst <= 2,
    log.join("; ") || `max ${worst}px`,
  );
  await ctx.close();
}

// 2. Smart header + back to top, desktop and phone, light and dark.
for (const [w, h, scheme] of [
  [1280, 900, "light"],
  [1280, 900, "dark"],
  [390, 844, "light"],
  [390, 844, "dark"],
]) {
  const tag = `${w} ${scheme}`;
  const { ctx, p } = await open(w, h, { colorScheme: scheme, hasTouch: false });
  let covers = [],
    topOverTool = [];
  const sample = async (label) => {
    const r = await rects(p);
    if (hdrCovers(r)) covers.push(`${label}@${await y(p)}`);
    if (r.topShown && hit(r.top, r.tool))
      topOverTool.push(`${label}@${await y(p)}`);
    return r;
  };
  let r = await sample("top");
  check(
    `${tag}: header shown at the top, back-to-top hidden`,
    hdrShown(r) && !r.topShown,
  );
  // Scroll down through the whole page.
  const max = await p.evaluate(
    () => document.documentElement.scrollHeight - innerHeight,
  );
  for (
    let i = 0, last = -1;
    i < 200 && (await y(p)) < max - 5 && (await y(p)) !== last;
    i++
  ) {
    last = await y(p);
    await wheel(p, 250);
    await sample("down");
  }
  // Back up through the page, slowly, sampling each step.
  let shownAwayFromTool = false;
  for (let i = 0; i < 200 && (await y(p)) > 5; i++) {
    await wheel(p, -200);
    r = await sample("up");
    const inView = r.tool.bottom > 0 && r.tool.top < r.vh;
    if (!inView && r.tool.bottom < 0 && hdrShown(r)) shownAwayFromTool = true;
    if (
      inView &&
      (await y(p)) > 100 &&
      hdrShown(r) &&
      r.hdr &&
      r.tool.top < r.hdr.bottom
    )
      covers.push("up-in-tool");
  }
  check(
    `${tag}: header never covers the tool box (down + up)`,
    covers.length === 0,
    covers.slice(0, 5).join(", "),
  );
  check(
    `${tag}: header returns on scroll up away from the tool`,
    shownAwayFromTool,
  );

  // Inside the tool: scroll up a little → header must not appear.
  const t0 = await toolTopY(p);
  await p.evaluate(
    (v) => window.scrollTo({ top: v, behavior: "instant" }),
    t0 + 150,
  );
  await wheel(p, 200);
  await wheel(p, -120, 2);
  r = await sample("inside");
  check(
    `${tag}: scroll up inside the tool → header stays away`,
    !hdrShown(r) || !hit(r.hdr, r.tool),
    JSON.stringify(r.hdr),
  );
  if (w >= 1024) {
    for (const name of [
      "Hide controls",
      "Show controls",
      "Hide results",
      /Show results/,
    ]) {
      await p.getByRole("button", { name }).evaluate((e) => e.click());
      await p.waitForTimeout(700);
      await sample("panels");
    }
    check(
      `${tag}: panels open/close → header still off the tool`,
      covers.length === 0,
      covers.join(", "),
    );
  }

  // Keyboard: focus in the header shows it, even over the tool.
  await p
    .locator(".hdr a")
    .first()
    .evaluate((e) => e.focus());
  await p.waitForTimeout(300);
  r = await rects(p);
  check(
    `${tag}: focus in header shows it`,
    r.hdr.top >= -1 && r.hdr.bottom > 30,
    JSON.stringify(r.hdr),
  );
  await p
    .locator(".hdr a")
    .first()
    .evaluate((e) => e.blur());

  // Back to top: shown away from the tool after a screen of scrolling, scrolls to 0.
  await p.evaluate(() =>
    window.scrollTo({
      top: document.documentElement.scrollHeight,
      behavior: "instant",
    }),
  );
  await p.waitForTimeout(400);
  r = await sample("bottom");
  check(
    `${tag}: back-to-top shown far down, not over the tool`,
    r.topShown && !hit(r.top, r.tool),
  );
  const label = await p.locator(".to-top").getAttribute("aria-label");
  await p.locator(".to-top").click();
  await p.waitForFunction(() => scrollY === 0, null, { timeout: 5000 });
  r = await rects(p);
  check(
    `${tag}: back-to-top click → top, header shown`,
    label === "Back to top" && hdrShown(r),
  );
  check(
    `${tag}: back-to-top never over the tool`,
    topOverTool.length === 0,
    topOverTool.slice(0, 5).join(", "),
  );
  if (w === 390) {
    await p.evaluate(() =>
      window.scrollTo({
        top: document.documentElement.scrollHeight,
        behavior: "instant",
      }),
    );
    await p.waitForTimeout(400);
    await p.screenshot({ path: `to-top-390-${scheme}.png` });
  }
  check(`${tag}: no page errors`, p.errors.length === 0, p.errors.join(" | "));
  await ctx.close();
}

// 3. Reduced motion: back to top is instant, header has no slide.
{
  const { ctx, p } = await open(1280, 900, { reducedMotion: "reduce" });
  await p.evaluate(() =>
    window.scrollTo({
      top: document.documentElement.scrollHeight,
      behavior: "instant",
    }),
  );
  await p.waitForTimeout(400);
  await p.locator(".to-top").evaluate((e) => e.click());
  const after = await p.evaluate(
    () => new Promise((r) => requestAnimationFrame(() => r(scrollY))),
  );
  const t = await p
    .locator(".hdr")
    .evaluate((e) => getComputedStyle(e).transitionDuration);
  check(
    "reduced motion: instant back to top, no header slide",
    after === 0 && parseFloat(t) < 0.001,
    `${after}, ${t}`,
  );
  await ctx.close();
}
await b.close();
console.log(`\n${results.filter(Boolean).length}/${results.length} passed`);
process.exit(results.every(Boolean) ? 0 : 1);
