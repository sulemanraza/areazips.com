// Dev mode: every page loads with no Next.js dev issue (overlay badge), no console
// error / warning and no unhandled promise rejection. On every tool page the
// street map is turned on and used (ZIP map: searches in two states, distance
// and county: the #bulk tab), and the SVG map under it must not be painted. Uses a running `next dev`
// on DEV_URL (default http://localhost:3000) – Next allows one per folder – or
// starts one on port 3123 and stops it afterwards.
import { chromium } from "playwright-core";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const FRONTEND = fileURLToPath(new URL("../../", import.meta.url));
let base = process.env.DEV_URL ?? "http://localhost:3000";
let fails = 0;
const check = (name, ok, info = "") => {
  if (!ok) fails++;
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${info ? " – " + info : ""}`);
};

const up = (url) =>
  fetch(url).then(
    (r) => r.ok,
    () => false,
  );
let server = null;
if (!(await up(base))) {
  base = "http://localhost:3123";
  server = spawn(
    process.platform === "win32" ? "npx.cmd" : "npx",
    ["next", "dev", "-p", "3123"],
    {
      cwd: FRONTEND,
      shell: process.platform === "win32",
    },
  );
  for (let i = 0; i < 120 && !(await up(base)); i++)
    await new Promise((r) => setTimeout(r, 1000));
}

// Messages that are not about the site: browser extensions, React's dev hint,
// and the GPU note of headless Chrome's software WebGL (real browsers use the GPU).
const IGNORE = [
  /chrome-extension:\/\//,
  /Download the React DevTools/,
  /GL Driver Message .*GPU stall due to ReadPixels/,
];
const PAGES = [
  "/",
  "/zip-code-map/",
  "/zip-code-map/#zip=71612",
  "/zip-code-distance/",
  "/zip-code-distance/#bulk",
  "/county-by-zip-code/",
  "/county-by-zip-code/#bulk",
  "/zip-codes/",
  "/zip-codes/tx/",
  "/zip-codes/tx/houston/",
  "/data-sources/",
  "/about/",
  "/contact/",
  "/privacy/",
  "/terms/",
];

// Used with the street map on: ZIP searches that load another state (Maryland's
// shapes once made Chrome drop the street map's WebGL context).
const STREET_SEARCHES = { "/zip-code-map/": ["21111", "68864"] };

/** Street map on, searches, checks, off again. */
async function tryStreetMap(p, path) {
  await p.click("button[data-street]");
  const ready = await p
    .waitForSelector('.street-map[data-status="ready"]', { timeout: 60000 })
    .then(
      () => true,
      () => false,
    );
  check(`dev ${path}: street map ready`, ready);
  for (const zip of STREET_SEARCHES[path] ?? []) {
    await p.fill("#map-search", zip);
    await p.press("#map-search", "Enter");
    await p.waitForFunction((z) => location.hash === `#zip=${z}`, zip, {
      timeout: 60000,
    });
    await p.waitForTimeout(2000);
    const box = await p.locator(".mapbox").boundingBox();
    await p.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await p.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    await p.waitForTimeout(1000);
  }
  check(
    `dev ${path}: SVG map not painted under the street map`,
    (await p.evaluate(
      () => getComputedStyle(document.querySelector(".zmap")).visibility,
    )) === "hidden" &&
      (await p.getAttribute(".street-map", "data-status")) === "ready",
  );
  await p.click("button[data-street]");
}

const b = await chromium.launch();
try {
  for (const path of PAGES) {
    const p = await b.newPage({ viewport: { width: 1440, height: 1000 } });
    const msgs = [];
    await p.addInitScript(() =>
      window.addEventListener("unhandledrejection", (e) =>
        console.error(
          `unhandledrejection: ${e.reason?.name ?? ""} ${e.reason?.message ?? e.reason}`,
        ),
      ),
    );
    p.on("console", (m) => {
      if (m.type() !== "error" && m.type() !== "warning") return;
      if (!IGNORE.some((re) => re.test(m.text())))
        msgs.push(m.text().slice(0, 300));
    });
    p.on("pageerror", (e) => msgs.push(String(e).slice(0, 300)));
    await p.goto(base + path, { waitUntil: "networkidle", timeout: 180000 });
    if (path.endsWith("#bulk"))
      await p.waitForSelector('.bulk-out[data-status="ready"]', {
        timeout: 60000,
      });
    // Every tool page: use the street map.
    if (await p.$("button[data-street]")) await tryStreetMap(p, path);
    await p.waitForTimeout(2500);
    const issues = await p.evaluate(() => {
      const t =
        document.querySelector("nextjs-portal")?.shadowRoot?.textContent ?? "";
      const m = t.replace(/\s+/g, " ").match(/(\d+)\s+Issues?/);
      return m ? Number(m[1]) : 0;
    });
    check(
      `dev ${path}: no Next.js issues, no console errors`,
      issues === 0 && !msgs.length,
      `${issues} issue(s) ${msgs.join(" | ")}`,
    );
    await p.close();
  }
} finally {
  await b.close();
  server?.kill();
}
process.exit(fails ? 1 : 0);
