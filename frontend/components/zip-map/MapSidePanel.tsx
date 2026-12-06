"use client";

import { Tabs, tabPanelProps } from "@/components/ui/Tabs";
import type { TableExports } from "@/components/ui/useTableExports";
import { DATA_ERROR } from "@/lib/data/loaders";
import type { ZipRecord } from "@/lib/search/inclusion";
import { formatCount } from "@/lib/search/totals";
import { InViewList } from "./InViewList";
import type { MapTool } from "./useMapTool";
import type { MapToolData } from "./useMapToolData";
import { ZipDetail } from "./ZipDetail";

type Props = {
  tool: MapTool;
  data: MapToolData;
  acsLabel: string;
  inView: readonly ZipRecord[];
  exports: TableExports;
  hoverZip: string | null;
  onHover: (zip: string | null) => void;
  /** Click on a ZIP in the list (same as a click on the map). */
  onTapZip: (zip: string) => void;
  /** A ZIP link in the detail card: show it and fly there. */
  onPickZip: (zip: string) => void;
  onSearch: (text: string) => void;
  onCopy: (zip: string) => void;
};

/** Text of the "ZIPs in view" table when it has no rows. */
function emptyText(tool: MapTool, data: MapToolData): string {
  if (!tool.state) return "Pick a state or search to list its ZIP codes.";
  if (data.status === "error") return DATA_ERROR;
  if (data.status === "loading") return "Loading ZIP codes…";
  return "No ZIP codes in this part of the map.";
}

/** Right panel of the ZIP code map: "ZIP details" | "ZIPs in view" tabs. */
export function MapSidePanel({ tool, data, inView, ...p }: Props) {
  return (
    <div
      className="side"
      data-status={data.status}
      data-state={tool.state ?? ""}
      data-tab={tool.tab}
    >
      <Tabs
        items={[
          { id: "details", label: "ZIP details" },
          {
            id: "list",
            label: (
              <>
                ZIPs in view{" "}
                <span className="count" data-inview-count={inView.length}>
                  {formatCount(inView.length)}
                </span>
              </>
            ),
          },
        ]}
        selected={tool.tab}
        onSelect={tool.setTab}
        idPrefix="side"
        label="ZIP details or the ZIPs in view"
        className="tabs"
      />
      <div
        {...tabPanelProps("side", "details")}
        className="side-panel"
        hidden={tool.tab !== "details"}
      >
        <ZipDetail
          data={data}
          tool={tool}
          acsLabel={p.acsLabel}
          onPickZip={p.onPickZip}
          onSearch={p.onSearch}
          onCopy={p.onCopy}
        />
      </div>
      <div
        {...tabPanelProps("side", "list")}
        className="side-panel"
        hidden={tool.tab !== "list"}
      >
        <InViewList
          rows={inView}
          emptyText={emptyText(tool, data)}
          selected={tool.selected}
          hoverZip={p.hoverZip}
          onHover={p.onHover}
          onSelect={p.onTapZip}
          exports={p.exports}
        />
      </div>
    </div>
  );
}
