import type { SceneZip } from "@/lib/map/map-scene";

/** Map tooltip: "77002 · Houston, TX" and the county below. */
export function zipCountyTooltip({ zip: z }: SceneZip) {
  return (
    <>
      <b>{z.zip}</b> · {z.city}, {z.state}
      <br />
      {z.county}
    </>
  );
}
