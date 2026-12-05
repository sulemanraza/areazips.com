"use client";

import type { Dispatch } from "react";
import { Icon } from "@/components/Icon";
import { Tabs, tabPanelProps } from "@/components/ui/Tabs";
import type { Unit } from "@/lib/geo";
import type { ZipType } from "@/lib/inclusion";
import type { ToolAction } from "@/lib/tool-state";
import { formatCount } from "@/lib/totals";
import { ResultsTable } from "./ResultsTable";
import type { ZipSearch } from "./useZipSearch";

type Props = {
  search: ZipSearch;
  tab: ZipType;
  excluded: ReadonlySet<string>;
  unit: Unit;
  loadingShapes: boolean;
  includedCount: number;
  dispatch: Dispatch<ToolAction>;
  onShowZip: (zip: string) => void;
  onHover: (zip: string | null) => void;
  onShare: () => void;
};

function emptyText(p: Props): string {
  const { status, message } = p.search;
  if (message) return message; // data error, or a point outside the US data
  if (status === "idle") return "Enter a ZIP code or city to start.";
  if (status === "loading")
    return p.loadingShapes ? "Loading ZIP shapes…" : "Loading ZIP data…";
  return p.tab === "po"
    ? "No PO Box or unique ZIP codes in this area."
    : "No ZIP codes in this area. Increase the radius or change the inclusion mode.";
}

/** Right column: Area / PO Box tabs, the results table and the share button. */
export function ToolResults(p: Props) {
  const { area, po } = p.search;
  const tabs = [
    {
      id: "area" as const,
      label: (
        <>
          Area ZIPs <span className="count">{formatCount(area.length)}</span>
        </>
      ),
    },
    {
      id: "po" as const,
      label: (
        <>
          PO Box &amp; unique{" "}
          <span className="count">{formatCount(po.length)}</span>
        </>
      ),
    },
  ];
  return (
    <div className="results" data-status={p.search.status}>
      <Tabs
        items={tabs}
        selected={p.tab}
        onSelect={(tab) => p.dispatch({ type: "setTab", tab })}
        idPrefix="ztype"
        label="ZIP code type"
        className="tabs"
      />
      <p className="sr-only" aria-live="polite">
        {p.search.status === "ready"
          ? (p.search.message ?? `${p.includedCount} ZIP codes found`)
          : ""}
      </p>
      <div {...tabPanelProps("ztype", p.tab)} className="tab-panel">
        <ResultsTable
          rows={p.tab === "po" ? po : area}
          tab={p.tab}
          excluded={p.excluded}
          unit={p.unit}
          colors={p.search.colors}
          emptyText={emptyText(p)}
          dispatch={p.dispatch}
          onShowZip={p.onShowZip}
          onHover={p.onHover}
        />
      </div>
      {/* Part B adds Excel, CSV, copy, Copy for Ads, KML, GeoJSON, PNG and Embed here. */}
      <div className="exports" role="group" aria-label="Share these results">
        <button type="button" className="btn" onClick={p.onShare}>
          <Icon name="share" size={16} />
          Share link
        </button>
      </div>
    </div>
  );
}
