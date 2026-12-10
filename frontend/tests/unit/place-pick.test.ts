import { describe, expect, it } from "vitest";
import { ambiguousPick, type Place } from "@/lib/search/place";

const city = (label: string, others: string[]): Place => ({
  label,
  point: { lat: 37.2, lng: -93.3 },
  record: null,
  group: { kind: "city", name: label, state: "mo", zips: [], others },
});

describe("ambiguousPick (GUI audit #14)", () => {
  it("names the picked state and the others for a bare name", () => {
    const r = ambiguousPick(
      "Springfield",
      city("Springfield, MO", ["il", "ma"]),
    );
    expect(r).toEqual({
      label: "Springfield, MO",
      note: "Also in IL, MA – add the state to pick another.",
    });
  });
  it("shows at most 5 other states, then …", () => {
    const r = ambiguousPick(
      "portland",
      city("Portland, OR", ["me", "tx", "ct", "in", "mi", "nd"]),
    );
    expect(r?.note).toBe(
      "Also in ME, TX, CT, IN, MI … – add the state to pick another.",
    );
  });
  it("is null when the field already names the place", () => {
    expect(
      ambiguousPick(" springfield, mo ", city("Springfield, MO", ["il"])),
    ).toBeNull();
  });
  it("is null for a name in one state only or a ZIP", () => {
    expect(ambiguousPick("Pasadena", city("Pasadena, TX", []))).toBeNull();
    expect(
      ambiguousPick("77002", {
        label: "77002",
        point: { lat: 29.75, lng: -95.36 },
        record: null,
        group: null,
      }),
    ).toBeNull();
  });
});
