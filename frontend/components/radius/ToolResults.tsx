"use client";

import type { Dispatch } from "react";
import { Tabs, tabPanelProps } from "@/components/ui/Tabs";
import type { Unit } from "@/lib/search/geo";
import type { ZipType } from "@/lib/search/inclusion";
import type { ToolAction } from "@/lib/search/tool-state";
import { formatCount } from "@/lib/search/totals";
import { ExportBar } from "./ExportBar";
import { ResultsTable } from "./ResultsTable";
import type { useExports } from "./useExports";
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
  /** ZIP under the mouse on the map or in the table (row highlight). */
  hoverZip: string | null;
  onHover: (zip: string | null) => void;
  onShare: () => void;
  exports: ReturnType<typeof useExports>;
};

/** Why PO Box ZIPs show up in so many searches (no area, approximate point). */
const PO_NOTE =
  "PO Box and unique ZIPs have no area. Their location is approximate (often the post office or city center), so they can appear in many radius searches.";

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
        {p.tab === "po" ? <p className="tab-note">{PO_NOTE}</p> : null}
        <ResultsTable
          rows={p.tab === "po" ? po : area}
          tab={p.tab}
          excluded={p.excluded}
          unit={p.unit}
          colors={p.search.colors}
          emptyText={emptyText(p)}
          dispatch={p.dispatch}
          onShowZip={p.onShowZip}
          hoverZip={p.hoverZip}
          onHover={p.onHover}
        />
      </div>
      <ExportBar
        tabLabel={p.tab === "po" ? "PO Box & unique tab" : "Area ZIPs tab"}
        kind={p.exports.kind}
        status={p.exports.status}
        googleBatch={p.exports.googleBatch}
        onExport={p.exports.run}
        onShare={p.onShare}
      />
    </div>
  );
}
