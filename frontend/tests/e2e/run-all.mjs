// Run every Playwright suite in tests/e2e/ against the static build in out/.
// Usage (from frontend/): npm run build && npm run test:e2e
// Serves out/ on port 4173 (the suites use http://localhost:4173/), runs the
// suites one after another and fails if any check prints FAIL or a suite crashes.
// Screenshots and downloads go to tests/e2e/output/ (git-ignored).

import { spawn } from "node:child_process";
import { existsSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";

const HERE = fileURLToPath(new URL("./", import.meta.url));
const OUT_DIR = fileURLToPath(new URL("../../out/", import.meta.url));
const OUTPUT = fileURLToPath(new URL("./output/", import.meta.url));
const PORT = "4173";
const SUITES = [
  "chrome",
  "edges",
  "mobile",
  "nearme",
  "panels",
  "panels-fit",
  "map-fill",
  "table",
  "labelsize",
  "svgdetail",
  "maps",
  "camera",
  "partb",
  "routegroup",
  "datareq",
  "zipmap",
  "distance",
  "county",
  "exportbars",
  "uxpass",
  "hub",
  "location",
  "location-fixes",
  "phones",
  "popovers",
  "textpages",
  "footer",
  "consent",
  // Fixes from the live GUI audit (resources/docs/GUI-AUDIT.md).
  "gui-audit",
  // Safari engine (WebKit): tools work without Next.js polyfills.
  "webkit",
  // Dev mode (uses a running `next dev` on :3000 or starts one): no Next.js issues.
  "devcheck",
];

if (!existsSync(OUT_DIR)) {
  console.error("No out/ folder: run `npm run build` first.");
  process.exit(1);
}
mkdirSync(OUTPUT, { recursive: true });

/** Start the static server and wait for its ready line. */
function startServer() {
  const server = spawn(process.execPath, [HERE + "serve.mjs", OUT_DIR, PORT]);
  return new Promise((resolve, reject) => {
    server.stdout.once("data", () => resolve(server));
    server.once("error", reject);
  });
}

/** Run one suite; count its PASS / FAIL lines. */
function runSuite(name) {
  return new Promise((resolve) => {
    const child = spawn(process.execPath, [HERE + `${name}.mjs`], {
      cwd: OUTPUT,
    });
    let text = "";
    child.stdout.on("data", (d) => (text += d));
    child.stderr.on("data", (d) => (text += d));
    child.on("close", (code) => {
      const pass = (text.match(/^PASS/gm) ?? []).length;
      const fail = (text.match(/^FAIL/gm) ?? []).length;
      const ok = code === 0 && fail === 0 && pass > 0;
      if (!ok)
        console.log(
          text
            .split("\n")
            .filter((l) => !l.startsWith("PASS"))
            .slice(0, 40)
            .join("\n"),
        );
      resolve({ name, pass, fail, ok });
    });
  });
}

const server = await startServer();
const results = [];
try {
  for (const name of SUITES) {
    const r = await runSuite(name);
    results.push(r);
    console.log(
      `${r.ok ? "ok  " : "FAIL"} ${name.padEnd(11)} ${r.pass} passed, ${r.fail} failed`,
    );
  }
} finally {
  server.kill();
}
const total = results.reduce((n, r) => n + r.pass, 0);
const bad = results.filter((r) => !r.ok);
console.log(
  `\n${results.length} suites, ${total} checks passed, ${bad.length} suite(s) failed`,
);
process.exit(bad.length ? 1 : 0);
