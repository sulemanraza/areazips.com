// Dev mode: every page loads with no Next.js dev issue (overlay badge), no console
// error / warning and no unhandled promise rejection. Uses a running `next dev`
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
  "/county-by-zip-code/",
  "/zip-codes/",
  "/zip-codes/tx/",
  "/zip-codes/tx/houston/",
  "/data-sources/",
  "/about/",
  "/contact/",
  "/privacy/",
  "/terms/",
];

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
    // Use the map a little where there is one (street map on and off).
    if (await p.$("button[data-street]")) {
      await p.click("button[data-street]");
      await p
        .waitForSelector('.street-map[data-status="ready"]', { timeout: 60000 })
        .catch(() => {});
      await p.click("button[data-street]");
    }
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
