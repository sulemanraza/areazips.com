import type { SceneZip } from "@/lib/map/map-scene";
import { formatCount } from "@/lib/search/totals";

/** Hover card of a ZIP (ZIP code map, state / city pages): place, population and land area. */
export function zipTooltip({ zip: z }: SceneZip) {
  return (
    <>
      <b>{z.zip}</b> · {z.city}, {z.state}
      <br />
      {z.type === "po"
        ? "PO Box / unique ZIP (point only)"
        : `${z.pop === null ? "No population estimate" : `Pop. est. ${formatCount(z.pop)}`}${z.landSqMi === null ? "" : ` · ${z.landSqMi.toFixed(1)} sq mi`}`}
    </>
  );
}
