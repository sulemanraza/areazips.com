// Item 3: sticky header over the table at 390px dark. Item 4: hero near-me button at 360px light/dark, before/after use.
// Usage: node mobile.mjs <tag>
import { chromium } from "playwright-core";

const tag = process.argv[2] ?? "x";
const BASE = "http://localhost:4173/";
const b = await chromium.launch();
let ok = true;
const check = (name, pass, info = "") => {
  ok &&= pass;
  console.log(`${pass ? "PASS" : "FAIL"} ${name}${info ? " – " + info : ""}`);
};

// ---- item 3 ----
{
  const p = await b.newPage({
    viewport: { width: 390, height: 844 },
    colorScheme: "dark",
  });
  await p.goto(BASE);
  await p.waitForSelector('.results[data-status="ready"]');
  await p.locator(".tbl-wrap tbody tr").nth(3).scrollIntoViewIfNeeded();
  // put the table right under the header
  await p.evaluate(() => {
    const t =
      document.querySelector(".tbl-wrap").getBoundingClientRect().top + scrollY;
    document.documentElement.style.scrollBehavior = "auto";
    scrollTo(0, t - 30);
  });
  const hdr = await p.evaluate(() => {
    const h = document.querySelector(".hdr");
    const cs = getComputedStyle(h);
    return {
      bg: cs.backgroundColor,
      blur: cs.backdropFilter || cs.webkitBackdropFilter,
      top: h.getBoundingClientRect().top,
    };
  });
  // rgb(a,b,c) / rgba(a,b,c,x) / color(srgb a b c / x): the 4th number is alpha, none = 1
  const nums = (hdr.bg.match(/[\d.]+/g) ?? []).map(Number);
  const a = hdr.bg.startsWith("color(") ? (nums[3] ?? 1) : (nums[3] ?? 1);
  check(
    "390 dark: header stuck at top",
    Math.abs(hdr.top) < 1,
    String(hdr.top),
  );
  check(
    "390 dark: header background solid enough (alpha ≥ 0.95 or blur)",
    a >= 0.95 || /blur\(/.test(hdr.blur),
    `${hdr.bg} ${hdr.blur}`,
  );
  await p.screenshot({ path: `header-390-dark-${tag}.png` });
  await p.close();
}

// ---- item 4 ----
for (const scheme of ["light", "dark"]) {
  const ctx = await b.newContext({
    viewport: { width: 360, height: 800 },
    colorScheme: scheme,
    geolocation: { latitude: 42.3587, longitude: -71.0568 },
    permissions: ["geolocation"],
  });
  const p = await ctx.newPage();
  await p.goto(BASE);
  await p.waitForSelector('.results[data-status="ready"]');
  const look = () =>
    p.evaluate(() => {
      const btn = document.querySelector(".hero [data-near-me]");
      const r = btn.getBoundingClientRect();
      const cs = getComputedStyle(btn);
      const hit = document.elementFromPoint(
        r.left + r.width / 2,
        r.top + r.height / 2,
      );
      return {
        w: r.width,
        h: r.height,
        left: r.left,
        right: r.right,
        vis: cs.visibility,
        op: cs.opacity,
        bg: cs.backgroundColor,
        fg: cs.color,
        onTop: btn.contains(hit),
      };
    });
  const lum = (c) => {
    const [r, g, bl] = c
      .match(/[\d.]+/g)
      .slice(0, 3)
      .map(Number)
      .map((v) => {
        v /= 255;
        return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
      });
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const contrast = (x, y) => {
    const [l1, l2] = [lum(x), lum(y)].sort((m, n) => n - m);
    return (l1 + 0.05) / (l2 + 0.05);
  };
  const s1 = await look();
  const c1 = contrast(s1.bg, s1.fg);
  check(
    `360 ${scheme} before: visible, in view, on top, contrast ${c1.toFixed(2)}`,
    s1.w > 150 &&
      s1.h >= 44 &&
      s1.left >= 0 &&
      s1.right <= 360 &&
      s1.vis === "visible" &&
      s1.op === "1" &&
      s1.onTop &&
      c1 >= 4.5,
    JSON.stringify(s1),
  );
  await p.screenshot({ path: `nearme-360-${scheme}-before-${tag}.png` });
  await p.click(".hero [data-near-me]");
  await p.waitForFunction(() =>
    document.querySelector(".panel input.input").value.startsWith("42.359"),
  );
  await p.evaluate(() => {
    document.documentElement.style.scrollBehavior = "auto";
    scrollTo(0, 0);
  });
  const s2 = await look();
  const c2 = contrast(s2.bg, s2.fg);
  check(
    `360 ${scheme} after: still visible, contrast ${c2.toFixed(2)}`,
    s2.w > 150 &&
      s2.vis === "visible" &&
      s2.op === "1" &&
      s2.onTop &&
      c2 >= 4.5,
    JSON.stringify(s2),
  );
  await p.screenshot({ path: `nearme-360-${scheme}-after-${tag}.png` });
  await ctx.close();
}
await b.close();
process.exit(ok ? 0 : 1);
