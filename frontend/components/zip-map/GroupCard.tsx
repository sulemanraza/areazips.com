"use client";

import Link from "next/link";
import { Icon } from "@/components/ui/Icon";
import type { ZipGroup } from "@/lib/search/map-search";
import { formatCount } from "@/lib/search/totals";
import { groupTotals } from "@/lib/search/zip-facts";
import { MAP_RADIUS_LINK_MILES } from "@/lib/site";
import { LAUNCH_CITIES, cityPath } from "@/lib/us/locations";
import { normalizeName } from "@/lib/us/zip-input";
import { radiusLink } from "@/lib/search/tool-links";
import { ZipChips } from "@/components/ui/ZipChips";

type Props = {
  group: ZipGroup;
  acsLabel: string;
  onPickZip: (zip: string) => void;
  /** Search the same name in another state. */
  onSearch: (text: string) => void;
};

/** Detail card of a searched city or county: counts, sums, its ZIPs, links. */
export function GroupCard({ group, acsLabel, onPickZip, onSearch }: Props) {
  const t = groupTotals(group.zips);
  const place = group.zips[0];
  const bare = group.kind === "city" ? place.city : place.county;
  const cityPage =
    group.kind === "city"
      ? LAUNCH_CITIES.find(
          (c) =>
            c.state === group.state &&
            normalizeName(c.name) === normalizeName(place.city),
        )
      : undefined;
  return (
    <div className="zcard" data-group={group.name}>
      <p className="dgroup">{group.name}</p>
      <p className="dplace">
        {formatCount(t.zips)} ZIP code{t.zips === 1 ? "" : "s"} (
        {formatCount(t.area)} area, {formatCount(t.po)} PO Box or unique)
        {group.kind === "city" ? " with this place name" : " in this county"}
      </p>
      <dl className="stats">
        <div>
          <dt>Population</dt>
          <dd>
            {formatCount(t.population)}
            <small>sum of {acsLabel} estimates</small>
          </dd>
        </div>
        <div>
          <dt>Land area</dt>
          <dd>
            {formatCount(Math.round(t.landSqMi))}
            <small>sq mi</small>
          </dd>
        </div>
      </dl>
      <div className="nb">
        <span className="cap">ZIP codes</span>
        <ZipChips
          zips={group.zips.map((z) => z.zip)}
          label={`ZIP codes of ${group.name}`}
          onPick={onPickZip}
        />
      </div>
      {group.others.length ? (
        <div className="nb">
          <span className="cap">Also in</span>
          <ul className="chips">
            {group.others.map((code) => (
              <li key={code}>
                <button
                  type="button"
                  onClick={() => onSearch(`${bare}, ${code.toUpperCase()}`)}
                >
                  {code.toUpperCase()}
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      <div className="dact">
        {cityPage ? (
          <Link
            prefetch={false}
            className="btn btn-brand"
            href={cityPath(cityPage)}
          >
            <Icon name="list" size={16} />
            {cityPage.name} ZIP code list and map
          </Link>
        ) : null}
        {group.kind === "city" ? (
          <a className="btn" href={radiusLink(group.name)}>
            <Icon name="radius" size={16} />
            ZIP codes within {MAP_RADIUS_LINK_MILES} miles of {group.name}
          </a>
        ) : null}
      </div>
    </div>
  );
}
