"use client";

import type { Dispatch } from "react";
import { Icon } from "@/components/Icon";
import { Tabs, tabPanelProps } from "@/components/ui/Tabs";
import type { Unit } from "@/lib/geo";
import type { ZipHit, ZipType } from "@/lib/inclusion";
import type { ToolAction } from "@/lib/tool-state";
import { ResultsTable } from "./ResultsTable";
import type { SearchStatus } from "./useZipSearch";

type Props = {
  hits: readonly ZipHit[];
  tab: ZipType;
  excluded: ReadonlySet<string>;
  unit: Unit;
  colors: readonly number[] | null;
  status: SearchStatus;
  message: string | null;
  loadingShapes: boolean;
  includedCount: number;
  dispatch: Dispatch<ToolAction>;
  onShowZip: (zip: string) => void;
  onHover: (zip: string | null) => void;
  onShare: () => void;
};

function emptyText(p: Props): string {
  if (p.status === "error") return p.message ?? "Something went wrong.";
  if (p.status === "idle") return "Enter a ZIP code or city to start.";
  if (p.status === "loading")
    return p.loadingShapes ? "Loading ZIP shapes…" : "Loading ZIP data…";
  return p.tab === "po"
    ? "No PO Box or unique ZIP codes in this area."
    : "No ZIP codes in this area. Increase the radius or change the inclusion mode.";
}

/** Right column: Area / PO Box tabs, the results table and the share button. */
export function ToolResults(p: Props) {
  const area = p.hits.filter((h) => h.zip.type === "area");
  const po = p.hits.filter((h) => h.zip.type === "po");
  const tabs = [
    {
      id: "area" as const,
      label: (
        <>
          Area ZIPs{" "}
          <span className="count">{area.length.toLocaleString("en-US")}</span>
        </>
      ),
    },
    {
      id: "po" as const,
      label: (
        <>
          PO Box &amp; unique{" "}
          <span className="count">{po.length.toLocaleString("en-US")}</span>
        </>
      ),
    },
  ];
  return (
    <div className="results">
      <Tabs
        items={tabs}
        selected={p.tab}
        onSelect={(tab) => p.dispatch({ type: "setTab", tab })}
        idPrefix="ztype"
        label="ZIP code type"
        className="tabs"
      />
      <p className="sr-only" aria-live="polite">
        {p.status === "ready" ? `${p.includedCount} ZIP codes found` : ""}
      </p>
      <div {...tabPanelProps("ztype", p.tab)} className="tab-panel">
        <ResultsTable
          rows={p.tab === "po" ? po : area}
          tab={p.tab}
          excluded={p.excluded}
          unit={p.unit}
          colors={p.colors}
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
