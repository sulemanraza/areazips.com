// Cloudflare Pages `_headers` rules, read the way Pages reads them.
//
// Used by the local test server (tests/e2e/serve.mjs), the unit test
// (tests/unit/headers.test.ts) and nothing at build time. Pages rules:
// - a rule = URL pattern line, then indented "Name: value" lines or "! Name"
//   (removes a header an earlier rule or Pages itself set);
// - a pattern is a path ("/data/*") or an absolute URL with a host
//   ("https://:project.pages.dev/*"); "*" = anything, ":name" = one segment;
// - every matching rule applies; the same header from 2 rules is joined ", ";
// - Pages' own default headers come first and are replaced by ours.
// Docs: https://developers.cloudflare.com/pages/configuration/headers/

/** Headers Cloudflare Pages adds to every static file by itself. */
export const PAGES_DEFAULT_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Cache-Control": "public, max-age=0, must-revalidate",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "X-Content-Type-Options": "nosniff",
};

/** Pages limits for `_headers`. */
export const PAGES_HEADER_LIMITS = { rules: 100, lineLength: 2000 };

/**
 * @typedef {{ pattern: string, set: [string, string][], detach: string[] }} HeaderRule
 */

/**
 * Parse `_headers` text into rules (pattern, headers to set, headers to remove).
 * @param {string} text
 * @returns {HeaderRule[]}
 */
export function parseHeaders(text) {
  /** @type {HeaderRule[]} */
  const rules = [];
  /** @type {HeaderRule | null} */
  let rule = null;
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trimEnd();
    if (!line.trim() || line.trim().startsWith("#")) continue;
    if (!/^\s/.test(line)) {
      rule = { pattern: line.trim(), set: [], detach: [] };
      rules.push(rule);
    } else if (rule && line.trim().startsWith("!")) {
      rule.detach.push(line.trim().slice(1).trim());
    } else if (rule) {
      const at = line.indexOf(":");
      rule.set.push([line.slice(0, at).trim(), line.slice(at + 1).trim()]);
    }
  }
  return rules;
}

/** Regex for one pattern part: "*" = anything, ":name" = one host label or path segment. */
function partRegex(part, segment) {
  const escaped = part.replace(/[.+?^${}()|[\]\\]/g, "\\$&");
  return escaped
    .replace(/\*/g, ".*")
    .replace(/:[A-Za-z]\w*/g, segment === "host" ? "[^.]+" : "[^/]+");
}

/** Does `pattern` match this host + path? */
function matches(pattern, host, path) {
  const abs = pattern.match(/^https?:\/\/([^/]+)(\/.*)?$/);
  if (!abs) return new RegExp(`^${partRegex(pattern)}$`).test(path);
  return (
    new RegExp(`^${partRegex(abs[1], "host")}$`).test(host) &&
    new RegExp(`^${partRegex(abs[2] ?? "/")}$`).test(path)
  );
}

/**
 * Response headers for a URL: Pages defaults, then every matching rule
 * (joined like Pages), minus detached ones. Keys keep the rule's spelling.
 * @param {HeaderRule[]} rules
 * @param {string} host e.g. "areazips.pages.dev"
 * @param {string} path e.g. "/data/us/states.json"
 * @returns {Record<string, string>}
 */
export function headersFor(rules, host, path) {
  const ours = new Map();
  const detached = new Set();
  for (const rule of rules) {
    if (!matches(rule.pattern, host, path)) continue;
    for (const [name, value] of rule.set) {
      const key = name.toLowerCase();
      const prev = ours.get(key);
      ours.set(key, [name, prev ? `${prev[1]}, ${value}` : value]);
    }
    for (const name of rule.detach) detached.add(name.toLowerCase());
  }
  const out = {};
  for (const [name, value] of Object.entries(PAGES_DEFAULT_HEADERS))
    if (!ours.has(name.toLowerCase()) && !detached.has(name.toLowerCase()))
      out[name] = value;
  for (const [key, [name, value]] of ours)
    if (!detached.has(key)) out[name] = value;
  return out;
}
