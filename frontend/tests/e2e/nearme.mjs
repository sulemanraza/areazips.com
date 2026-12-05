// Hero "ZIP codes near me" (mocked location: allowed + denied) and Google Ads batches.
import { chromium } from "playwright-core";

const BASE = "http://localhost:4173/";
const results = [];
const check = (name, ok, info = "") => {
  results.push(ok);
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${info ? " – " + info : ""}`);
};
const b = await chromium.launch();
const errors = [];

async function open(ctxOpts) {
  const ctx = await b.newContext({
    viewport: { width: 1440, height: 900 },
    ...ctxOpts,
  });
  const p = await ctx.newPage();
  p.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  p.on("pageerror", (e) => errors.push(String(e)));
  return { ctx, p };
}
const ready = (p) => p.waitForSelector('.results[data-status="ready"]');

// --- allowed: Boston point, rounded to 3 decimals, radius 10 mi, scroll to results ---
{
  let asked = 0;
  const { ctx, p } = await open({
    geolocation: { latitude: 42.358712, longitude: -71.056823 },
    permissions: ["geolocation"],
  });
  await p.exposeFunction("__asked", () => asked++);
  await p.addInitScript(() => {
    const orig = navigator.geolocation.getCurrentPosition.bind(
      navigator.geolocation,
    );
    navigator.geolocation.getCurrentPosition = (...a) => {
      window.__asked();
      return orig(...a);
    };
  });
  await p.goto(BASE);
  await ready(p);
  const example = await p.inputValue(".panel input.input");
  check(
    "on load: 77002 example kept, location not asked",
    example === "77002" && asked === 0,
    `${example}, asked ${asked}`,
  );
  const btn = p.locator(".hero [data-near-me]");
  check(
    "hero button text + note",
    (await btn.textContent()).includes("ZIP codes near me") &&
      (await p.locator(".hero-near-note").textContent()) ===
        "Your location stays in your browser.",
  );
  await btn.click();
  await p.waitForFunction(() =>
    document.querySelector(".panel input.input").value.startsWith("42.359"),
  );
  await ready(p);
  const val = await p.inputValue(".panel input.input");
  const rings = await p
    .locator(".ring-row input.input")
    .evaluateAll((els) => els.map((e) => e.value));
  check(
    "center = location rounded to 3 decimals",
    val === "42.359, -71.057",
    val,
  );
  check(
    "radius = 10 mi",
    rings.length === 1 && rings[0] === "10",
    JSON.stringify(rings),
  );
  // smooth scroll: wait until scrollY has not changed for 10 frames
  await p.waitForFunction(
    () =>
      new Promise((r) => {
        let last = scrollY,
          same = 0;
        const tick = () => {
          same = scrollY === last ? same + 1 : 0;
          last = scrollY;
          if (same >= 10) r(true);
          else requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      }),
  );
  const top = await p
    .locator(".results")
    .evaluate((e) => e.getBoundingClientRect().top);
  check(
    "scrolled to the results (below sticky header)",
    top >= 60 && top < 120,
    String(top),
  );
  const first = (
    await p.locator(".tbl-wrap tbody .zip-btn").first().textContent()
  ).trim();
  check("results are around Boston", first.startsWith("02"), first);
  await ctx.close();
}

// --- denied ---
{
  const { ctx, p } = await open({ permissions: [] });
  await p.addInitScript(() => {
    navigator.geolocation.getCurrentPosition = (_ok, fail) =>
      setTimeout(
        () => fail({ code: 1, message: "User denied Geolocation" }),
        10,
      );
  });
  await p.goto(BASE);
  await ready(p);
  await p.click(".hero [data-near-me]");
  await p.waitForFunction(() =>
    document.querySelector(".toast")?.textContent.includes("Location is off"),
  );
  const msg = await p.locator(".toast").textContent();
  check(
    "denied: clear message",
    msg === "Location is off. Type a ZIP code or city instead.",
    msg,
  );
  const focused = await p.evaluate(() =>
    document.activeElement?.matches(".panel input.input"),
  );
  check("denied: center field focused", focused);
  check(
    "denied: example search kept",
    (await p.inputValue(".panel input.input")) === "77002",
  );
  await ctx.close();
}

// --- Google Ads batches: NYC 80 mi has > 1,000 area ZIPs ---
{
  const { ctx, p } = await open({ permissions: [] });
  await ctx.grantPermissions(["clipboard-read", "clipboard-write"], {
    origin: BASE,
  });
  await p.goto(`${BASE}#c=10001&r=80&u=mi&m=center`);
  await p.reload();
  await ready(p);
  const area = Number(
    (await p.locator('[role="tab"] .count').first().textContent()).replace(
      /,/g,
      "",
    ),
  );
  const total = Math.ceil(area / 1000);
  const btn = p.locator('[data-export="google-ads"]');
  check(
    "batch label shown",
    area > 1000 &&
      (await btn.textContent()).includes(`Copy batch 1 of ${total}`),
    `${area} ZIPs`,
  );
  check(
    "one-line explanation",
    (await p.locator("[data-ads-batches]").textContent()).includes(
      "1,000 ZIPs per paste",
    ),
  );
  const seen = [];
  for (let i = 0; i < total; i++) {
    await btn.click();
    await p.waitForFunction(
      (n) =>
        document
          .querySelector('[data-export="google-ads"]')
          .textContent.includes(`Copy batch ${n} of`),
      ((i + 1) % total) + 1,
    );
    seen.push(
      (await p.evaluate(() => navigator.clipboard.readText())).split("\n"),
    );
  }
  const sizes = seen.map((s) => s.length);
  const all = seen.flat();
  check(
    "batches of 1,000, nothing lost or repeated",
    sizes.slice(0, -1).every((n) => n === 1000) &&
      all.length === area &&
      new Set(all).size === area,
    JSON.stringify(sizes),
  );
  check(
    "after the last batch it starts at 1 again",
    (await btn.textContent()).includes(`Copy batch 1 of ${total}`),
  );
  await ctx.close();
}

check("no console errors", errors.length === 0, errors.join(" | "));
await b.close();
console.log(`\n${results.filter(Boolean).length}/${results.length} passed`);
process.exit(results.every(Boolean) ? 0 : 1);
