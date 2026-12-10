// Radius tool (home): every control, exports, share link, paste list, near me, edge inputs.
import { launch, BASE, OUT, log, issue, step, openPage, popoverCheck, dl, clip, shot } from "./pw.mjs";
import * as F from "./files.mjs";

const b = await launch();
const W = +(process.env.W ?? 1440), H = +(process.env.H ?? 900);
const { ctx, p } = await openPage(b, { w: W, h: H, geo: { latitude: 42.3587, longitude: -71.0568 } });
log(`\n===== RADIUS part 2 ${W}x${H} ${new Date().toISOString()}`);
const ready = () => p.waitForSelector('.results[data-status="ready"]', { timeout: 30000 });
const stats = async () => (await p.locator("[data-tool] .totals").first().innerText().catch(() => "")).replace(/\s+/g, " ").slice(0, 160);
const tabs = async () => (await p.locator("#ztype-tab-area").innerText()).replace(/\s+/g, " ") + " | " + (await p.locator("#ztype-tab-po").innerText()).replace(/\s+/g, " ");
const toTool = () => p.evaluate(() => { document.documentElement.style.scrollBehavior = "auto"; scrollTo(0, document.querySelector("[data-tool]").getBoundingClientRect().top + scrollY - 8); });
const setCenter = async (v, i = 0) => { await p.fill(`#center-${i}`, v); await p.press(`#center-${i}`, "Enter"); await p.waitForTimeout(1200); await ready(); };

await step(p, "load", async () => { await p.goto(BASE); await ready(); await toTool(); return await tabs(); });
await step(p, "table sort (each header twice)", async () => {
  const out = [];
  for (const h of ["ZIP", "Miles", "City", "County", "State"]) {
    const btn = p.locator(`#ztype-panel-area thead button[aria-label="${h}"]`);
    for (let k = 0; k < 2; k++) {
      await btn.click(); await p.waitForTimeout(250);
      const col = { ZIP: 2, Miles: 3, City: 4, County: 5, State: 6 }[h];
      const vals = await p.locator(`#ztype-panel-area tbody tr td:nth-child(${col})`).allInnerTexts();
      const num = h === "Miles" || h === "ZIP";
      const v = vals.slice(0, 30).map((x) => (num ? parseFloat(x) : x.toLowerCase()));
      const asc = v.every((x, i) => i === 0 || v[i - 1] <= x), desc = v.every((x, i) => i === 0 || v[i - 1] >= x);
      out.push(`${h}${k}:${asc ? "asc" : desc ? "desc" : "UNSORTED"}`);
      const sortAttr = await btn.evaluate((e) => e.closest("th")?.getAttribute("aria-sort"));
      if (!asc && !desc) issue(`radius table sort ${h} click ${k + 1}: not sorted (${v.slice(0, 5)})`);
      out.push(sortAttr ?? "no-aria-sort");
    }
  }
  return out.join(" ");
});
await step(p, "Boston 10 mi", async () => { await setCenter("02108"); await p.locator('input[aria-label="Ring 1 radius in miles"]').fill("10"); await p.keyboard.press("Tab"); await p.waitForTimeout(1500); await ready(); return await tabs(); });
const ex = (k) => p.locator(`[data-tool] [data-export="${k}"]`).first();
await step(p, "Excel", async () => { const f = await dl(p, () => ex("xlsx").click()); const r = F.excel(f.path); if (r.numericZips || !r.leadingZero) issue(`radius Excel ZIPs: ${JSON.stringify(r)}`); return f.name + " " + JSON.stringify(r); });
// Edge inputs on the center field
for (const v of ["00000", "1234", "abcde", "", "99999", "77252", "Springfield", "Portland", "Portland, OR", "Kansas City", "77002-1234", "  77002  "]) {
  await step(p, `center "${v}"`, async () => {
    await p.fill("#center-0", v); await p.press("#center-0", "Enter"); await p.waitForTimeout(1500);
    const msg = await p.evaluate(() => [...document.querySelectorAll("[data-tool] [role=alert], [data-tool] .err, [data-tool] .error, [data-tool] [aria-invalid=true]")].map((e) => e.innerText || e.id).join(" | "));
    const list = await p.locator("[data-tool] datalist option, [role=listbox] [role=option]").allInnerTexts().catch(() => []);
    await shot(p, `home-${W}x${H}-light-center-${v.replace(/[^a-z0-9]/gi, "_") || "empty"}-review`);
    return `msg: ${msg.slice(0, 160)} | tabs ${await tabs()} | opts ${list.slice(0, 5)}`;
  });
}
await step(p, "radius 500 mi / 9999", async () => {
  await setCenter("77002");
  for (const v of ["500", "9999", "-5", "0"]) {
    await p.locator('input[aria-label="Ring 1 radius in miles"]').fill(v); await p.keyboard.press("Tab"); await p.waitForTimeout(4000);
    log(`   radius ${v}: field=${await p.inputValue('input[aria-label="Ring 1 radius in miles"]')} ${await tabs()}`);
  }
  await shot(p, `home-${W}x${H}-light-radius-big-review`);
  return "see lines";
}, 90000);
// Near me
await step(p, "hero near me", async () => { await p.evaluate(() => scrollTo(0, 0)); await p.click(".hero [data-near-me]"); await p.waitForTimeout(3000); await ready(); return `${await p.inputValue("#center-0")} ${await tabs()} y=${await p.evaluate(() => scrollY)}`; });
for (const m of [5, 50]) await step(p, `near me ${m} mi button`, async () => { await p.locator(`[data-near-me="${m}"]`).last().click(); await p.waitForTimeout(3000); return `${await p.inputValue("#center-0")} ${await tabs()}`; });
log(`console errors total: ${p.errs.length}, net fails: ${p.fails.length}`);
await b.close();
