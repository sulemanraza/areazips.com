import { describe, expect, it } from "vitest";
import {
  BUILD_DATA_DIR,
  COUNTRY,
  LABELS,
  PUBLIC_DATA_DIR,
} from "@/lib/data/country";
import { DATA_BASE } from "@/lib/data/loaders";
import { exportHeader } from "@/lib/exports/export-rows";
import { cityPath, statePath } from "@/lib/us/locations";
import { initialToolState } from "@/lib/search/tool-state";
import { formatCount } from "@/lib/search/totals";

// The US stays at the site root: these values must not change URLs, data paths or labels.
describe("country config (US at root)", () => {
  it("keeps US URLs and data folder", () => {
    expect(COUNTRY.code).toBe("US");
    expect(statePath("tx")).toBe("/zip-codes/tx/");
    expect(cityPath({ state: "tx", slug: "houston", name: "Houston" })).toBe(
      "/zip-codes/tx/houston/",
    );
    expect(DATA_BASE).toBe("/data/us");
    expect(PUBLIC_DATA_DIR).toBe("public/data/us");
    expect(BUILD_DATA_DIR).toBe("data/us");
  });

  it("keeps US formatting, unit and labels", () => {
    expect(formatCount(40977)).toBe("40,977");
    expect(initialToolState().unit).toBe("mi");
    expect(initialToolState().rings).toEqual([5, 10]);
    expect(exportHeader("mi").slice(0, 6)).toEqual([
      "ZIP code",
      "Type",
      "City",
      "State",
      "County",
      "County FIPS",
    ]);
    expect(LABELS.postalCodeShort).toBe("ZIP");
  });
});
