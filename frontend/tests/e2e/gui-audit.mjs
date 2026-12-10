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

// ---------- #1 / #2 County result card on phones and tablets ----------
// Natural height: no inner scroll in the card, the 3 tool links are visible
// and not under the export bar.
for (const [w, h] of [
  [390, 844],
  [360, 740],
  [768, 1024],
]) {
  const { ctx, p } = await open({ viewport: { width: w, height: h } });
  await p.goto(`${BASE}county-by-zip-code/`);
  await p.waitForSelector('.countybox[data-status="ready"]');
  const r = await p.evaluate(() => {
    document.documentElement.style.scrollBehavior = "auto";
    const card = document.querySelector(".countybox");
    const inner = [card, ...card.querySelectorAll("*"), card.parentElement]
      .filter((e) => e.scrollHeight > e.clientHeight + 1)
      .filter((e) => /auto|scroll/.test(getComputedStyle(e).overflowY))
      .map((e) => e.className);
    const links = [...card.querySelectorAll(".dact a")];
    const hidden = links
      .filter((a) => {
        a.scrollIntoView({ block: "center", behavior: "instant" });
        const b = a.getBoundingClientRect();
        const hit = document.elementFromPoint(
          b.x + b.width / 2,
          b.y + b.height / 2,
        );
        return !hit || !a.contains(hit);
      })
      .map((a) => a.textContent);
    return { inner, links: links.length, hidden };
  });
  check(
    `#1/#2 ${w}px: county card has no inner scroll, ${r.links} links visible`,
    r.inner.length === 0 && r.links === 3 && r.hidden.length === 0,
    JSON.stringify(r),
  );
  await ctx.close();
}

// ---------- #13 A wrong input clears the old result (distance + county) ----------
{
  const { ctx, p } = await open();
  await p.goto(`${BASE}zip-code-distance/`);
  await p.waitForSelector(".resultbox .big");
  await p.fill("#from", "00000");
  await p.click('button:has-text("Find distance")');
  await p.waitForSelector('.resultbox[data-status="error"]');
  const d = await p.evaluate(() => ({
    result: !!document.querySelector(".resultbox .big"),
    copy: !!document.querySelector('[data-tool] [data-export="copy-result"]'),
  }));
  check(
    "#13 distance: wrong From → old result and Copy / Share gone",
    !d.result && !d.copy,
    JSON.stringify(d),
  );
  await p.goto(`${BASE}county-by-zip-code/`);
  await p.waitForSelector('.countybox[data-status="ready"]');
  await p.fill("#county-zip", "00000");
  await p.click('button:has-text("Find county")');
  await p.waitForSelector('.resultbox[data-status="error"]');
  const c = await p.evaluate(() => ({
    result: !!document.querySelector(".countybox .big-name"),
    copy: !!document.querySelector('[data-tool] [data-export="copy-result"]'),
  }));
  check(
    "#13 county: wrong ZIP → old result and Copy / Share gone",
    !c.result && !c.copy,
    JSON.stringify(c),
  );
  check("#13: no console errors", p.errors.length === 0, p.errors[0]);
  await ctx.close();
}

// ---------- #14 / #15 Distance: bare city name, km share link ----------
{
  const { ctx, p } = await open();
  const find = async (a, z) => {
    await p.fill("#from", a);
    await p.fill("#to", z);
    await p.click('button:has-text("Find distance")');
  };
  await p.goto(`${BASE}zip-code-distance/`);
  await p.waitForSelector(".resultbox .big");
  await find("Springfield", "77002");
  await p.waitForSelector("#from-note");
  const f = await p.evaluate(() => ({
    field: document.querySelector("#from").value,
    note: document.querySelector("#from-note").textContent,
    describedBy: document
      .querySelector("#from")
      .getAttribute("aria-describedby"),
  }));
  check(
    "#14 distance: bare city → field names the state + Also in hint",
    /^Springfield, [A-Z]{2}$/.test(f.field) &&
      /Also in [A-Z]{2}/.test(f.note) &&
      f.describedBy === "from-note",
    JSON.stringify(f),
  );
  await p.check('input[name="dunit"][value="km"]', { force: true });
  await find("90210", "02108");
  await p.waitForFunction(() => /from=90210.*u=km/.test(location.search));
  const link = p.url();
  const p2 = await ctx.newPage();
  await p2.goto(link);
  await p2.waitForSelector(".resultbox .big");
  const km = await p2.evaluate(() => ({
    unit: document.querySelector('input[name="dunit"]:checked')?.value,
    big: document.querySelector(".resultbox .big").textContent,
  }));
  check(
    "#15 distance: share link keeps km (u=km) and opens in km",
    /[?&]u=km/.test(link) && km.unit === "km" && /km/.test(km.big),
    `${link} ${JSON.stringify(km)}`,
  );
  check("#14/#15: no console errors", p.errors.length === 0, p.errors[0]);
  await ctx.close();
}

// ---------- #11 Radius "Paste ZIP list": the distance is never off to the right ----------
for (const centers of [1, 2]) {
  const { ctx, p } = await open({ viewport: { width: 1280, height: 720 } });
  await p.goto(BASE);
  await p.waitForSelector(HOME_READY);
  if (centers === 2) {
    await p.click('button:has-text("center (1/")');
    await p.fill("#center-1", "77084");
    await p.press("#center-1", "Enter");
    await p.waitForSelector(HOME_READY);
  }
  await p.click("#pane-tab-paste");
  await p.fill("#paste-in", "77001 77002 77003 77084 77450 77002 00000");
  await p.click('button:has-text("Check distances")');
  await p.waitForSelector(".paste-out table");
  const r = await p.evaluate(() => {
    const box = document.querySelector(".paste-out");
    const heads = [...box.querySelectorAll("th")].map((t) =>
      t.textContent.trim(),
    );
    const dist = box.querySelectorAll("th")[1].getBoundingClientRect();
    return {
      heads: heads.join("|"),
      side: box.scrollWidth > box.clientWidth + 1,
      distInside: dist.right <= box.getBoundingClientRect().right + 0.5,
      status: box.querySelector("[role=status]").textContent,
    };
  });
  check(
    `#11 paste list, ${centers} center(s): ZIP · distance first, no sideways scroll`,
    /^ZIP\|(Miles|Kilometers)\|City/i.test(r.heads) &&
      r.heads.includes("Center") === (centers === 2) &&
      !r.side &&
      r.distInside,
    JSON.stringify(r),
  );
  check(
    `#12 paste list, ${centers} center(s): repeats counted`,
    /1 repeated ZIP skipped/.test(r.status),
    r.status,
  );
  await ctx.close();
}

// ---------- #21 Phone menu: opened with the keyboard, Tab stays in the menu ----------
for (const w of [390, 768]) {
  const { ctx, p } = await open({ viewport: { width: w, height: 844 } });
  await p.goto(`${BASE}about/`);
  await p.focus("button.menu-btn");
  await p.keyboard.press("Enter");
  await p.waitForSelector("#main-nav.is-open");
  const inNav = () =>
    p.evaluate(() => !!document.activeElement?.closest("#main-nav"));
  const first = await inNav();
  await p.keyboard.press("Tab");
  const second = await inNav();
  await p.keyboard.press("Escape");
  const back = await p.evaluate(() =>
    document.activeElement?.classList.contains("menu-btn"),
  );
  check(
    `#21 ${w}px: menu opened by keyboard → focus on its links, Esc → button`,
    first && second && back,
    JSON.stringify({ first, second, back }),
  );
  await ctx.close();
}

// ---------- #5 Hub tile map: no text under 12 px, names never cut ----------
for (const w of [1440, 768, 390, 360]) {
  const { ctx, p } = await open({ viewport: { width: w, height: 900 } });
  await p.goto(`${BASE}zip-codes/`);
  const r = await p.evaluate(() => {
    const shown = [
      ...document.querySelectorAll(".tiles .t, .tiles .t small"),
    ].filter((e) => e.getClientRects().length && e.textContent.trim());
    return {
      min: Math.min(
        ...shown.map((e) => parseFloat(getComputedStyle(e).fontSize)),
      ),
      cut: [...document.querySelectorAll(".tiles .t small")]
        .filter((s) => s.getClientRects().length)
        .filter((s) => s.scrollWidth > s.clientWidth + 1)
        .map((s) => s.textContent),
      names: [...document.querySelectorAll(".tiles a.t")].map((a) =>
        a.getAttribute("aria-label"),
      ),
    };
  });
  check(
    `#5 ${w}px: hub tiles ≥ 12 px, no cut names, links named`,
    r.min >= 12 &&
      r.cut.length === 0 &&
      r.names.length === 5 &&
      r.names.every((n) => / ZIP codes$/.test(n)),
    JSON.stringify(r),
  );
  await ctx.close();
}

await browser.close();
process.exit(failCount() ? 1 : 0);
