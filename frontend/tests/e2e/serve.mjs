// Tiny static server for frontend/out, close to Cloudflare Pages: trailing
// slashes, 404.html with status 404, and the response headers of out/_headers
// (scripts/pages-headers.mjs, Pages' own defaults included).
// Usage: node serve.mjs <outDir> <port>
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { extname, join, resolve, sep } from "node:path";
import { headersFor, parseHeaders } from "../../scripts/pages-headers.mjs";

const [, , outDir, port = "4173"] = process.argv;
const root = resolve(outDir);
const rules = parseHeaders(
  await readFile(join(root, "_headers"), "utf8").catch(() => ""),
);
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
  // Serve only files inside out/ (no "..", no NUL byte); Pages never serves _headers.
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
  const found = path !== "/_headers" && (await stat(file).catch(() => null));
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
