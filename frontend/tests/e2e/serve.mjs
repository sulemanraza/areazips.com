// Tiny static server for frontend/out, close to Cloudflare static assets: trailing
// slashes, 404.html with status 404, the exact-path redirects of out/_redirects
// and the response headers of out/_headers (scripts/assets-headers.mjs,
// Cloudflare's own defaults included).
// Usage: node serve.mjs <outDir> <port>
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { extname, join, resolve, sep } from "node:path";
import { headersFor, parseHeaders } from "../../scripts/assets-headers.mjs";

const [, , outDir, port = "4173"] = process.argv;
const root = resolve(outDir);
const rules = parseHeaders(
  await readFile(join(root, "_headers"), "utf8").catch(() => ""),
);
/** out/_redirects: exact path → [target, status] (we use no splats there). */
const redirects = new Map(
  (await readFile(join(root, "_redirects"), "utf8").catch(() => ""))
    .split(/\r?\n/)
    .filter((l) => l.trim() && !l.startsWith("#"))
    .map((l) => l.trim().split(/\s+/))
    .map(([from, to, status = "302"]) => [from, [to, Number(status)]]),
);
const HIDDEN = new Set(["/_headers", "/_redirects"]);
const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".mjs": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".xml": "application/xml",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".txt": "text/plain",
  ".webmanifest": "application/manifest+json",
};
createServer(async (req, res) => {
  let path;
  try {
    path = decodeURIComponent(new URL(req.url, "http://x").pathname);
  } catch {
    path = "";
  }
  // Like Cloudflare: the visitor's country for the consent check
  // (TRACE_LOC=DE to test a European visitor; default US).
  if (path === "/cdn-cgi/trace") {
    res.setHeader("Content-Type", "text/plain");
    res.end(`fl=0\nh=localhost\nloc=${process.env.TRACE_LOC ?? "US"}\n`);
    return;
  }
  const redirect = redirects.get(path);
  if (redirect) {
    // Like Cloudflare: the query string goes along.
    const query = new URL(req.url, "http://x").search;
    res.writeHead(redirect[1], { Location: redirect[0] + query });
    res.end();
    return;
  }
  // Serve only files inside out/ (no "..", no NUL byte); Cloudflare never serves _headers / _redirects.
  let file = resolve(root, "." + path);
  if (
    !path ||
    path.includes("\0") ||
    (file !== root && !file.startsWith(root + sep))
  ) {
    res.statusCode = 403;
    res.end("forbidden");
    return;
  }
  const found = !HIDDEN.has(path) && (await stat(file).catch(() => null));
  if (!found) {
    file = join(root, "404.html");
    res.statusCode = 404;
  } else if (found.isDirectory()) file = join(file, "index.html");
  try {
    const body = await readFile(file);
    for (const [name, value] of Object.entries(
      headersFor(rules, req.headers.host ?? "localhost", path),
    ))
      res.setHeader(name, value);
    res.setHeader(
      "Content-Type",
      TYPES[extname(file)] ?? "application/octet-stream",
    );
    res.end(body);
  } catch {
    res.statusCode = 404;
    res.end("not found");
  }
  // Loopback only: this test server is never reachable from the network.
}).listen(Number(port), "127.0.0.1", () =>
  console.log(`serving ${root} on ${port}`),
);
