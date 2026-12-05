"use client";

import { Icon } from "@/components/ui/Icon";
import {
  bearingDegrees,
  compassPoint,
  distanceMiles,
  fromMiles,
  type Unit,
} from "@/lib/search/geo";
import type { Place } from "@/lib/search/place";
import { formatDecimal } from "@/lib/search/totals";
import { radiusLink } from "@/lib/search/tool-links";
import { RADIUS_MAX } from "@/lib/site";
import type { SingleResult } from "./useDistanceTool";

/** Two points closer than this are "at the same place". */
const SAME_PLACE_MI = 0.05;

const unitName = (u: Unit) => (u === "mi" ? "miles" : "km");

/** Second line of an end card: where the ZIP is, or what a city point means. */
function placeLine(p: Place): string {
  const z = p.record;
  if (z) {
    const po = z.type === "po" ? " · PO Box / unique" : "";
    return `${z.city}, ${z.state} · ${z.county}${po}`;
  }
  return `Middle of its ${p.group?.zips.length ?? ""} ZIP codes`;
}

/** Result text for copying: "77002 to 77584: 15.0 miles (24.1 km), straight line." */
export function resultText(from: Place, to: Place): string {
  const mi = distanceMiles(from.point, to.point);
  return `${from.label} to ${to.label}: ${formatDecimal(mi)} miles (${formatDecimal(fromMiles(mi, "km"))} km), straight line. Source: areazips.com`;
}

type Props = {
  result: SingleResult;
  unit: Unit;
  status: string;
  onCopy: (text: string) => void;
};

/** Big distance, the other unit, direction, both ends and links. */
export function DistanceResult({ result, unit, status, onCopy }: Props) {
  if (!result) {
    return (
      <div className="resultbox" data-status={status}>
        <div className="detail-empty">
          <Icon name="distance" size={34} />
          <b>Enter two ZIP codes</b>
          <span>to see the straight-line distance between them.</span>
        </div>
      </div>
    );
  }
  const { from, to } = result;
  const mi = distanceMiles(from.point, to.point);
  const other: Unit = unit === "mi" ? "km" : "mi";
  const dir = compassPoint(bearingDegrees(from.point, to.point));
  const ring = Math.min(RADIUS_MAX, Math.max(1, Math.ceil(mi)));
  return (
    <div className="resultbox" data-status={status} aria-live="polite">
      <p className="cap">Straight-line distance</p>
      <p className="big" data-miles={mi.toFixed(3)}>
        {formatDecimal(fromMiles(mi, unit))}
        <small>{unitName(unit)}</small>
      </p>
      <p className="sub">
        {formatDecimal(fromMiles(mi, other))} {unitName(other)} ·{" "}
        {mi < SAME_PLACE_MI ? (
          <>
            {to.label} is at the same place as {from.label}
          </>
        ) : (
          <>
            {to.label} is <b data-direction={dir}>{dir}</b> of {from.label}
          </>
        )}
      </p>
      <p className="dnote-sm">
        Measured as a straight line between the two ZIP code locations. Driving
        distance is usually longer.
      </p>
      <div className="ends">
        {[
          ["From", from],
          ["To", to],
        ].map(([role, p]) => (
          <div key={role as string}>
            <i>{role as string}</i>
            <b>{(p as Place).label}</b>
            <span>{placeLine(p as Place)}</span>
          </div>
        ))}
      </div>
      <div className="dact">
        <a className="btn btn-brand" href={radiusLink(from.label, ring)}>
          <Icon name="radius" size={16} />
          All ZIPs within {ring} miles of {from.label}
        </a>
        <button
          type="button"
          className="btn"
          onClick={() => onCopy(resultText(from, to))}
        >
          <Icon name="copy" size={16} />
          Copy result
        </button>
      </div>
    </div>
  );
}
