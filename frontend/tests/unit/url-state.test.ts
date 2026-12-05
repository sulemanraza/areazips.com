import { describe, expect, it } from "vitest";
import {
  cleanRings,
  decodeShareState,
  encodeShareState,
  type ShareState,
} from "@/lib/search/url-state";

const full: ShareState = {
  centers: ["77002", "Austin, TX", "29.75,-95.36"],
  rings: [5, 10],
  unit: "km",
  mode: "any",
  state: "tx",
  excluded: ["77003", "02134"],
  tab: "po",
};

describe("share link", () => {
  it("round-trips the full state", () => {
    expect(decodeShareState(encodeShareState(full))).toEqual(full);
  });
  it("ignores hashes that are not share links", () => {
    expect(decodeShareState("#tool")).toBeNull();
    expect(decodeShareState("")).toBeNull();
  });
  it("drops bad values", () => {
    const s = decodeShareState(
      "#c=77002|%E0%A4%A&r=0,5,900,abc&u=ft&m=evil&s=texas&x=1,77003,<b>&t=x",
    );
    expect(s).toEqual({ centers: ["77002"], rings: [5], excluded: ["77003"] });
  });
  it("keeps at most 10 centers", () => {
    const c = Array.from({ length: 14 }, (_, i) => String(77000 + i)).join("|");
    expect(decodeShareState(`#c=${c}`)?.centers?.length).toBe(10);
  });
});

describe("cleanRings", () => {
  it("in range, half steps, sorted, unique, max 3", () => {
    expect(cleanRings([20, 5, 5, 10.3, 0.2, 501, 30])).toEqual([5, 10.5, 20]);
  });
});
