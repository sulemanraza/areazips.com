"use client";

import { ExportBar, type ExportBarState } from "@/components/ui/ExportBar";
import { Tabs, tabPanelProps } from "@/components/ui/Tabs";
import type { ZipRecord } from "@/lib/search/inclusion";
import { formatCount } from "@/lib/search/totals";
import { BulkCountyTable } from "./BulkCountyTable";
import { CountyResult } from "./CountyResult";
import { CountyZipList } from "./CountyZipList";
import type { CountyTab } from "./useCountyExports";
import type { CountyTool } from "./useCountyTool";

type Props = {
  t: CountyTool;
  tab: CountyTab;
  onTab: (tab: CountyTab) => void;
  /** Other ZIPs whose main county is the looked-up ZIP's county. */
  others: readonly ZipRecord[];
  stateName: string;
  exports: ExportBarState;
  /** Look up a ZIP from the list (opens the details tab). */
  onPickZip: (zip: string) => void;
};

/**
 * Right panel of the county tool. One ZIP: "County details" | "Other ZIPs in
 * {county} (N)" tabs (like the ZIP map), so nothing scrolls inside the card.
 * Bulk: the table.
 */
export function CountySide({ t, tab, onTab, others, ...p }: Props) {
  if (t.mode === "bulk") {
    return (
      <div className="side" data-mode="bulk">
        <BulkCountyTable
          result={t.bulk}
          status={t.bulkStatus}
          exportBar={
            <ExportBar
              exports={p.exports}
              label="Export or share the county lookup"
              notes={
                <p className="exports-note">
                  Share = share of the ZIP’s addresses in its main county (HUD).
                  Excel, CSV and Copy have all columns; ZIP and FIPS stay text.
                </p>
              }
            />
          }
        />
      </div>
    );
  }
  const county = t.result?.answer.county.name ?? "this county";
  return (
    <div className="side" data-mode="single" data-tab={tab}>
      <Tabs
        items={[
          { id: "details", label: "Details" },
          {
            id: "zips",
            label: (
              <>
                Other ZIPs ·{" "}
                <span data-zips-count={others.length}>
                  {formatCount(others.length)}
                </span>
              </>
            ),
          },
        ]}
        selected={tab}
        onSelect={onTab}
        idPrefix="cside"
        label={`County details or the other ZIP codes in ${county}`}
        className="tabs"
      />
      <div
        {...tabPanelProps("cside", "details")}
        className="side-panel"
        hidden={tab !== "details"}
      >
        <CountyResult
          result={t.result}
          status={t.status}
          stateName={p.stateName}
        />
        {/* No result (e.g. after a wrong ZIP): nothing to copy or share (#13). */}
        {tab === "details" && t.result ? (
          <CountyExportBar exports={p.exports} what="this result" />
        ) : null}
      </div>
      <div
        {...tabPanelProps("cside", "zips")}
        className="side-panel"
        hidden={tab !== "zips"}
      >
        <CountyZipList
          county={county}
          zips={others}
          onPickZip={p.onPickZip}
          exportBar={
            tab === "zips" ? (
              <CountyExportBar
                exports={p.exports}
                what={`the ZIP codes in ${county}`}
              />
            ) : null
          }
        />
      </div>
    </div>
  );
}

function CountyExportBar(p: { exports: ExportBarState; what: string }) {
  return (
    <ExportBar
      exports={p.exports}
      label={`Export or share ${p.what}`}
      labels={{ copy: "Copy ZIPs" }}
    />
  );
}
