// Footer social icons + site-wide Organization schema (SR 2026-12-10).
// Static: every built HTML page has one row of social links equal to the
// Organization `sameAs` (field values are pinned by tests/unit/json-ld.test.ts),
// exactly one Organization node, and the Person node only on /about/.
// Browser: 360 / 390 / 1440 px, light + dark: 40px touch targets, one row,
// lined up, no sideways scroll, green on hover and focus, focus ring.
// Screenshots: footer-social-col-*.png.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { BASE, browser, check, failCount, open, schemas } from "./helpers.mjs";

const OUT = fileURLToPath(new URL("../../out/", import.meta.url));
const PROFILE_COUNT = 6;
const ABOUT_PAGE = join("about", "index.html");

// ---------- Static HTML of every page ----------
const files = readdirSync(OUT, { recursive: true }).filter(
  (f) => f.endsWith(".html") && !/^(_next|data)[\\/]/.test(f),
);
const bad = { links: [], org: [], person: [] };
for (const file of files) {
  const html = readFileSync(join(OUT, file), "utf8");
  const nodes = schemas(html);
  const orgs = nodes.filter((o) => o["@type"] === "Organization");
  if (orgs.length !== 1 || orgs[0].sameAs?.length !== PROFILE_COUNT)
    bad.org.push(file);
  const persons = nodes.filter((o) => o["@type"] === "Person");
  if (persons.length !== (file === ABOUT_PAGE ? 1 : 0)) bad.person.push(file);

  const rows = [...html.matchAll(/<ul class="ftr-social"[^>]*>(.*?)<\/ul>/g)];
  const links = [...(rows[0]?.[1] ?? "").matchAll(/<a ([^>]*)>/g)].map(
    (m) => m[1],
  );
  const linksOk =
    rows.length === 1 &&
    links.length === orgs[0]?.sameAs?.length &&
    links.every(
      (a, i) =>
        a.includes(`href="${orgs[0].sameAs[i]}"`) &&
        /aria-label="AreaZips on [^"]+"/.test(a) &&
        /title="[^"]+"/.test(a) &&
        a.includes('target="_blank"') &&
        a.includes('rel="noopener me"'),
    );
  if (!linksOk) bad.links.push(file);
}
check(`static pages found (${files.length})`, files.length > 20);
check(
  "every page: one Organization with 6 sameAs",
  bad.org.length === 0,
  bad.org.join(", "),
);
check(
  "every page: footer links = Organization sameAs (label, title, new tab, rel=noopener me)",
  bad.links.length === 0,
  bad.links.join(", "),
);
check(
  "Person node only on /about/ (no duplicate founder)",
  bad.person.length === 0,
  bad.person.join(", "),
);

// ---------- In the browser ----------
/** Layout of the icon row at the current width. */
const measureRow = (p) =>
  p.evaluate(() => {
    const links = [...document.querySelectorAll(".ftr-social a")];
    const boxes = links.map((a) => a.getBoundingClientRect());
    const glyph = links[0].querySelector("svg").getBoundingClientRect();
    const tagline = document
      .querySelector(".ftr-grid > div p")
      .getBoundingClientRect();
    return {
      count: links.length,
      minSide: Math.min(...boxes.flatMap((b) => [b.width, b.height])),
      rows: new Set(boxes.map((b) => Math.round(b.top))).size,
      inside: boxes.every((b) => b.left >= 0 && b.right <= innerWidth),
      glyph: glyph.width,
      alignDelta: Math.abs(glyph.left - tagline.left),
      scroll: document.documentElement.scrollWidth,
    };
  });
const colorOf = (el) => el.evaluate((a) => getComputedStyle(a).color);
/** Wait until the link's color is no longer `from` (0.15s transition). */
const colorChange = (p, from) =>
  p.waitForFunction(
    (c) =>
      getComputedStyle(document.querySelector(".ftr-social a")).color !== c,
    from,
  );

for (const colorScheme of ["light", "dark"]) {
  // Reduced motion: no color transition, so each read is the final color.
  const { ctx, p } = await open({ colorScheme, reducedMotion: "reduce" });
  await p.goto(BASE + "about/");
  // 840: four narrow footer columns, the row may wrap once (brief: "wrap nicely").
  for (const width of [360, 390, 840, 1440]) {
    await p.setViewportSize({ width, height: 900 });
    const tag = `${colorScheme} ${width}px`;
    const r = await measureRow(p);
    check(
      `${tag}: 6 icons, ≥ 40px targets, tidy row(s), inside the screen`,
      r.count === PROFILE_COUNT &&
        r.minSide >= 40 &&
        r.rows <= (width === 840 ? 2 : 1) &&
        r.inside,
      JSON.stringify(r),
    );
    check(
      `${tag}: 20px glyph lined up with the tagline`,
      r.glyph === 20 && r.alignDelta <= 1,
      JSON.stringify(r),
    );
    check(`${tag}: no sideways scroll`, r.scroll <= width, String(r.scroll));
    await p
      .locator(".ftr-grid > div")
      .first()
      .screenshot({ path: `footer-social-col-${colorScheme}-${width}.png` });
  }

  // Colors do not depend on the width: once per scheme.
  const first = p.locator(".ftr-social a").first();
  await first.scrollIntoViewIfNeeded();
  const muted = await colorOf(first);
  await first.hover();
  await colorChange(p, muted);
  const hover = await colorOf(first);
  // The brand color as the browser resolves it in this scheme.
  const brand = await p.evaluate(() => {
    const probe = document.createElement("span");
    probe.style.color = "var(--brand)";
    document.body.append(probe);
    const c = getComputedStyle(probe).color;
    probe.remove();
    return c;
  });
  check(
    `${colorScheme}: hover turns the icon green`,
    hover !== muted && hover === brand,
    `${muted} → ${hover} (brand ${brand})`,
  );
  await p.mouse.move(0, 0);
  await colorChange(p, hover);
  await first.focus();
  await p.keyboard.press("Shift+Tab");
  await p.keyboard.press("Tab");
  await colorChange(p, muted);
  const focus = await first.evaluate((a) => ({
    visible: a.matches(":focus-visible"),
    outline: getComputedStyle(a).outlineStyle,
    color: getComputedStyle(a).color,
  }));
  check(
    `${colorScheme}: keyboard focus shows a ring and green`,
    focus.visible && focus.outline === "solid" && focus.color === hover,
    JSON.stringify(focus),
  );
  check(
    `no console errors (${colorScheme})`,
    p.errors.length === 0,
    p.errors.join(" | "),
  );
  await ctx.close();
}

await browser.close();
process.exit(failCount() ? 1 : 0);
