import { describe, expect, it } from "vitest";
import { boldParts, stripBold } from "@/lib/ui/bold-marks";

describe("bold marks", () => {
  it("splits and strips **bold** marks", () => {
    expect(boldParts("Color by **population** or county")).toEqual([
      { text: "Color by ", bold: false },
      { text: "population", bold: true },
      { text: " or county", bold: false },
    ]);
    expect(stripBold("**Bulk**: up to 1,000")).toBe("Bulk: up to 1,000");
  });
});
