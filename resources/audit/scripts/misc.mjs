// Hub, text pages, 404, theme switch, mobile menu, back-to-top, consent (US / DE), privacy links.
import { launch, BASE, OUT, log, issue, step, openPage, clip, shot } from "./pw.mjs";

const b = await launch();
log(`\n===== MISC ${new Date().toISOString()}`);
let { ctx, p } = await openPage(b, { w: 1440, h: 900 });

// Hub
for (const q of ["Houston", "77002", "Texas", "Springfield", "zzz", ""]) await step(p, `hub search "${q}"`, async () => {
  await p.goto(BASE + "zip-codes/"); await p.waitForTimeout(1500);
  await p.fill("#hub-q", q); await p.press("#hub-q", "Enter"); await p.waitForTimeout(3000);
  const hint = await p.locator("#hub-q-hint").innerText().catch(() => "");
  await shot(p, `zip-codes-1440x900-light-hub-search-${q || "empty"}-review`);
  return `→ ${p.url()} | hint: ${hint.replace(/\s+/g, " ").slice(0, 120)}`;
});
await step(p, "hub tiles + A–Z links", async () => { await p.goto(BASE + "zip-codes/"); await p.waitForTimeout(1500); const live = await p.locator(".tiles a").evaluateAll((a) => a.map((x) => x.getAttribute("href"))); const all = await p.locator("main a[href^='/']").evaluateAll((a) => [...new Set(a.map((x) => x.getAttribute("href").split("#")[0]))]); const bad = []; for (const h of all) { const r = await ctx.request.get(new URL(h, BASE).href, { maxRedirects: 0 }); if (r.status() !== 200) bad.push(h + ":" + r.status()); } return `live tiles ${live.join(" ")} | ${all.length} links, bad ${bad.join(" ") || "none"}`; }, 120000);
await step(p, "hub non-live tile (e.g. Ohio) click", async () => { const t = p.locator(".tiles span.t").first(); const tt = await t.getAttribute("title"); const txt = await t.innerText(); await t.click(); await p.waitForTimeout(500); return `${txt} title=${tt} url=${p.url()}`; });

// Text pages
for (const path of ["data-sources/", "about/", "contact/", "privacy/", "terms/"]) await step(p, "text " + path, async () => {
  await p.goto(BASE + path); await p.waitForTimeout(1200);
  const links = await p.locator("main a[href]").evaluateAll((a) => a.map((x) => x.getAttribute("href")));
  const bad = [];
  for (const h of [...new Set(links)].filter((h) => h.startsWith("/") || h.startsWith("https://areazips.com"))) { const r = await ctx.request.get(new URL(h.split("#")[0], BASE).href, { maxRedirects: 0 }); if (r.status() !== 200) bad.push(h + ":" + r.status()); }
  const ext = [...new Set(links)].filter((h) => /^https?:/.test(h) && !h.includes("areazips.com"));
  const buttons = await p.locator("main button").allInnerTexts();
  let copied = "";
  const cb = p.locator('main button:has-text("Copy")');
  if (await cb.count()) { await cb.first().click(); await p.waitForTimeout(400); copied = (await clip(p)).slice(0, 120); }
  const mail = links.filter((h) => h.startsWith("mailto:"));
  return `${links.length} links, bad internal: ${bad.join(" ") || "none"}; external ${ext.length}; mailto ${mail.join(" ")}; buttons ${buttons.join("/")}; copied "${copied}"`;
}, 120000);
await step(p, "external links status (data-sources + about)", async () => {
  const out = [];
  for (const path of ["data-sources/", "about/", "privacy/", "terms/"]) {
    await p.goto(BASE + path); await p.waitForTimeout(800);
    const ext = await p.locator("main a[href^='http']").evaluateAll((a) => [...new Set(a.map((x) => x.href))].filter((h) => !h.includes("areazips.com")));
    for (const h of ext) { try { const r = await ctx.request.get(h, { timeout: 20000, maxRedirects: 5 }); if (r.status() >= 400) out.push(`${path} ${h} ${r.status()}`); } catch (e) { out.push(`${path} ${h} ERR ${String(e).slice(0, 60)}`); } }
  }
  if (out.length) issue("external links failing: " + out.join(" ; "));
  return out.join(" ; ") || "all < 400";
}, 300000);

// 404
await step(p, "404 page", async () => {
  const r = await p.goto(BASE + "no-such-page-audit/"); await p.waitForTimeout(1200);
  const h1 = await p.locator("h1").innerText();
  const inp = p.locator("main input").first();
  let after = "";
  if (await inp.count()) { await inp.fill("77002"); await inp.press("Enter"); await p.waitForTimeout(2500); after = p.url(); }
  await p.goto(BASE + "no-such-page-audit/"); await p.waitForTimeout(800);
  const links = await p.locator("main a[href]").evaluateAll((a) => a.map((x) => x.getAttribute("href")));
  return `status ${r.status()} h1 "${h1}" search→ ${after} links ${links.join(" ")}`;
});

// Theme switch
await step(p, "theme switch + persist", async () => {
  await p.goto(BASE); await p.waitForTimeout(1000);
  const t0 = await p.evaluate(() => document.documentElement.dataset.theme);
  await p.click('button[aria-label="Switch dark or light theme"]'); await p.waitForTimeout(400);
  const t1 = await p.evaluate(() => document.documentElement.dataset.theme);
  await p.reload(); await p.waitForTimeout(800);
  const t2 = await p.evaluate(() => [document.documentElement.dataset.theme, localStorage.getItem("az-theme")]);
  await p.goto(BASE + "zip-code-map/"); await p.waitForTimeout(800);
  const t3 = await p.evaluate(() => document.documentElement.dataset.theme);
  await p.click('button[aria-label="Switch dark or light theme"]');
  return `${t0} → ${t1} → reload ${t2} → other page ${t3}`;
});
await step(p, "theme switch with street map on (map restyles)", async () => {
  await p.goto(BASE); await p.waitForSelector('.results[data-status="ready"]');
  await p.evaluate(() => scrollTo(0, document.querySelector("[data-tool]").getBoundingClientRect().top + scrollY - 8));
  await p.click("[data-street]"); await p.waitForSelector(".maplibregl-canvas", { timeout: 30000 }); await p.waitForTimeout(3000);
  await p.evaluate(() => document.querySelector('button[aria-label="Switch dark or light theme"]').click()); await p.waitForTimeout(3000);
  await shot(p, "home-1440x900-dark-street-after-theme-switch-review");
  await p.evaluate(() => document.querySelector('button[aria-label="Switch dark or light theme"]').click()); await p.waitForTimeout(1000);
  return `errors so far ${p.errs.length}`;
}, 60000);

// Back to top
await step(p, "back-to-top", async () => {
  await p.goto(BASE + "zip-codes/tx/"); await p.waitForTimeout(1500);
  await p.evaluate(() => (document.documentElement.style.scrollBehavior = "auto"));
  const before = await p.locator(".to-top").evaluate((e) => getComputedStyle(e).visibility);
  await p.evaluate(() => scrollTo(0, document.body.scrollHeight)); await p.waitForTimeout(800);
  const shown = await p.locator(".to-top").evaluate((e) => [e.hasAttribute("data-shown"), getComputedStyle(e).visibility]);
  await p.click(".to-top"); await p.waitForTimeout(1500);
  const y = await p.evaluate(() => scrollY);
  const focus = await p.evaluate(() => document.activeElement?.tagName + "#" + document.activeElement?.id);
  return `before ${before}; at bottom ${shown}; after click y=${y} focus=${focus}`;
});
await ctx.close();

// Mobile menu
({ ctx, p } = await openPage(b, { w: 390, h: 844 }));
await step(p, "mobile menu", async () => {
  await p.goto(BASE + "about/"); await p.waitForTimeout(1200);
  const m = p.locator('button[aria-label="Open menu"]');
  await m.click(); await p.waitForTimeout(500);
  const open = await p.evaluate(() => { const n = document.querySelector("#main-nav"); const r = n.getBoundingClientRect(); return { exp: document.querySelector(".menu-btn").getAttribute("aria-expanded"), label: document.querySelector(".menu-btn").getAttribute("aria-label"), vis: getComputedStyle(n).visibility, h: Math.round(r.height), links: [...n.querySelectorAll("a")].map((a) => a.innerText.trim()).join("/") }; });
  await shot(p, "about-390x844-light-menu-open-review");
  await p.keyboard.press("Escape"); await p.waitForTimeout(400);
  const afterEsc = await p.locator(".menu-btn").getAttribute("aria-expanded");
  await m.click(); await p.waitForTimeout(400);
  await p.locator("#main-nav a").nth(1).click(); await p.waitForTimeout(2000);
  const afterNav = [p.url(), await p.locator(".menu-btn").getAttribute("aria-expanded")];
  // tab order inside menu
  await p.locator(".menu-btn").click(); await p.waitForTimeout(300);
  const tabs = [];
  for (let i = 0; i < 8; i++) { await p.keyboard.press("Tab"); tabs.push(await p.evaluate(() => (document.activeElement.innerText || document.activeElement.getAttribute("aria-label") || document.activeElement.tagName).trim().slice(0, 20))); }
  return `${JSON.stringify(open)} | Esc → ${afterEsc} | nav → ${afterNav} | tab order: ${tabs.join(" > ")}`;
});
await step(p, "mobile back-to-top over tool?", async () => {
  await p.goto(BASE); await p.waitForSelector('.results[data-status="ready"]');
  const res = [];
  for (const f of [0.3, 0.5, 0.7, 0.9]) {
    await p.evaluate((f) => { const t = document.querySelector("[data-tool]"); scrollTo(0, t.getBoundingClientRect().top + scrollY + t.offsetHeight * f - innerHeight / 2); }, f); await p.waitForTimeout(700);
    res.push(await p.evaluate(() => { const b = document.querySelector(".to-top"); const r = b.getBoundingClientRect(); const t = document.querySelector("[data-tool]").getBoundingClientRect(); const vis = getComputedStyle(b).visibility === "visible" && b.hasAttribute("data-shown"); return vis && r.top < t.bottom && r.bottom > t.top ? "OVER-TOOL" : vis ? "shown" : "hidden"; }));
  }
  if (res.includes("OVER-TOOL")) issue("mobile back-to-top over tool: " + res);
  return res.join(",");
});
await ctx.close();

// Consent – DE and US (Google hosts answered locally: no real hits)
async function consentCtx(loc, tz, w, h) {
  const r = await openPage(b, { w, h, loc, tz });
  await r.ctx.addInitScript(() => Object.defineProperty(Navigator.prototype, "webdriver", { get: () => false }));
  await r.ctx.route(/googletagmanager\.com|google-analytics\.com|analytics\.google\.com/, (q) => { r.p.gaHits = (r.p.gaHits ?? 0) + 1; return q.fulfill({ status: 204, body: "" }); });
  return r;
}
for (const [w, h] of [[1440, 900], [390, 844], [360, 740]]) {
  ({ ctx, p } = await consentCtx("DE", "Europe/Berlin", w, h));
  await step(p, `consent DE ${w}`, async () => {
    await p.goto(BASE); await p.waitForTimeout(3000);
    const ban = p.locator('[data-choice="granted"]');
    const vis = await ban.isVisible();
    const box = await p.evaluate(() => { const b = document.querySelector('[data-choice="granted"]').closest("[role=dialog], [role=region], aside, section, div"); const r = b.getBoundingClientRect(); const ac = document.activeElement; return { top: Math.round(r.top), h: Math.round(r.height), vh: innerHeight, role: b.getAttribute("role"), focus: ac?.innerText?.slice(0, 20) || ac?.tagName }; });
    await shot(p, `home-${w}x${h}-light-consent-banner-review`);
    const gaBefore = p.gaHits ?? 0;
    // Tab reaches banner buttons?
    await p.click('[data-choice="granted"]'); await p.waitForTimeout(2500);
    const after = { banner: await ban.isVisible(), store: await p.evaluate(() => localStorage.getItem("az-consent")), ga: p.gaHits ?? 0 };
    const cs = p.locator("button.link-btn:not([data-privacy-choices])");
    const csText = await cs.innerText().catch(() => "?");
    await cs.click(); await p.waitForTimeout(800);
    const reopened = await ban.isVisible();
    await p.click('[data-choice="denied"]'); await p.waitForTimeout(800);
    const rej = await p.evaluate(() => localStorage.getItem("az-consent"));
    return `banner ${vis} ${JSON.stringify(box)} gaBefore=${gaBefore} → accept ${JSON.stringify(after)} | footer "${csText}" reopens=${reopened} → reject store=${rej}`;
  });
  await ctx.close();
}
({ ctx, p } = await consentCtx("US", "America/Chicago", 1440, 900));
await step(p, "consent US + Your privacy choices", async () => {
  await p.goto(BASE); await p.waitForTimeout(3000);
  const vis = await p.locator('[data-choice="granted"]').isVisible();
  const footerBtns = await p.locator("footer button").evaluateAll((bs) => bs.map((b) => `"${b.innerText.trim()}" vis=${b.getBoundingClientRect().width > 0 && getComputedStyle(b).visibility !== "hidden"} w=${Math.round(b.getBoundingClientRect().width)}`));
  const ga0 = p.gaHits ?? 0;
  await p.click("[data-privacy-choices]"); await p.waitForTimeout(1200);
  const msg = await p.evaluate(() => [...document.querySelectorAll("[role=status], .toast")].map((e) => e.innerText).join(" | "));
  const store = await p.evaluate(() => localStorage.getItem("az-consent"));
  await shot(p, "home-1440x900-light-us-privacy-choices-review");
  return `banner=${vis} footer ${footerBtns.join(" ; ")} gaHits=${ga0} → clicked: msg "${msg}" store=${store}`;
});
await ctx.close();
// Time zone only (trace fails) → Europe fallback
({ ctx, p } = await consentCtx(null, "Europe/Madrid", 1440, 900));
await step(p, "consent trace 404 + Europe/Madrid tz", async () => { await p.goto(BASE); await p.waitForTimeout(3000); return `banner=${await p.locator('[data-choice="granted"]').isVisible()} ga=${p.gaHits ?? 0}`; });
await ctx.close();
await b.close();
