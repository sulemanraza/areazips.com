// Cloudflare static assets `_headers` rules (Workers static assets; same
// format as Pages), read the way Cloudflare reads them.
//
// Used by the local test server (tests/e2e/serve.mjs), the unit test
// (tests/unit/headers.test.ts), the smoke test (scripts/smoke.mjs) and
// nothing at build time. Rules:
// - a rule = URL pattern line, then indented "Name: value" lines or "! Name"
//   (removes a header an earlier rule or Cloudflare itself set);
// - a pattern is a path ("/data/*") or an absolute URL with a host
//   ("https://:worker.:account.workers.dev/*"); "*" = anything, ":name" = one segment;
// - every matching rule applies; the same header from 2 rules is joined ", ";
// - Cloudflare's own default headers come first and are replaced by ours.
// Docs: https://developers.cloudflare.com/workers/static-assets/headers/

/** Headers Cloudflare adds to every static asset by itself (seen with wrangler dev, besides ETag). */
export const ASSET_DEFAULT_HEADERS = {
  "Cache-Control": "public, max-age=0, must-revalidate",
};

/** Cloudflare limits for `_headers`. */
export const HEADER_LIMITS = { rules: 100, lineLength: 2000 };

/**
 * One rule: its URL pattern (compiled once), headers to set, headers to remove.
 * @typedef {{
 *   pattern: string,
 *   hostRe: RegExp | null,
 *   pathRe: RegExp,
 *   set: [string, string][],
 *   detach: string[],
 * }} HeaderRule
 */

/** Regex for one pattern part: "*" = anything, ":name" = `oneSegment` (a host label or path segment). */
function partRegex(part, oneSegment) {
  const escaped = part.replace(/[.+?^${}()|[\]\\]/g, "\\$&");
  const body = escaped
    .replace(/\*/g, ".*")
    .replace(/:[A-Za-z]\w*/g, oneSegment);
  return new RegExp(`^${body}$`);
}

/** New rule for a pattern line: a path, or an absolute URL with a host. */
function newRule(pattern) {
  const abs = pattern.match(/^https?:\/\/([^/]+)(\/.*)?$/);
  return {
    pattern,
    hostRe: abs ? partRegex(abs[1], "[^.]+") : null,
    pathRe: partRegex(abs ? (abs[2] ?? "/") : pattern, "[^/]+"),
    set: [],
    detach: [],
  };
}

/**
 * Parse `_headers` text into rules.
 * @param {string} text
 * @returns {HeaderRule[]}
 */
export function parseHeaders(text) {
  /** @type {HeaderRule[]} */
  const rules = [];
  for (const line of text.split(/\r?\n/)) {
    const t = line.trim();
    if (!t || t.startsWith("#")) continue;
    if (!/^\s/.test(line)) {
      rules.push(newRule(t));
      continue;
    }
    const rule = rules.at(-1);
    if (!rule) continue;
    if (t.startsWith("!")) rule.detach.push(t.slice(1).trim());
    else {
      const at = t.indexOf(":");
      rule.set.push([t.slice(0, at).trim(), t.slice(at + 1).trim()]);
    }
  }
  return rules;
}

/**
 * Response headers for a URL: Cloudflare defaults (unless `withDefaults` is
 * false), then every matching rule (joined like Cloudflare), minus detached ones.
 * Keys keep the rule's spelling.
 * @param {HeaderRule[]} rules
 * @param {string} host e.g. "areazips-com.example.workers.dev"
 * @param {string} path e.g. "/data/us/states.json"
 * @param {boolean} [withDefaults]
 * @returns {Record<string, string>}
 */
export function headersFor(rules, host, path, withDefaults = true) {
  const ours = new Map();
  const detached = new Set();
  for (const rule of rules) {
    if (rule.hostRe && !rule.hostRe.test(host)) continue;
    if (!rule.pathRe.test(path)) continue;
    for (const [name, value] of rule.set) {
      const key = name.toLowerCase();
      const prev = ours.get(key);
      ours.set(key, [name, prev ? `${prev[1]}, ${value}` : value]);
    }
    for (const name of rule.detach) detached.add(name.toLowerCase());
  }
  const out = {};
  const defaults = withDefaults ? ASSET_DEFAULT_HEADERS : {};
  for (const [name, value] of Object.entries(defaults))
    if (!ours.has(name.toLowerCase()) && !detached.has(name.toLowerCase()))
      out[name] = value;
  for (const [key, [name, value]] of ours)
    if (!detached.has(key)) out[name] = value;
  return out;
}
