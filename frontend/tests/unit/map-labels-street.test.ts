/** ZIP label collisions (Part B fix 1) and street map GeoJSON. */
import { describe, expect, it } from "vitest";
import {
  LABEL_BOX_PX,
  pickLabels,
  ringLabelObstacles,
  type LabelCandidate,
} from "@/lib/map/map-labels";
import type { ZipHit, ZipRecord } from "@/lib/search/inclusion";
import { circleRing, streetMapData } from "@/lib/map/street-map-data";
import { radiusScene } from "@/lib/map/radius-scene";
import { distanceMiles } from "@/lib/search/geo";

const label = (
  zip: string,
  x: number,
  y: number,
  land: number,
  miles = 1,
): LabelCandidate => ({
  zip,
  x,
  y,
  landSqMi: land,
  miles,
});

describe("pickLabels", () => {
  // Three labels 10 px apart (dense downtown) and one far away.
  const items = [
    label("77002", 0, 0, 1.9, 0),
    label("77010", 10, 0, 0.2, 0.5),
    label("77003", 0, 10, 2.8, 1),
    label("77098", 500, 500, 2.0, 4),
  ];
  it("hides colliding labels, the bigger ZIP wins", () => {
    const kept = pickLabels(items, 1).map((l) => l.zip);
    expect(kept).toContain("77003");
    expect(kept).toContain("77098");
    expect(kept).not.toContain("77010");
    expect(kept).not.toContain("77002");
  });
  it("closer ZIP wins when the size is the same", () => {
    const kept = pickLabels(
      [label("a", 0, 0, 1, 3), label("b", 5, 0, 1, 1)],
      1,
    );
    expect(kept.map((l) => l.zip)).toEqual(["b"]);
  });
  it("shows all labels again when zoomed in", () => {
    // scale = map units per pixel; 0.1 means 10x zoomed in.
    expect(pickLabels(items, 0.1)).toHaveLength(4);
  });
  it("never keeps two overlapping boxes", () => {
    const grid = Array.from({ length: 400 }, (_, i) =>
      label(String(i), (i % 20) * 13, Math.floor(i / 20) * 7, i % 7),
    );
    const kept = pickLabels(grid, 1);
    for (const a of kept) {
      for (const b of kept) {
        if (a === b) continue;
        const apart =
          Math.abs(a.x - b.x) >= LABEL_BOX_PX.width ||
          Math.abs(a.y - b.y) >= LABEL_BOX_PX.height;
        expect(apart).toBe(true);
      }
    }
    expect(kept.length).toBeGreaterThan(10);
  });
});

const rec = (zip: string, type: "area" | "po"): ZipRecord => ({
  zip,
  type,
  state: "TX",
  city: "Houston",
  countyFips: "48201",
  county: "Harris County",
  lat: 29.75,
  lng: -95.36,
  landSqMi: 1,
  pop: 1,
});
const hit = (
  zip: string,
  type: "area" | "po",
  ringIndex = 0,
  centerIndex = 0,
): ZipHit => ({
  zip: rec(zip, type),
  miles: 1,
  ringIndex,
  centerIndex,
});

describe("ring labels block ZIP labels", () => {
  // Center at (0, 0), ring radius 100 map units, 1 unit per pixel: "10 mi" sits around y = -110.
  const blocked = ringLabelObstacles([[0, 0]], [{ r: 100, label: "10 mi" }], 1);
  it("hides a ZIP label under the ring label, keeps one beside it", () => {
    const kept = pickLabels(
      [label("02148", 0, -108, 5), label("02149", 80, -108, 1)],
      1,
      blocked,
    ).map((l) => l.zip);
    expect(kept).toEqual(["02149"]);
  });
  it("the box covers the ring label text", () => {
    const [o] = blocked;
    expect(o.y).toBeLessThan(-104);
    expect(o.y).toBeGreaterThan(-116);
    expect(o.width).toBeGreaterThan(5 * 12 * 0.6);
  });
  it("zoomed in, the box shrinks and the label comes back", () => {
    const small = ringLabelObstacles(
      [[0, 0]],
      [{ r: 100, label: "10 mi" }],
      0.1,
    );
    expect(pickLabels([label("02148", 0, -95, 5)], 0.1, small)).toHaveLength(1);
  });
});

describe("street map data", () => {
  it("circleRing is closed and has the right radius", () => {
    const c = { lat: 29.75, lng: -95.36 };
    const ring = circleRing(c, 10, 32);
    expect(ring[0]).toEqual(ring[ring.length - 1]);
    for (const [lng, lat] of ring) {
      expect(distanceMiles(c, { lat, lng })).toBeCloseTo(10, 0);
    }
  });
  const sceneOf = (
    area: ZipHit[],
    colors: number[] | null,
    points = [{ lat: 29.75, lng: -95.36 }],
  ) =>
    radiusScene({
      points,
      colors,
      rings: [{ miles: 5, label: "5 mi" }],
      area,
      po: [],
      nearby: [],
      shapes: null,
    });
  it("paint: ring color with one center, center color with several", () => {
    expect(sceneOf([hit("1", "area", 2)], null).area[0].paint).toBe("r2");
    const two = [
      { lat: 29.75, lng: -95.36 },
      { lat: 30.27, lng: -97.74 },
    ];
    expect(sceneOf([hit("1", "area", 0, 1)], [0, 4], two).area[0].paint).toBe(
      "k4",
    );
  });
  it("shapes for area ZIPs with a shape, points for PO Box and the rest", () => {
    const shape = [
      [
        [
          [-95.4, 29.7],
          [-95.3, 29.7],
          [-95.3, 29.8],
          [-95.4, 29.7],
        ],
      ],
    ] as never;
    const scene = radiusScene({
      area: [hit("77002", "area"), hit("77010", "area")],
      po: [hit("77001", "po")],
      shapes: new Map([["77002", shape]]),
      nearby: [],
      colors: null,
      points: [{ lat: 29.75, lng: -95.36 }],
      rings: [
        { miles: 5, label: "5 mi" },
        { miles: 10, label: "10 mi" },
      ],
    });
    const d = streetMapData(scene, scene.shapes, new Set(["77010"]));
    expect(d.shapes.features.map((f) => f.properties.zip)).toEqual(["77002"]);
    expect(
      d.points.features.map((f) => [
        f.properties.zip,
        f.properties.off,
        f.properties.po,
      ]),
    ).toEqual([
      ["77010", true, false],
      ["77001", false, true],
    ]);
    expect(d.rings.features).toHaveLength(2);
    expect(d.centers.features).toHaveLength(1);
  });
});
