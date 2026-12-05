"use client";

import { Icon } from "@/components/ui/Icon";
import type { CountySplit } from "@/lib/data/loaders";
import type { ZipRecord } from "@/lib/search/inclusion";
import { formatCount } from "@/lib/search/totals";
import { density } from "@/lib/search/zip-facts";
import { MAP_RADIUS_LINK_MILES } from "@/lib/site";
import { countyLink, distanceLink, radiusLink } from "@/lib/search/tool-links";
import { ZipChips } from "./ZipChips";

type Props = {
  z: ZipRecord;
  /** Neighbor ZIPs (shared border); null while loading. */
  neighbors: readonly string[] | null;
  /** HUD address shares by county (null = not loaded or not in the HUD file). */
  split: CountySplit | null;
  hudVersion: string | null;
  acsLabel: string;
  onPickZip: (zip: string) => void;
  onCopy: (zip: string) => void;
};

/** HUD split text: "Harris County 92% · Fort Bend County 8%", only for split ZIPs. */
function splitText(split: CountySplit | null): string | null {
  if (!split || split.hud.length < 2) return null;
  return split.hud
    .map((c) => `${c.name} ${Math.round(c.share * 100)}%`)
    .join(" · ");
}

/** Detail card of one ZIP: place, county, population, land, density, neighbors, links. */
export function ZipCard({
  z,
  neighbors,
  split,
  hudVersion,
  acsLabel,
  ...p
}: Props) {
  const isPo = z.type === "po";
  const dens = density(z);
  const shares = splitText(split);
  return (
    <div className="zcard" data-zip={z.zip}>
      <div className="dz">
        <b>{z.zip}</b>
        <span className={isPo ? "pill po" : "pill"}>
          {isPo ? "PO Box / unique" : "Area ZIP"}
        </span>
      </div>
      <p className="dplace">
        {z.city}, {z.state} · {z.county}
      </p>
      {shares ? (
        <p className="dsplit">
          Split across counties: {shares} of addresses
          {hudVersion ? ` (HUD ${hudVersion})` : ""}.
        </p>
      ) : null}
      {isPo ? (
        <p className="dnote-sm">
          This ZIP is used for PO Boxes or one address. It has no area on the
          map, so it is shown as a point at its approximate location.
        </p>
      ) : (
        <dl className="stats">
          <div>
            <dt>Population</dt>
            <dd>
              {z.pop === null ? "–" : formatCount(z.pop)}
              <small>{acsLabel} estimate</small>
            </dd>
          </div>
          <div>
            <dt>Land area</dt>
            <dd>
              {z.landSqMi === null ? "–" : z.landSqMi.toFixed(1)}
              <small>sq mi</small>
            </dd>
          </div>
          <div>
            <dt>Density</dt>
            <dd>
              {dens === null ? "–" : formatCount(Math.round(dens))}
              <small>people per sq mi</small>
            </dd>
          </div>
          <div>
            <dt>Neighbors</dt>
            <dd>
              {neighbors ? neighbors.length : "–"}
              <small>ZIPs that share a border</small>
            </dd>
          </div>
        </dl>
      )}
      {neighbors?.length ? (
        <div className="nb">
          <span className="cap">Neighboring ZIP codes</span>
          <ZipChips
            zips={neighbors}
            label={`ZIP codes next to ${z.zip}`}
            onPick={p.onPickZip}
          />
        </div>
      ) : null}
      <div className="dact">
        <a className="btn btn-brand" href={radiusLink(z.zip)}>
          <Icon name="radius" size={16} />
          ZIP codes within {MAP_RADIUS_LINK_MILES} miles of {z.zip}
        </a>
        <a className="btn" href={distanceLink(z.zip)}>
          <Icon name="distance" size={16} />
          Distance from {z.zip} to another ZIP
        </a>
        <a className="btn" href={countyLink(z.zip)}>
          <Icon name="county" size={16} />
          County details for {z.zip}
        </a>
        <button type="button" className="btn" onClick={() => p.onCopy(z.zip)}>
          <Icon name="copy" size={16} />
          Copy ZIP code
        </button>
      </div>
    </div>
  );
}
