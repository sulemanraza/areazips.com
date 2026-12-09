// Text pages (Step 5): /data-sources/, /about/, /contact/, /privacy/, /terms/,
// the 404 page, sitemap.xml, robots.txt, llms.txt and the OG images.
// Static HTML (one H1, title, canonical, schema), every internal link answers
// 200, mailto, credits rule, 404 links + search, 360 / 1440 light + dark
// without sideways scroll, no console errors. Screenshots: text-*.png.
import { readFileSync } from "node:fs";
import { BASE, browser, check, failCount, open } from "./helpers.mjs";

const SOURCES = JSON.parse(
  readFileSync(new URL("../../data/us/sources.json", import.meta.url), "utf8"),
);
const ORIGIN = "https://areazips.com";
const TEXT_PAGES = ["data-sources", "about", "contact", "privacy", "terms"];
const EMAIL = "hello@areazips.com";

/** All JSON-LD objects of an HTML string (arrays flattened). */
const schemas = (html) =>
  [
    ...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g),
  ].flatMap((m) => [JSON.parse(m[1])].flat());
const types = (html) => schemas(html).map((o) => o["@type"]);
const get = async (path) => {
  const r = await fetch(new URL(path, BASE));
  return { status: r.status, type: r.headers.get("content-type") ?? "", r };
};
/** Internal link targets of an HTML string (no hash, no query). */
const internalLinks = (html) =>
  [...html.matchAll(/href="(\/[^"#?]*)/g)]
    .map((m) => m[1])
    .filter((h) => !h.startsWith("/_next/"));

// ---------- Static HTML of each text page ----------
const titles = new Set();
const checkedLinks = new Map();
for (const name of TEXT_PAGES) {
  const res = await get(`${name}/`);
  const html = await res.r.text();
  check(`/${name}/: 200`, res.status === 200);
  check(`/${name}/: one h1`, (html.match(/<h1[\s>]/g) ?? []).length === 1);
  const title = html.match(/<title>(.*?)<\/title>/)?.[1] ?? "";
  check(`/${name}/: unique title`, title && !titles.has(title), title);
  titles.add(title);
  check(
    `/${name}/: meta description`,
    /<meta name="description" content="[^"]{60,}"/.test(html),
  );
  check(
    `/${name}/: canonical with trailing slash`,
    html.includes(`rel="canonical" href="${ORIGIN}/${name}/"`),
  );
  check(
    `/${name}/: default OG image`,
    html.includes(`property="og:image" content="${ORIGIN}/og-image.png"`),
  );
  const t = types(html);
  check(
    `/${name}/: BreadcrumbList + Organization with email`,
    t.includes("BreadcrumbList") &&
      schemas(html).some(
        (o) => o["@type"] === "Organization" && o.email === EMAIL,
      ),
    t.join(", "),
  );
  check(
    `/${name}/: footer has exactly 2 legal lines`,
    (html.match(/<div class="ftr-legal">(.*?)<\/div>/)?.[1].match(/<p>/g) ?? [])
      .length === 2,
  );
  if (name !== "data-sources")
    check(
      `/${name}/: no full credits (OpenStreetMap / ODbL only on /data-sources/)`,
      !/OpenStreetMap|ODbL/.test(html),
    );
  for (const href of internalLinks(html)) {
    if (!checkedLinks.has(href))
      checkedLinks.set(href, (await get(href)).status);
  }
}
const broken = [...checkedLinks].filter(([, s]) => s !== 200);
check(
  `internal links on the text pages answer 200 (${checkedLinks.size} links)`,
  broken.length === 0,
  broken.map(([h, s]) => `${h} ${s}`).join(", "),
);

// ---------- Page by page ----------
{
  const html = await (await get("data-sources/")).r.text();
  const rows = (html.match(/<tr data-source="/g) ?? []).length;
  check(
    "data sources: one table row per source in sources.json",
    rows === SOURCES.sources.length,
    `${rows} vs ${SOURCES.sources.length}`,
  );
  check(
    "data sources: every source shows its version and link",
    SOURCES.sources.every(
      (s) =>
        html.includes(s.url.replaceAll("&", "&amp;")) &&
        (!s.version || html.includes(s.version.replaceAll("&", "&amp;"))),
    ),
  );
  for (const [label, re] of [
    ["city rule", /GeoNames place name equals the city name/],
    ["NYC 5 boroughs", /Staten Island \(Richmond County\)/],
    [
      "Chicago override",
      /State &amp; Madison \((<!-- -->)?41\.8819, −87\.6278/,
    ],
    ["ZIP location rule", /Census internal point of the 2020 ZCTA/],
    ["downtown ZIP rule", /population &gt; 0 and land area &gt; 0\.0 sq mi/],
    ["Connecticut note", /9 planning regions/],
    ["limits: no APO/FPO, no territories", /APO\/FPO.*Puerto Rico/],
    ["glossary ZIP vs ZCTA", /ZIP code vs ZCTA/],
    ["street map credits", /OpenStreetMap contributors.*ODbL/],
  ])
    check(`data sources: ${label}`, re.test(html));
}
{
  const html = await (await get("about/")).r.text();
  check(
    "about: LinkedIn link with rel=me noopener",
    /<a href="https:\/\/www\.linkedin\.com\/in\/sulemanraza\/" rel="me noopener">Suleman Raza<\/a>/.test(
      html,
    ),
  );
  const s = schemas(html);
  check(
    "about: AboutPage schema",
    s.some((o) => o["@type"] === "AboutPage"),
  );
  check(
    "about: Person schema (name, LinkedIn url)",
    s.some(
      (o) =>
        o["@type"] === "Person" &&
        o.name === "Suleman Raza" &&
        o.url === "https://www.linkedin.com/in/sulemanraza/",
    ),
  );
  check(
    "about: not affiliated with USPS",
    html.includes("not affiliated with USPS"),
  );
}
{
  const html = await (await get("contact/")).r.text();
  const mailtos = [...html.matchAll(/href="(mailto:[^"]*)"/g)].map((m) => m[1]);
  check(
    "contact: mailto link is exactly hello@areazips.com",
    mailtos.length >= 1 && mailtos.every((m) => m === `mailto:${EMAIL}`),
    mailtos.join(" "),
  );
  check("contact: ContactPage schema", types(html).includes("ContactPage"));
  check("contact: no form", !html.includes("<form"));
  check("contact: mail delivery → USPS", /contact the USPS/.test(html));
}
for (const name of ["privacy", "terms"]) {
  const html = await (await get(`${name}/`)).r.text();
  check(
    `${name}: last updated date`,
    /Last updated: <time dateTime="\d{4}-\d{2}-\d{2}">/i.test(html),
  );
}
{
  const html = await (await get("privacy/")).r.text();
  for (const word of [
    "Cloudflare Web Analytics",
    "Google Analytics 4",
    "Your privacy choices",
    "Cookie settings",
    "OpenFreeMap",
    "local storage",
    "GDPR",
    "CCPA",
    "children under 13",
    "if and when",
  ])
    check(
      `privacy mentions "${word}"`,
      html.toLowerCase().includes(word.toLowerCase()),
    );
}
{
  const html = await (await get("terms/")).r.text();
  for (const word of [
    "credit",
    "scrape",
    "as is",
    "not liable",
    "not affiliated with USPS",
    "OpenFreeMap",
  ])
    check(`terms mention "${word}"`, html.includes(word));
}

// ---------- sitemap.xml, robots.txt, llms.txt, OG images ----------
{
  const res = await get("sitemap.xml");
  const xml = await res.r.text();
  const locs = [...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]);
  check(
    "sitemap: served as XML",
    res.status === 200 && res.type.includes("xml"),
  );
  check("sitemap: 30 launch URLs", locs.length === 30, String(locs.length));
  check(
    "sitemap: absolute URLs with trailing slash",
    locs.every((u) => u.startsWith(`${ORIGIN}/`) && u.endsWith("/")),
  );
  // lastmod per URL: text pages their own date, everything else the data day.
  const lastmod = new Map(
    [...xml.matchAll(/<loc>(.*?)<\/loc>\s*<lastmod>(.*?)<\/lastmod>/g)].map(
      (m) => [m[1].slice(ORIGIN.length), m[2]],
    ),
  );
  const TEXT = [
    "/about/",
    "/contact/",
    "/privacy/",
    "/terms/",
    "/data-sources/",
  ];
  check(
    "sitemap: lastmod = data date (tools, states, cities)",
    [...lastmod].every(
      ([path, day]) => TEXT.includes(path) || day === SOURCES.generated_at,
    ),
  );
  check(
    "sitemap: text pages carry their own valid date",
    TEXT.every((path) => /^\d{4}-\d{2}-\d{2}$/.test(lastmod.get(path) ?? "")),
  );
  const bad = [];
  for (const u of locs) {
    const s = (await get(u.replace(ORIGIN + "/", ""))).status;
    if (s !== 200) bad.push(`${u} ${s}`);
  }
  check("sitemap: every URL answers 200", bad.length === 0, bad.join(", "));
  check("sitemap: no 404 page", !locs.some((u) => u.includes("404")));
}
{
  const res = await get("robots.txt");
  const txt = await res.r.text();
  check(
    "robots: served as text",
    res.status === 200 && res.type.includes("text/plain"),
  );
  const groups = txt.split(/\n\n/).filter((g) => g.includes("User-Agent"));
  check(
    "robots: every group allows / and disallows /data/",
    groups.length >= 2 &&
      groups.every(
        (g) => g.includes("Allow: /\n") && g.includes("Disallow: /data/"),
      ),
  );
  for (const bot of [
    "*",
    "OAI-SearchBot",
    "ChatGPT-User",
    "Claude-SearchBot",
    "Claude-User",
    "PerplexityBot",
    "Googlebot",
    "Bingbot",
  ])
    check(`robots: names ${bot}`, txt.includes(`User-Agent: ${bot}\n`));
  check("robots: sitemap URL", txt.includes(`Sitemap: ${ORIGIN}/sitemap.xml`));
}
{
  const res = await get("llms.txt");
  const txt = await res.r.text();
  check(
    "llms.txt: served as text",
    res.status === 200 && res.type.includes("text/plain"),
  );
  check("llms.txt: starts with the site name", txt.startsWith("# AreaZips\n"));
  check("llms.txt: data sources link", txt.includes(`${ORIGIN}/data-sources/`));
  check(
    "llms.txt: one-line answers for 5 states + 15 cities",
    (txt.match(/ has [\d,]+ ZIP codes \(/g) ?? []).length === 20,
  );
  check(
    "llms.txt: ZIP count from the data",
    txt.includes("40,977 US ZIP codes"),
  );
}
for (const [page, img] of [
  ["", "og-image.png"],
  ["zip-code-map/", "og/zip-code-map.png"],
  ["zip-codes/tx/", "og/tx.png"],
  ["zip-codes/tx/houston/", "og/tx-houston.png"],
]) {
  const html = await (await get(page)).r.text();
  check(
    `/${page}: og:image ${img}`,
    html.includes(`property="og:image" content="${ORIGIN}/${img}"`),
  );
  const res = await get(img);
  const buf = Buffer.from(await res.r.arrayBuffer());
  check(
    `${img}: PNG 1200×630`,
    res.status === 200 &&
      res.type === "image/png" &&
      buf.readUInt32BE(16) === 1200 &&
      buf.readUInt32BE(20) === 630,
  );
}

// ---------- 404 ----------
{
  const res = await get("no-such-page/");
  const html = await res.r.text();
  check("404: status 404", res.status === 404);
  check("404: noindex", /<meta name="robots" content="noindex/.test(html));
  check(
    "404: exactly one robots meta (noindex, follow)",
    (html.match(/<meta name="robots"/g) ?? []).length === 1 &&
      html.includes('<meta name="robots" content="noindex, follow"/>'),
  );
  check("404: one h1", (html.match(/<h1[\s>]/g) ?? []).length === 1);
  // A real state with a city of another state, and unknown state / city
  // slugs: no page is built for them, so the 404 page answers.
  for (const path of [
    "zip-codes/ny/houston/",
    "zip-codes/tx/nowhere/",
    "zip-codes/zz/",
    // Next.js writes these as pages; fix-404-pages.mjs removes them.
    "404/",
    "_not-found/",
  ]) {
    const r = await get(path);
    const body = await r.r.text();
    check(
      `404: /${path} shows the 404 page`,
      r.status === 404 && body.includes("Page not found"),
      String(r.status),
    );
  }
  const links = new Set(
    internalLinks(html.split("<main")[1].split("</main>")[0]),
  );
  const want = [
    "/",
    "/zip-code-map/",
    "/zip-code-distance/",
    "/county-by-zip-code/",
    "/zip-codes/",
    "/zip-codes/tx/",
  ];
  check(
    "404: links to the 4 tools, the hub and the states",
    want.every((h) => links.has(h)),
    [...links].join(" "),
  );
  const { ctx, p } = await open();
  await p.goto(BASE + "no-such-page/");
  await p.fill("#hub-q", "77002");
  await p.click('button[aria-label="Find on the map"]');
  await p.waitForURL(/zip-code-map\/#zip=77002/);
  check("404: search opens the ZIP code map at the ZIP", true);
  await ctx.close();
}

// ---------- In the browser: layout, copy button, console ----------
for (const colorScheme of ["light", "dark"])
  for (const width of [360, 1440]) {
    const { ctx, p } = await open({
      viewport: { width, height: 900 },
      colorScheme,
    });
    for (const name of [...TEXT_PAGES, "no-such-page"]) {
      await p.goto(`${BASE}${name}/`);
      // The 404 page's own document answers 404 (expected): drop that one message.
      if (name === "no-such-page")
        p.errors = p.errors.filter((e) => !/status of 404/.test(e));
      const scroll = await p.evaluate(
        () => document.documentElement.scrollWidth,
      );
      check(
        `${name} ${colorScheme} ${width}px: no sideways scroll`,
        scroll <= width,
        String(scroll),
      );
      if (colorScheme === "light")
        await p.screenshot({
          path: `text-${name}-${width}.png`,
          fullPage: true,
        });
    }
    check(
      `no console errors (${colorScheme} ${width}px)`,
      p.errors.length === 0,
      p.errors.join(" | "),
    );
    await ctx.close();
  }
{
  const { ctx, p } = await open();
  await p.goto(BASE + "data-sources/");
  await p.click(".copy-line button");
  await p.waitForSelector(".toast.show");
  const clip = await p.evaluate(() => navigator.clipboard.readText());
  check(
    "data sources: Copy puts the credit line on the clipboard",
    clip ===
      "Map by AreaZips (areazips.com). Data: GeoNames (CC BY 4.0), US Census Bureau, HUD.",
    clip,
  );
  await p.evaluate(
    () => (document.documentElement.style.scrollBehavior = "auto"),
  );
  await p.click('.toc a[href="#rules"]');
  await p.waitForTimeout(300);
  const top = await p.evaluate(
    () => document.getElementById("rules").getBoundingClientRect().top,
  );
  check(
    "data sources: in-page link lands below the header",
    top >= 0 && top < 200,
    String(top),
  );
  check(
    "no console errors (copy)",
    p.errors.length === 0,
    p.errors.join(" | "),
  );
  await ctx.close();
}

await browser.close();
process.exit(failCount() ? 1 : 0);
