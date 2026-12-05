import { describe, expect, it } from "vitest";
import {
  boundsOverlap,
  circleBounds,
  distanceMiles,
  fromMiles,
  pointInPolygon,
  pointSegmentDistance,
  toMiles,
} from "@/lib/search/geo";

describe("distanceMiles", () => {
  it("is 0 for the same point", () => {
    expect(
      distanceMiles({ lat: 29.76, lng: -95.37 }, { lat: 29.76, lng: -95.37 }),
    ).toBe(0);
  });
  it("Houston → Dallas is about 225 miles straight-line", () => {
    const d = distanceMiles(
      { lat: 29.7604, lng: -95.3698 },
      { lat: 32.7767, lng: -96.797 },
    );
    expect(d).toBeGreaterThan(220);
    expect(d).toBeLessThan(230);
  });
  it("1 degree of latitude is about 69 miles", () => {
    expect(
      distanceMiles({ lat: 40, lng: -100 }, { lat: 41, lng: -100 }),
    ).toBeCloseTo(69.1, 0);
  });
});

describe("units", () => {
  it("converts km and miles both ways", () => {
    expect(toMiles(1.609344, "km")).toBeCloseTo(1);
    expect(fromMiles(10, "km")).toBeCloseTo(16.09344);
    expect(toMiles(5, "mi")).toBe(5);
  });
});

describe("flat geometry", () => {
  const square = [
    [
      [0, 0],
      [10, 0],
      [10, 10],
      [0, 10],
      [0, 0],
    ],
  ] as [number, number][][];
  const withHole = [
    square[0],
    [
      [4, 4],
      [6, 4],
      [6, 6],
      [4, 6],
      [4, 4],
    ],
  ] as [number, number][][];
  it("point in polygon, holes excluded", () => {
    expect(pointInPolygon([5, 5], square)).toBe(true);
    expect(pointInPolygon([11, 5], square)).toBe(false);
    expect(pointInPolygon([5, 5], withHole)).toBe(false);
    expect(pointInPolygon([2, 2], withHole)).toBe(true);
  });
  it("point to segment distance", () => {
    expect(pointSegmentDistance([0, 5], [-1, 0], [1, 0])).toBe(5);
    expect(pointSegmentDistance([3, 4], [0, 0], [0, 0])).toBe(5);
    expect(pointSegmentDistance([5, 0], [0, 0], [2, 0])).toBe(3);
  });
});

describe("bounds", () => {
  it("circle box overlaps a state box nearby, not one far away", () => {
    const box = circleBounds({ lat: 29.76, lng: -95.37 }, 10);
    expect(boundsOverlap(box, [-106.6, 25.8, -93.5, 36.5])).toBe(true);
    expect(boundsOverlap(box, [-124, 32, -114, 42])).toBe(false);
  });
});
