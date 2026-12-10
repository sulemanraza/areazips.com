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

// ---------- #15 Distance: the share link keeps km ----------
{
  const { ctx, p } = await open();
  await p.goto(`${BASE}zip-code-distance/`);
  await p.waitForSelector(".resultbox .big");
  await p.check('input[name="dunit"][value="km"]', { force: true });
  await p.fill("#from", "90210");
  await p.fill("#to", "02108");
  await p.click('button:has-text("Find distance")');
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
  check("#15: no console errors", p.errors.length === 0, p.errors[0]);
  await ctx.close();
}

// ---------- A / #14 A bare name in several states: "Did you mean" in all 4 tools ----------
// Largest first (ZIP count shown), never a silent pick; "City, ST" needs no
// list; a pick runs the search (county: then offers the place's ZIP codes).
const TOOLS = [
  {
    name: "radius",
    path: "",
    ready: HOME_READY,
    field: "center-0",
    type: async (p, q) => {
      await p.fill("#center-0", q);
      await p.press("#center-0", "Enter");
    },
  },
  {
    name: "distance",
    path: "zip-code-distance/",
    ready: ".resultbox .big",
    field: "from",
    type: async (p, q) => {
      await p.fill("#from", q);
      await p.fill("#to", "77002");
      await p.click('button:has-text("Find distance")');
    },
  },
  {
    name: "zip map",
    path: "zip-code-map/",
    ready: "#map-search",
    field: "map-search",
    type: async (p, q) => {
      await p.fill("#map-search", q);
      await p.press("#map-search", "Enter");
    },
  },
  {
    name: "county",
    path: "county-by-zip-code/",
    ready: '.countybox[data-status="ready"]',
    field: "county-zip",
    type: async (p, q) => {
      await p.fill("#county-zip", q);
      await p.click('button:has-text("Find county")');
    },
  },
];
for (const t of TOOLS) {
  const { ctx, p } = await open();
  await p.goto(`${BASE}${t.path}`);
  await p.waitForSelector(t.ready);
  const list = `#${t.field}-choices .choice`;
  await t.type(p, "Springfield");
  await p.waitForSelector(list);
  const items = await p.locator(list).evaluateAll((b) =>
    b.map((x) => ({
      label: x.dataset.choice,
      zips: Number(x.querySelector("small").textContent.replace(/\D/g, "")),
    })),
  );
  const described = await p.getAttribute(`#${t.field}`, "aria-describedby");
  check(
    `A ${t.name}: "Springfield" → Did you mean, largest first, ZIP counts`,
    items.length >= 2 &&
      items.every(
        (c) => /^Springfield, [A-Z]{2}$/.test(c.label) && c.zips > 0,
      ) &&
      items.every((c, i) => !i || items[i - 1].zips >= c.zips) &&
      (described ?? "").includes(`${t.field}-choices`),
    JSON.stringify(items),
  );
  await t.type(p, "Springfield, IL");
  await p.waitForTimeout(1500);
  const after = await p.evaluate(
    (id) => ({
      title: document.querySelector(`#${id}-choices .cap`)?.textContent ?? "",
      n: document.querySelectorAll(`#${id}-choices .choice`).length,
    }),
    t.field,
  );
  check(
    `A ${t.name}: "Springfield, IL" → no Did you mean list`,
    t.name === "county"
      ? after.title === "ZIP codes in Springfield, IL" && after.n > 0
      : after.n === 0,
    JSON.stringify(after),
  );
  await t.type(p, "Portland");
  await p.waitForSelector(list);
  await p.click(`${list}[data-choice="Portland, ME"]`);
  if (t.name === "county") {
    await p.waitForSelector(
      '#county-zip-choices .cap:text("ZIP codes in Portland, ME")',
    );
    const zip = await p
      .locator("#county-zip-choices .choice")
      .first()
      .getAttribute("data-choice");
    await p.click(`#county-zip-choices .choice[data-choice="${zip}"]`);
    await p.waitForSelector(
      `.countybox[data-zip="${zip}"][data-status="ready"]`,
    );
  } else {
    await p.waitForFunction(
      (id) => !document.querySelector(`#${id}-choices`),
      t.field,
    );
  }
  const field = await p.inputValue(`#${t.field}`);
  check(
    `A ${t.name}: pick "Portland, ME" → searched, list gone`,
    t.name === "county" ? /^\d{5}$/.test(field) : field === "Portland, ME",
    field,
  );
  check(`A ${t.name}: no console errors`, p.errors.length === 0, p.errors[0]);
  await ctx.close();
}

// ---------- #11 / #12 / B Radius "Paste ZIP list" ----------
// Distance right after the ZIP (never cut off at 1440 / 1024), repeats
// counted, the nearest center as a readable name, never coordinates.
for (const [w, h] of [
  [1440, 900],
  [1024, 768],
]) {
  for (const second of [null, "29.78, -95.55"]) {
    const { ctx, p } = await open({ viewport: { width: w, height: h } });
    await p.goto(BASE);
    await p.waitForSelector(HOME_READY);
    if (second) {
      await p.click('button:has-text("center (1/")');
      await p.fill("#center-1", second);
      await p.press("#center-1", "Enter");
      await p.waitForSelector(HOME_READY);
    }
    await p.click("#pane-tab-paste");
    await p.fill("#paste-in", "77001 77002 77003 77084 77450 77002 00000");
    await p.click('button:has-text("Check distances")');
    await p.waitForSelector(".paste-out table");
    const r = await p.evaluate(() => {
      const box = document.querySelector(".paste-out");
      const th = [...box.querySelectorAll("th")];
      const dist = th[1].getBoundingClientRect();
      return {
        heads: th.map((t) => t.textContent.trim()).join("|"),
        side: box.scrollWidth > box.clientWidth + 1,
        distInside: dist.right <= box.getBoundingClientRect().right + 0.5,
        status: box
          .querySelector("[role=status]")
          .textContent.replace(/\u00a0/g, " "),
        // "Center 1" is kept together with a no-break space.
        centers: [...box.querySelectorAll(".paste-center")].map((c) =>
          c.textContent.replace(/\u00a0/g, " "),
        ),
        coords: (box.textContent.match(/-?\d+\.\d+,\s*-?\d+\.\d+/) ?? [""])[0],
      };
    });
    const tag = `${w}px, ${second ? "2 centers (map point)" : "1 center"}`;
    check(
      `#11 paste list ${tag}: ZIP · distance first, no sideways scroll`,
      /^ZIP\|(Miles|Kilometers)\|City/i.test(r.heads) &&
        !r.side &&
        r.distInside,
      JSON.stringify(r),
    );
    check(
      `#12 paste list ${tag}: repeats counted`,
      /1 repeated ZIP skipped/.test(r.status),
      r.status,
    );
    check(
      `B paste list ${tag}: nearest center readable, no coordinates`,
      !r.coords &&
        (second
          ? r.centers.length > 0 &&
            r.centers.every((c) =>
              /^(Center 1 · 77002|Map point 2)$/.test(c),
            ) &&
            r.centers.includes("Map point 2")
          : /distance to Center 1 · 77002/.test(r.status)),
      JSON.stringify({
        status: r.status,
        centers: r.centers,
        coords: r.coords,
      }),
    );
    await ctx.close();
  }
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
