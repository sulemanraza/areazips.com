"use client";

import { useState } from "react";
import { HelpLine } from "@/components/ui/HelpLine";
import { useTrackChange } from "@/components/ui/useTrackChange";
import { track } from "@/lib/analytics/track";
import { Icon } from "@/components/ui/Icon";
import { Segmented } from "@/components/ui/Segmented";
import {
  isFiltered,
  NO_FILTER,
  type TypeFilter,
} from "@/lib/search/location-list";
import { MAX_QUERY_LENGTH } from "@/lib/us/zip-input";
import type { LocationToolData } from "./types";
import type { LocationTool } from "./useLocationTool";

const TYPES = [
  { value: "all" as const, label: "All" },
  { value: "area" as const, label: "Area" },
  { value: "po" as const, label: "PO Box" },
];

/** Left panel: search, ZIP type and county (borough) filters for the list and map. */
export function LocationPanel({
  d,
  t,
}: {
  d: LocationToolData;
  t: LocationTool;
}) {
  const f = t.filter;
  const boroughs = d.boroughs;
  // Analytics: which filter was used, never the typed text.
  const used = (filter: "search" | "type" | "county") =>
    track("location_filter", { page_type: d.kind, filter });
  // Only typing counts (a #q= link fills the box too); once it rests.
  const [typed, setTyped] = useState("");
  // Clearing the box is not a search.
  useTrackChange(typed, true, () => {
    if (typed) used("search");
  });
  const unit = boroughs ? "Borough" : "County";
  return (
    <div className="panel locpanel">
      {/* Filters apply as you type: no submit, so a search region, not a form. */}
      <div
        className="pane-form"
        role="search"
        aria-label={`Filter ${d.name} ZIP codes`}
      >
        <div className="field">
          <label className="cap" htmlFor="loc-q">
            Search the list
          </label>
          <input
            id="loc-q"
            type="search"
            className="input"
            value={f.q}
            placeholder={
              d.kind === "state" ? "ZIP, city or county" : "ZIP or county"
            }
            autoComplete="off"
            spellCheck={false}
            maxLength={MAX_QUERY_LENGTH}
            enterKeyHint="search"
            onChange={(e) => {
              setTyped(e.target.value.trim());
              t.setFilter({ ...f, q: e.target.value });
            }}
          />
        </div>
        <fieldset className="field">
          <legend className="cap">ZIP type</legend>
          <Segmented<TypeFilter>
            name="loc-type"
            options={TYPES}
            value={f.type}
            onChange={(type) => {
              used("type");
              t.setFilter({ ...f, type });
            }}
          />
        </fieldset>
        <div className="field">
          <label className="cap" htmlFor="loc-county">
            {unit}
          </label>
          <select
            id="loc-county"
            className="input"
            value={f.county}
            onChange={(e) => {
              used("county");
              t.setFilter({ ...f, county: e.target.value });
            }}
          >
            <option value="">
              All {boroughs ? "boroughs" : "counties"} ({d.countyOptions.length}
              )
            </option>
            {d.countyOptions.map((c) => (
              <option key={c.fips} value={c.fips}>
                {c.label}
              </option>
            ))}
          </select>
        </div>
        <button
          type="button"
          className="btn wide"
          disabled={!isFiltered(f)}
          onClick={() => t.setFilter(NO_FILTER)}
        >
          <Icon name="reset" size={16} />
          Clear filters
        </button>
      </div>
      <HelpLine
        className="panel-foot"
        label="About the list"
        short="About the list"
        text={`The map and the list show the same ZIP codes. Area ZIPs have a map shape (Census 2020 ZCTA); PO Box and unique ZIPs are points.${d.center ? ` Miles are straight-line distances from ${d.center.label}.` : ""}`}
      />
    </div>
  );
}
