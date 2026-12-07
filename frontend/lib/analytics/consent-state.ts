/**
 * Browser side of consent: the stored choice, the visitor's country (Cloudflare
 * trace, cached per session, time zone as fallback), Consent Mode updates and
 * a tiny store the banner and the footer links read. No React here.
 */

import { GA_ID } from "./config";
import {
  CONSENT_STORAGE_KEY,
  COUNTRY_STORAGE_KEY,
  TRACE_URL,
  cleanUrl,
  consentUpdate,
  countryFromTrace,
  needsConsent,
  parseChoice,
  type ConsentChoice,
} from "./consent";

/** gtag() from gtag.js / public/js/consent-init.js (absent when GA is off). */
type Gtag = (...args: unknown[]) => void;
const gtag = (): Gtag | null =>
  typeof window !== "undefined" &&
  typeof (window as { gtag?: Gtag }).gtag === "function"
    ? (window as unknown as { gtag: Gtag }).gtag
    : null;

/** Trace lookup gives up after this long (then the time zone decides). */
const TRACE_TIMEOUT_MS = 3000;

export type ConsentState = {
  /** GA runs on this page (production build with an ID, not an automated browser). */
  active: boolean;
  /** Country checked: `needs` is final. */
  checked: boolean;
  /** Visitor is in the EEA, UK or Switzerland (banner + "Cookie settings"). */
  needs: boolean;
  choice: ConsentChoice | null;
};

let state: ConsentState = {
  active: false,
  checked: false,
  needs: false,
  choice: null,
};
const listeners = new Set<() => void>();
const SERVER_STATE = state;

function set(next: Partial<ConsentState>) {
  const was = gaMayLoad(state);
  state = { ...state, ...next };
  // gtag.js may load from now on (stored Accept, country check, Accept):
  // its first page view must already carry the clean page. Every path goes
  // through here, so none can send a URL with a query string (typed ZIPs).
  if (!was && gaMayLoad(state)) setCleanPage();
  listeners.forEach((l) => l());
}

/** useSyncExternalStore parts. */
export const consentStore = {
  subscribe(l: () => void) {
    listeners.add(l);
    return () => listeners.delete(l);
  },
  get: () => state,
  getServer: () => SERVER_STATE,
};

type StoreName = "localStorage" | "sessionStorage";

// The store is read inside try: with cookies blocked, even reading
// window.localStorage throws (SecurityError), not only getItem/setItem.
function storageGet(store: StoreName, key: string): string | null {
  try {
    return window[store].getItem(key);
  } catch {
    return null; // storage blocked (private mode, settings)
  }
}
function storageSet(store: StoreName, key: string, value: string) {
  try {
    window[store].setItem(key, value);
  } catch {
    // Storage blocked: the choice lasts for this page only.
  }
}

/** Country from the session cache or Cloudflare's trace; null if unknown. */
async function detectCountry(): Promise<string | null> {
  const cached = storageGet("sessionStorage", COUNTRY_STORAGE_KEY);
  if (cached !== null) return cached || null;
  let country: string | null = null;
  try {
    const res = await fetch(TRACE_URL, {
      cache: "no-store",
      signal: AbortSignal.timeout(TRACE_TIMEOUT_MS),
    });
    if (res.ok) country = countryFromTrace(await res.text());
  } catch {
    // No trace (local server, blocked): the time zone decides below.
  }
  storageSet("sessionStorage", COUNTRY_STORAGE_KEY, country ?? "");
  return country;
}

/**
 * Google's own off switch (window["ga-disable-G-…"]): with it gtag.js sends
 * nothing at all. For Reject after Accept on the same page (gtag.js already
 * loaded); a stored "denied" never loads gtag.js (gaMayLoad).
 */
function setGaDisabled(off: boolean) {
  if (!GA_ID) return;
  const w = window as unknown as Record<string, unknown>;
  if (off) w[`ga-disable-${GA_ID}`] = true;
  else delete w[`ga-disable-${GA_ID}`];
}

/** Start consent on this page: read the choice, then check the country. */
export async function startConsent(): Promise<void> {
  const choice = parseChoice(storageGet("localStorage", CONSENT_STORAGE_KEY));
  set({ active: true, choice });
  const country = await detectCountry();
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone ?? "";
  set({ checked: true, needs: needsConsent(country, tz) });
}

/**
 * Clean page for GA's first page view, set just before gtag.js may load (see
 * set()): the page the visitor is on now, without
 * query string or hash (our URLs can hold typed ZIPs).
 */
function setCleanPage() {
  gtag()?.("set", {
    page_location: cleanUrl(location.href),
    page_referrer: cleanUrl(document.referrer),
  });
}

/** Delete Google Analytics cookies (_ga, _ga_*) after an opt-out. */
function clearGaCookies() {
  const host = location.hostname.replace(/^www\./, "");
  for (const part of document.cookie.split(";")) {
    const name = part.split("=")[0].trim();
    if (!name.startsWith("_ga")) continue;
    for (const domain of ["", `; domain=.${host}`])
      document.cookie = `${name}=; Max-Age=0; path=/${domain}`;
  }
}

/** Save a choice, tell Consent Mode, and (on "denied") remove GA cookies. */
export function saveConsent(choice: ConsentChoice) {
  storageSet("localStorage", CONSENT_STORAGE_KEY, choice);
  gtag()?.("consent", "update", consentUpdate(choice));
  setGaDisabled(choice === "denied");
  if (choice === "denied") clearGaCookies();
  set({ choice });
}

/** May events be sent now? GA on and analytics storage granted. */
export function analyticsAllowed(): boolean {
  return state.active && gtag() !== null && gaMayLoad();
}

/**
 * May gtag.js load? Consent Mode basic mode: after Accept, or without a choice
 * only outside the consent countries (once the country is known). Before a
 * choice in the EEA/UK/CH, and after Reject, it never loads.
 */
export function gaMayLoad(s: ConsentState = state): boolean {
  if (s.choice) return s.choice === "granted";
  return s.checked && !s.needs;
}

/** Event the footer's "Cookie settings" sends to reopen the banner. */
export const CONSENT_OPEN_EVENT = "az:consent-open";
export function openConsent() {
  window.dispatchEvent(new Event(CONSENT_OPEN_EVENT));
}

/** The gtag function, for page views (lib/analytics/track.ts). */
export const gtagFn = gtag;
