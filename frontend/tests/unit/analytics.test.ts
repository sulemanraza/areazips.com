import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { GA_ENABLED } from "@/lib/analytics/config";
import {
  CONSENT_COUNTRIES,
  CONSENT_STORAGE_KEY,
  cleanUrl,
  consentUpdate,
  countryFromTrace,
  needsConsent,
  parseChoice,
} from "@/lib/analytics/consent";
import {
  countLines,
  linesBucket,
  safeParams,
  track,
} from "@/lib/analytics/track";
import { gaMayLoad } from "@/lib/analytics/consent-state";

const initJs = readFileSync(
  join(process.cwd(), "public", "js", "consent-init.js"),
  "utf8",
);

describe("consent rules", () => {
  it("covers the EU 27 + IS, NO, LI, UK and CH", () => {
    expect(CONSENT_COUNTRIES).toHaveLength(32);
    for (const c of ["DE", "FR", "ES", "IS", "NO", "LI", "GB", "CH"])
      expect(needsConsent(c, "America/Chicago")).toBe(true);
    for (const c of ["US", "CA", "PK", "TR"])
      expect(needsConsent(c, "Europe/Berlin")).toBe(false);
  });
  it("falls back to the time zone when the country is unknown", () => {
    expect(needsConsent(null, "Europe/Madrid")).toBe(true);
    expect(needsConsent(null, "America/New_York")).toBe(false);
    expect(needsConsent(null, "")).toBe(false);
  });
  it("reads the country from a Cloudflare trace", () => {
    expect(countryFromTrace("fl=1\nip=1.2.3.4\nloc=DE\ntls=TLSv1.3\n")).toBe(
      "DE",
    );
    expect(countryFromTrace("<html>404</html>")).toBeNull();
  });
  it("accepts only known choices", () => {
    expect(parseChoice("granted")).toBe("granted");
    expect(parseChoice("yes")).toBeNull();
    expect(parseChoice(null)).toBeNull();
  });
  it("accept grants analytics only; reject denies all four", () => {
    expect(consentUpdate("granted")).toEqual({ analytics_storage: "granted" });
    expect(Object.values(consentUpdate("denied"))).toEqual([
      "denied",
      "denied",
      "denied",
      "denied",
    ]);
  });
  it("public/js/consent-init.js uses the same countries and storage key", () => {
    const list = /REGIONS = \[([^\]]*)\]/.exec(initJs)?.[1] ?? "";
    expect(list.match(/[A-Z]{2}/g)).toEqual([...CONSENT_COUNTRIES]);
    expect(initJs).toContain(`"${CONSENT_STORAGE_KEY}"`);
  });
});

describe("track helper", () => {
  it("is off outside production builds", () => {
    expect(GA_ENABLED).toBe(false);
    expect(() => track("share_link", { tool: "radius" })).not.toThrow();
  });
  it("buckets bulk lists", () => {
    expect(linesBucket(1)).toBe("1-10");
    expect(linesBucket(10)).toBe("1-10");
    expect(linesBucket(11)).toBe("11-100");
    expect(linesBucket(1000)).toBe("101-1000");
    expect(countLines("77002\n\n 77005 \n")).toBe(2);
  });
  it("drops values that look like a ZIP or a coordinate", () => {
    expect(safeParams({ tool: "radius", rings: 3, on: true })).toBe(true);
    expect(safeParams({ tool: "77002" })).toBe(false);
    expect(safeParams({ q: "29.760" })).toBe(false);
    expect(safeParams({ n: 29.76 })).toBe(false);
  });
  it("cleans URLs: no query string, no hash", () => {
    expect(
      cleanUrl("https://areazips.com/zip-code-distance/?from=77002#bulk"),
    ).toBe("https://areazips.com/zip-code-distance/");
    expect(cleanUrl("")).toBe("");
  });
});

describe("gaMayLoad (Consent Mode basic mode)", () => {
  const base = { active: true, checked: true, needs: false, choice: null };
  it("loads outside the consent countries once the country is known", () => {
    expect(gaMayLoad(base)).toBe(true);
    expect(gaMayLoad({ ...base, checked: false })).toBe(false);
  });
  it("never loads in the EEA/UK/CH before Accept", () => {
    expect(gaMayLoad({ ...base, needs: true })).toBe(false);
    expect(gaMayLoad({ ...base, needs: true, choice: "granted" })).toBe(true);
  });
  it("never loads after Reject, anywhere", () => {
    expect(gaMayLoad({ ...base, choice: "denied" })).toBe(false);
    expect(gaMayLoad({ ...base, needs: true, choice: "denied" })).toBe(false);
  });
});
