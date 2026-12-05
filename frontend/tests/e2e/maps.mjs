// The SAME check list on the SVG map and the street map (77002, 5 + 10 mi, center mode, 1280px).
// Positions come from the Census internal point of each ZIP; pixels are read from screenshots.
import { chromium } from "playwright-core";

const BASE = "http://localhost:4173/";
const HASH = "#c=77002&r=5,10&u=mi&m=center";
const results = [];
const check = (mode, name, ok, info = "") => {
  results.push(ok);
  console.log(
    `${ok ? "PASS" : "FAIL"} [${mode}] ${name}${info ? " – " + info : ""}`,
  );
};

// ZIP records (lat/lng) from the site's own data file.
const tx = await (await fetch(`${BASE}data/us/zips/tx.json`)).json();
const F = (n) => tx.fields.indexOf(n);
const REC = new Map(
  tx.rows.map((r) => [
    String(r[F("zip")]),
    { lat: r[F("lat")], lng: r[F("lng")] },
  ]),
);

const b = await chromium.launch();
const helper = await b.newPage(); // decodes screenshots to read pixels

async function pixels(buf, pts) {
  return helper.evaluate(
    async ({ src, pts }) => {
      const img = new Image();
      img.src = src;
      await img.decode();
      const c = document.createElement("canvas");
      c.width = img.width;
      c.height = img.height;
      const ctx = c.getContext("2d");
      ctx.drawImage(img, 0, 0);
      return pts.map(([x, y]) =>
        [...ctx.getImageData(Math.round(x), Math.round(y), 1, 1).data].slice(
          0,
          3,
        ),
      );
    },
    { src: `data:image/png;base64,${buf.toString("base64")}`, pts },
  );
}
const near = (a, b, tol = 40) => a.every((v, i) => Math.abs(v - b[i]) <= tol);
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));

async function runMode(mode) {
  const p = await b.newPage({ viewport: { width: 1280, height: 1000 } });
  const errors = [];
  p.on("pageerror", (e) => errors.push(String(e)));
  p.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  await p.goto(BASE + HASH);
  await p.reload();
  await p.waitForSelector('.results[data-status="ready"]');
  await p.waitForSelector(".zmap path.zp.on");
  await p.locator(".mapbox").scrollIntoViewIfNeeded();
  await p.evaluate(() => {
    document.documentElement.style.scrollBehavior = "auto";
    scrollTo(
      0,
      document.querySelector(".split").getBoundingClientRect().top +
        scrollY -
        70,
    );
  });
  const street = mode === "street";
  if (street) {
    await p.click("button[data-street]");
    await p.waitForSelector('.street-map[data-status="ready"]', {
      timeout: 30000,
    });
  }
  const sel = street ? ".street-map" : ".zmap";
  const zoom = async () => Number(await p.getAttribute(sel, "data-zoom"));
  const settle = () =>
    p.waitForFunction(
      (s) =>
        new Promise((r) => {
          const el = document.querySelector(s);
          const get = () =>
            `${el.dataset.zoom}|${el.getAttribute("viewBox") ?? el.dataset.bbox}`;
          let last = get(),
            same = 0;
          const tick = () => {
            const v = get();
            same = v === last ? same + 1 : 0;
            last = v;
            if (same >= 8) r(true);
            else requestAnimationFrame(tick);
          };
          requestAnimationFrame(tick);
        }),
      sel,
      { timeout: 10000 },
    );
  await settle();
  // Run a camera action and wait for its end: the street map reports data-zoom /
  // data-bbox on MapLibre's "moveend", the SVG map changes its viewBox; then settle.
  const camState = () =>
    p.evaluate((s) => {
      const el = document.querySelector(s);
      return `${el.dataset.zoom}|${el.getAttribute("viewBox") ?? el.dataset.bbox}`;
    }, sel);
  const move = async (act) => {
    const before = await camState();
    await act();
    await p.waitForFunction(
      ({ s, before }) => {
        const el = document.querySelector(s);
        return (
          `${el.dataset.zoom}|${el.getAttribute("viewBox") ?? el.dataset.bbox}` !==
          before
        );
      },
      { s: sel, before },
      { timeout: 10000 },
    );
    await settle();
  };
  const pal = await p.evaluate(() => {
    const css = getComputedStyle(document.documentElement);
    return {
      ink: css.getPropertyValue("--ink").trim(),
      pobox: css.getPropertyValue("--map-pobox").trim(),
    };
  });

  // Screen position of a lng/lat on the active map.
  const screen = (zip) =>
    p.evaluate(
      ({ street, rec, origin }) => {
        if (street) {
          const el = document
            .querySelector(".street-canvas")
            .getBoundingClientRect();
          const [w, s, e, n] = document
            .querySelector(".street-map")
            .dataset.bbox.split(",")
            .map(Number);
          const merc = (lat) =>
            Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360));
          return [
            el.left + ((rec.lng - w) / (e - w)) * el.width,
            el.top +
              ((merc(n) - merc(rec.lat)) / (merc(n) - merc(s))) * el.height,
          ];
        }
        const svg = document.querySelector(".zmap");
        const r = svg.getBoundingClientRect();
        const [vx, vy, vw, vh] = svg
          .getAttribute("viewBox")
          .split(" ")
          .map(Number);
        const x =
          (rec.lng - origin.lng) *
          Math.cos((origin.lat * Math.PI) / 180) *
          1000;
        const y = -(rec.lat - origin.lat) * 1000;
        return [
          r.left + ((x - vx) / vw) * r.width,
          r.top + ((y - vy) / vh) * r.height,
        ];
      },
      { street, rec: REC.get(zip), origin: REC.get("77002") },
    );
  const shot = () => p.screenshot();
  const darkCount = async (buf, box) => {
    const pts = [];
    for (let x = box.x; x < box.x + box.width; x += 1)
      for (let y = box.y; y < box.y + box.height; y += 1) pts.push([x, y]);
    const px = await pixels(buf, pts);
    return px.filter((c) => near(c, hex(pal.ink), 30)).length;
  };
  const mapBox = await p.locator(".mapbox").boundingBox();
  const row = (zip) => p.locator(`.tbl-wrap tr[data-zip="${zip}"]`);

  // 1. hover a table row → dark outline on the map (count dark pixels around the ZIP)
  const z0 = await zoom();
  const [ox, oy] = await screen("77004");
  const around = { x: ox - 60, y: oy - 60, width: 120, height: 120 };
  const before = await darkCount(await shot(), around);
  // hover via the row's own events, without scrolling the page
  await row("77004").dispatchEvent("mouseover");
  await row("77004").dispatchEvent("mouseenter");
  await p.waitForTimeout(150); // one paint (canvas has no DOM to wait on)
  const after = await darkCount(await shot(), around);
  check(
    mode,
    "hover row → dark outline on map",
    after > before + 40,
    `dark px ${before} → ${after}`,
  );
  await row("77004").dispatchEvent("mouseleave");
  if (street)
    await p.screenshot({ path: "street-hover-outline.png", clip: mapBox });

  // 2. hover the map → row highlight + tooltip
  const [hx, hy] = await screen("77004");
  await p.mouse.move(hx, hy);
  await p
    .waitForSelector('.tbl-wrap tr.hl[data-zip="77004"]', { timeout: 5000 })
    .catch(() => {});
  const hl = await row("77004").getAttribute("class");
  const tip = await p
    .locator(".tip")
    .textContent()
    .catch(() => "");
  check(
    mode,
    "hover map → row highlight + tooltip",
    /hl/.test(hl ?? "") && tip.includes("77004"),
    `row "${hl}", tip "${tip}"`,
  );

  // 3. exclude / include by clicking the map
  await p.mouse.click(hx, hy);
  await p.waitForFunction(() =>
    document
      .querySelector('.tbl-wrap tr[data-zip="77004"]')
      .classList.contains("off"),
  );
  await p.mouse.click(hx, hy);
  await p.waitForFunction(
    () =>
      !document
        .querySelector('.tbl-wrap tr[data-zip="77004"]')
        .classList.contains("off"),
  );
  check(mode, "click map → exclude, click again → include", true);
  await p.mouse.move(mapBox.x + 5, mapBox.y + mapBox.height - 5);

  // 4. PO Box marker is a square (corners filled with the PO color)
  await p.getByRole("tab", { name: /PO Box/ }).click();
  const poZips = (
    await p.locator(".tbl-wrap tbody .zip-btn").allTextContents()
  ).map((s) => s.trim());
  await p.getByRole("tab", { name: /Area ZIPs/ }).click();
  const po = poZips.find((z) => z !== "77002" && REC.get(z));
  // pick a PO ZIP that is not close to another PO marker or the pin
  let best = null;
  for (const z of poZips.slice(1, 25)) {
    const pt = await screen(z);
    if (
      pt[0] < mapBox.x + 60 ||
      pt[0] > mapBox.x + mapBox.width - 60 ||
      pt[1] < mapBox.y + 60 ||
      pt[1] > mapBox.y + mapBox.height - 60
    )
      continue;
    let clear = true;
    for (const o of poZips) {
      if (o === z) continue;
      const q = await screen(o);
      if (Math.hypot(q[0] - pt[0], q[1] - pt[1]) < 14) {
        clear = false;
        break;
      }
    }
    if (clear) {
      best = [z, pt];
      break;
    }
  }
  if (best) {
    // Blob of PO-colored pixels around the marker: a square fills its box (~100%), a circle ~79%.
    const [pz, [px, py]] = best;
    const pts = [];
    for (let x = Math.round(px) - 9; x <= Math.round(px) + 9; x++)
      for (let y = Math.round(py) - 9; y <= Math.round(py) + 9; y++)
        pts.push([x, y]);
    const cols = await pixels(await shot(), pts);
    // Only pixels connected to the marker center (labels nearby are separate blobs).
    const key = (q) => `${q[0]},${q[1]}`;
    const isPo = new Map(
      pts.map((q, i) => [key(q), near(cols[i], hex(pal.pobox), 25)]),
    );
    const seed = pts
      .filter((q) => isPo.get(key(q)))
      .sort(
        (a, b) =>
          Math.hypot(a[0] - px, a[1] - py) - Math.hypot(b[0] - px, b[1] - py),
      )[0];
    const on = [];
    const seen = new Set();
    const stack = seed ? [seed] : [];
    while (stack.length) {
      const q = stack.pop();
      if (seen.has(key(q)) || !isPo.get(key(q))) continue;
      seen.add(key(q));
      on.push(q);
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ])
        stack.push([q[0] + dx, q[1] + dy]);
    }
    const xs = on.map((q) => q[0]),
      ys = on.map((q) => q[1]);
    const w = Math.max(...xs) - Math.min(...xs) + 1,
      h = Math.max(...ys) - Math.min(...ys) + 1;
    const fill = on.length / (w * h);
    check(
      mode,
      "PO Box marker is a square",
      on.length >= 25 && Math.abs(w - h) <= 1 && fill > 0.9,
      `${pz}: ${w}x${h} px, fill ${(fill * 100).toFixed(0)}%`,
    );
  } else
    check(
      mode,
      "PO Box marker is a square",
      false,
      `no free PO marker found (${po})`,
    );

  // 5. buttons: zoom in / out / fit, same place on both maps
  const zoomIn = p.getByRole("button", { name: "Zoom in" });
  const zIn0 = await zoom();
  await move(() => zoomIn.click());
  const zIn1 = await zoom();
  await move(() => p.getByRole("button", { name: "Zoom out" }).click());
  const zOut = await zoom();
  check(
    mode,
    "zoom in / out buttons",
    Math.abs(zIn1 - zIn0 - Math.log2(1.4)) < 0.1 && Math.abs(zOut - zIn0) < 0.1,
    `${zIn0} → ${zIn1} → ${zOut}`,
  );
  const btnBox = await zoomIn.boundingBox();
  check(
    mode,
    "zoom button position",
    Math.abs(btnBox.x - mapBox.x - 14) < 2 &&
      Math.abs(btnBox.y - mapBox.y - 14) < 2,
    JSON.stringify(btnBox),
  );
  const mlCtrl = await p
    .locator(".maplibregl-ctrl-zoom-in, .maplibregl-ctrl-group")
    .count();
  check(mode, "no MapLibre zoom controls", mlCtrl === 0, String(mlCtrl));

  // 6. click a row's ZIP → map zooms to it; fit → back
  await move(() =>
    p.locator('.tbl-wrap tr[data-zip="77004"] .zip-btn').click(),
  );
  const zRow = await zoom();
  check(
    mode,
    "click row ZIP → map zooms to it",
    zRow > z0 + 1,
    `${z0} → ${zRow}`,
  );
  await move(() =>
    p.getByRole("button", { name: "Fit map to results" }).click(),
  );
  check(
    mode,
    "fit button → whole search",
    Math.abs((await zoom()) - z0) < 0.15,
    `${await zoom()} vs ${z0}`,
  );

  // 7. ring labels drawn (SVG: no ZIP label under a ring label; street: label pixels in ring color)
  if (!street) {
    const clash = await p.evaluate(() => {
      const ring = [...document.querySelectorAll(".zmap .ring-lbl")].map((t) =>
        t.getBoundingClientRect(),
      );
      const zipL = [...document.querySelectorAll(".zmap .lbls text")].map((t) =>
        t.getBoundingClientRect(),
      );
      return {
        rings: ring.length,
        overlaps: ring.flatMap((a) =>
          zipL.filter(
            (z) =>
              z.left < a.right &&
              a.left < z.right &&
              z.top < a.bottom &&
              a.top < z.bottom,
          ),
        ).length,
      };
    });
    check(
      mode,
      "ring labels shown, no ZIP label under them",
      clash.rings === 2 && clash.overlaps === 0,
      JSON.stringify(clash),
    );
  } else {
    const top = await screen("77002");
    const outer = {
      lat: REC.get("77002").lat + 10 / 69,
      lng: REC.get("77002").lng,
    };
    REC.set("__ring", outer);
    const [rx, ry] = await screen("__ring");
    const pts = [];
    for (let x = rx - 22; x <= rx + 22; x += 1)
      for (let y = ry - 18; y <= ry - 4; y += 1) pts.push([x, y]);
    const ringColor = await p.evaluate(() =>
      getComputedStyle(document.documentElement)
        .getPropertyValue("--c2")
        .trim(),
    );
    // Labels fade in after a camera move (MapLibre symbol fade): sample until drawn, max 3 s.
    let n = 0;
    for (const t0 = Date.now(); n <= 15 && Date.now() - t0 < 3000;) {
      const px = await pixels(await shot(), pts);
      n = px.filter((c) => near(c, hex(ringColor), 50)).length;
      if (n <= 15) await p.waitForTimeout(100);
    }
    check(
      mode,
      "ring label '10 mi' drawn above the ring",
      n > 15,
      `${n} label px near (${Math.round(rx)},${Math.round(ry)}) center ${top.map(Math.round)}`,
    );
  }

  // 8. move-center crosshair
  await p.getByRole("button", { name: "Move center: click the map" }).click();
  await p.mouse.click(
    mapBox.x + mapBox.width * 0.3,
    mapBox.y + mapBox.height * 0.6,
  );
  await p.waitForFunction(() =>
    /^\d+\.\d+, -\d+\.\d+$/.test(
      document.querySelector(".panel input.input").value,
    ),
  );
  check(
    mode,
    "move-center crosshair places the center",
    true,
    await p.inputValue(".panel input.input"),
  );

  // 9. full screen
  const fs = p.getByRole("button", { name: "Full screen" });
  if (await fs.count()) {
    const zf0 = await zoom();
    await fs.click();
    await p.waitForFunction(() =>
      document.fullscreenElement?.classList.contains("mapbox"),
    );
    await settle();
    const r = await p.locator(".mapbox").boundingBox();
    const zf1 = await zoom();
    if (street) await p.screenshot({ path: "fullscreen-street.png" });
    else await p.screenshot({ path: "fullscreen-svg.png" });
    await p.getByRole("button", { name: "Exit full screen" }).click();
    await p.waitForFunction(() => !document.fullscreenElement);
    check(
      mode,
      "full screen fills the screen and refits",
      r.width >= 1279 && r.height >= 999 && zf1 >= zf0 - 0.05,
      `${r.width}x${r.height}, zoom ${zf0} → ${zf1}`,
    );
  } else check(mode, "full screen button", false, "not shown");

  // Map buttons never change the result: no ZIP removed / added, same count.
  const resultState = () =>
    p.evaluate(() => ({
      off: document.querySelectorAll(".results tbody tr.off").length,
      count: document.querySelector(".results .tabs .count")?.textContent,
    }));
  const resBefore = await resultState();
  for (const label of [
    "Zoom in",
    "Zoom out",
    "Fit map to results",
    "Move center: click the map",
    "Move center: click the map",
  ]) {
    const box = await p.locator(`button[aria-label="${label}"]`).boundingBox();
    await p.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    await p.waitForTimeout(400);
  }
  await p.click(".key-toggle");
  await p.click(".key-toggle");
  const resAfter = await resultState();
  check(
    mode,
    "map buttons never remove / add ZIPs",
    resBefore.off === resAfter.off && resBefore.count === resAfter.count,
    `${JSON.stringify(resBefore)} → ${JSON.stringify(resAfter)}`,
  );

  // Map key: small, folds away with its toggle, remembered after reload.
  const keyBox = await p.$eval(".key-box", (e) => {
    const r = e.getBoundingClientRect();
    return { w: r.width, h: r.height };
  });
  check(
    mode,
    "map key is small (≤ 230 px wide)",
    keyBox.w <= 230,
    JSON.stringify(keyBox),
  );
  await p.click(".key-toggle");
  await p.waitForSelector(".key", { state: "hidden" });
  const closed = await p.$eval(
    ".key-box",
    (e) => e.getBoundingClientRect().height,
  );
  check(mode, "map key folds to its toggle", closed <= 34, String(closed));
  check(
    mode,
    "folded key: toggle says expanded=false",
    (await p.getAttribute(".key-toggle", "aria-expanded")) === "false",
  );
  await p.click(".key-toggle");
  await p.waitForSelector(".key", { state: "visible" });
  check(mode, "map key opens again", true);

  check(mode, "no page errors", errors.length === 0, errors.join(" | "));
  await p.close();
}

for (const mode of ["svg", "street"]) await runMode(mode);
await b.close();
console.log(`\n${results.filter(Boolean).length}/${results.length} passed`);
process.exit(results.every(Boolean) ? 0 : 1);
