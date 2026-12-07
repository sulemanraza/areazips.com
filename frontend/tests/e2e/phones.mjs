// Phones + center pins. (1) Stats bar at 360 / 390 px, light + dark, every tool
// and location page: labels wrap only at spaces (never inside a word), values
// are never cut. (2) Center pins on top with a halo; PO Box squares under a pin
// or its label are hidden – SVG map and street map.
import {
  BASE,
  browser,
  check,
  failCount,
  open,
  streetOn,
  toTool,
} from "./helpers.mjs";

const PAGES = [
  ["radius", ""],
  ["ZIP map", "zip-code-map/#zip=77002"],
  ["distance", "zip-code-distance/"],
  ["county", "county-by-zip-code/"],
  ["TX", "zip-codes/tx/"],
  ["Houston", "zip-codes/tx/houston/"],
  ["NYC", "zip-codes/ny/new-york/"],
];

/** Stats cells whose label breaks inside a word or whose value is cut. */
const statProblems = () =>
  [...document.querySelectorAll(".totals > div")].flatMap((cell) => {
    const dt = cell.querySelector("dt");
    const val = cell.querySelector(".val");
    const out = [];
    const text = dt.firstChild;
    if (text?.nodeType === 3) {
      // A label in more lines than it has words was broken inside a word.
      const r = document.createRange();
      r.selectNodeContents(text);
      const lines = new Set(
        [...r.getClientRects()].map((b) => Math.round(b.top)),
      );
      const words = text.textContent.trim().split(/\s+/).length;
      if (lines.size > words) out.push(`label "${text.textContent}" broken`);
    }
    if (val) {
      const c = cell.getBoundingClientRect();
      const v = val.getBoundingClientRect();
      if (val.scrollWidth > val.clientWidth + 1 || v.right > c.right + 1)
        out.push(`value "${val.textContent}" cut`);
    }
    return out;
  });

for (const scheme of ["light", "dark"])
  for (const width of [360, 390]) {
    const { ctx, p } = await open({
      viewport: { width, height: 800 },
      colorScheme: scheme,
    });
    for (const [name, path] of PAGES) {
      await p.goto(BASE + path);
      await p.waitForSelector(".totals .val");
      await p.waitForTimeout(1800); // results / lists fill the figures
      const probs = await p.evaluate(statProblems);
      check(
        `${scheme} ${width}px ${name}: stats labels whole, values not cut`,
        probs.length === 0,
        probs.join(" | "),
      );
    }
    check(
      `${scheme} ${width}px: no console errors`,
      p.errors.length === 0,
      p.errors.join(" | "),
    );
    await ctx.close();
  }

// ---------- Center pins ----------
/** SVG map: pins drawn after every PO square; no shown square under a pin or label. */
const pinProblems = () => {
  const pins = [...document.querySelectorAll(".zmap g.pin")];
  const pos = [...document.querySelectorAll(".zmap rect.po")];
  const out = [];
  const last = pos.at(-1);
  for (const pin of pins) {
    if (
      last &&
      !(last.compareDocumentPosition(pin) & Node.DOCUMENT_POSITION_FOLLOWING)
    )
      out.push("pin under squares");
    const lbl = pin.querySelector(".pin-lbl");
    if (lbl && getComputedStyle(lbl).paintOrder.indexOf("stroke") !== 0)
      out.push("label without halo");
    const boxes = [pin.querySelector(".pin-body"), lbl]
      .filter(Boolean)
      .map((e) => e.getBoundingClientRect());
    for (const sq of pos) {
      if (sq.classList.contains("under")) continue;
      const s = sq.getBoundingClientRect();
      if (
        boxes.some(
          (b) =>
            s.right > b.left &&
            s.left < b.right &&
            s.bottom > b.top &&
            s.top < b.bottom,
        )
      )
        out.push(`square ${sq.dataset.z} on the pin`);
    }
  }
  return {
    pins: pins.length,
    under: document.querySelectorAll(".zmap rect.po.under").length,
    out,
  };
};

for (const [name, path] of [
  ["Houston", "zip-codes/tx/houston/"],
  ["NYC", "zip-codes/ny/new-york/"],
  ["TX", "zip-codes/tx/"],
  ["radius", ""],
  ["distance", "zip-code-distance/"],
]) {
  const { ctx, p } = await open();
  await p.goto(BASE + path);
  await toTool(p);
  await p.waitForSelector(".zmap g.pin", { timeout: 30000 });
  await p.waitForTimeout(1500);
  const r = await p.evaluate(pinProblems);
  check(
    `SVG ${name}: pin + label on top with a halo, no PO square on them`,
    r.pins > 0 && r.out.length === 0,
    `${r.pins} pins, ${r.under} squares hidden; ${r.out.slice(0, 3).join(" | ")}`,
  );
  if (name === "Houston" || name === "NYC") {
    check(
      `SVG ${name}: squares under the pin are hidden`,
      r.under > 0,
      String(r.under),
    );
    await streetOn(p);
    await p.waitForSelector(".street-map[data-po-under]");
    await p.waitForTimeout(800);
    const under = await p.getAttribute(".street-map", "data-po-under");
    check(
      `street ${name}: PO squares under the pin are hidden`,
      under.trim().split(" ").filter(Boolean).length > 0,
      under,
    );
  }
  check(
    `${name}: no console errors`,
    p.errors.length === 0,
    p.errors.join(" | "),
  );
  await ctx.close();
}

await browser.close();
process.exit(failCount() ? 1 : 0);
