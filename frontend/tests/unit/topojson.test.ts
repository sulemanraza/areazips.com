import { describe, expect, it } from "vitest";
import { topologyToShapes, type Topology } from "@/lib/data/topojson";

// Two squares sharing one edge (arc 1), quantized with scale 1 and translate (10, 20).
const topo: Topology = {
  type: "Topology",
  transform: { scale: [1, 1], translate: [10, 20] },
  arcs: [
    [
      [0, 0],
      [1, 0],
    ], // (10,20)→(11,20)
    [
      [1, 0],
      [0, 1],
    ], // shared edge (11,20)→(11,21)
    [
      [1, 1],
      [-1, 0],
      [0, -1],
    ], // (11,21)→(10,21)→(10,20)
    [
      [1, 0],
      [1, 0],
      [0, 1],
      [-1, 0],
    ], // (11,20)→(12,20)→(12,21)→(11,21)
  ],
  objects: {
    t: {
      type: "GeometryCollection",
      geometries: [
        { type: "Polygon", arcs: [[0, 1, 2]], properties: { z: "00001" } },
        { type: "MultiPolygon", arcs: [[[3, ~1]]], properties: { z: "00002" } },
        { type: "Polygon", arcs: [[0]] },
      ],
    },
  },
};

describe("topologyToShapes", () => {
  const shapes = topologyToShapes(topo);
  it("reads ZIP polygons and skips geometries without a ZIP", () => {
    expect([...shapes.keys()]).toEqual(["00001", "00002"]);
  });
  it("decodes delta arcs and joins them into closed rings", () => {
    expect(shapes.get("00001")).toEqual([
      [
        [
          [10, 20],
          [11, 20],
          [11, 21],
          [10, 21],
          [10, 20],
        ],
      ],
    ]);
  });
  it("reverses negative arc indexes", () => {
    expect(shapes.get("00002")).toEqual([
      [
        [
          [11, 20],
          [12, 20],
          [12, 21],
          [11, 21],
          [11, 20],
        ],
      ],
    ]);
  });
});
