/**
 * Consent rules (pure, tested). Visitors in the EEA (EU 27 + Iceland, Norway,
 * Liechtenstein), the UK and Switzerland start with every Google storage
 * "denied" and see a banner; everyone else starts "granted" (Consent Mode v2).
 * The same list is in public/js/consent-init.js (unit test keeps them equal).
 */

export const CONSENT_COUNTRIES: readonly string[] = [
  // EU 27
  "AT",
  "BE",
  "BG",
  "HR",
  "CY",
  "CZ",
  "DK",
  "EE",
  "FI",
  "FR",
  "DE",
  "GR",
  "HU",
  "IE",
  "IT",
  "LV",
  "LT",
  "LU",
  "MT",
  "NL",
  "PL",
  "PT",
  "RO",
  "SK",
  "SI",
  "ES",
  "SE",
  // rest of the EEA, UK, Switzerland
  "IS",
  "NO",
  "LI",
  "GB",
  "CH",
];

/** The visitor's choice; null = not chosen yet. */
export type ConsentChoice = "granted" | "denied";

/** localStorage key of the choice (also in public/js/consent-init.js). */
export const CONSENT_STORAGE_KEY = "az-consent";
/** sessionStorage key of the detected country (two letters, or "" if unknown). */
export const COUNTRY_STORAGE_KEY = "az-country";
/** Cloudflare's same-origin trace endpoint ("loc=DE" line). */
export const TRACE_URL = "/cdn-cgi/trace";

/** Country code from a /cdn-cgi/trace body, or null. */
export function countryFromTrace(body: string): string | null {
  const m = /^loc=([A-Z]{2})$/m.exec(body);
  return m ? m[1] : null;
}

/** True when the country needs a consent banner (and "denied" by default). */
export function isConsentCountry(country: string): boolean {
  return CONSENT_COUNTRIES.includes(country.toUpperCase());
}

/**
 * Banner needed? The country decides when known; without it the time zone
 * does (Europe/* → yes: safer to ask than to assume).
 */
export function needsConsent(
  country: string | null,
  timeZone: string,
): boolean {
  if (country) return isConsentCountry(country);
  return timeZone.startsWith("Europe/");
}

/** Read a stored choice; anything else (old or broken values) = not chosen. */
export function parseChoice(value: string | null): ConsentChoice | null {
  return value === "granted" || value === "denied" ? value : null;
}

/**
 * Consent Mode values for a choice. Accept grants analytics only: ad storage
 * stays with the ads consent tool (AdSense CMP) when ads start.
 */
export function consentUpdate(choice: ConsentChoice): Record<string, string> {
  return choice === "granted"
    ? { analytics_storage: "granted" }
    : {
        analytics_storage: "denied",
        ad_storage: "denied",
        ad_user_data: "denied",
        ad_personalization: "denied",
      };
}

/** A URL without query string and hash (they can hold typed ZIPs). */
export function cleanUrl(href: string): string {
  try {
    const u = new URL(href);
    return `${u.origin}${u.pathname}`;
  } catch {
    return "";
  }
}
