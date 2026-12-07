"use client";

import { Icon } from "@/components/ui/Icon";
import { GroupCard } from "./GroupCard";
import type { MapTool } from "./useMapTool";
import type { MapToolData } from "./useMapToolData";
import { ZipCard } from "@/components/ui/ZipCard";

type Props = {
  data: MapToolData;
  tool: MapTool;
  acsLabel: string;
  onPickZip: (zip: string) => void;
  onSearch: (text: string) => void;
  onCopy: (zip: string) => void;
};

/** Detail area: the selected ZIP, else the searched city / county, else a hint. */
export function ZipDetail({ data, tool, acsLabel, ...p }: Props) {
  const record = tool.selected
    ? (data.zips?.find((z) => z.zip === tool.selected) ?? null)
    : null;
  let body;
  if (record) {
    body = (
      <ZipCard
        z={record}
        neighbors={
          data.neighbors ? (data.neighbors.get(record.zip) ?? []) : null
        }
        split={data.splits?.zips.get(record.zip) ?? null}
        hudVersion={data.splits?.hudVersion ?? null}
        acsLabel={acsLabel}
        onPickZip={p.onPickZip}
        onCopy={p.onCopy}
      />
    );
  } else if (tool.group) {
    body = (
      <GroupCard
        group={tool.group}
        acsLabel={acsLabel}
        onPickZip={p.onPickZip}
        onSearch={p.onSearch}
      />
    );
  } else {
    body = (
      <div className="detail-empty">
        <Icon name="zip-area" size={34} />
        <b>Click a ZIP on the map</b>
        <span>
          {tool.state
            ? "or search above to see its city, county, area and population."
            : "Pick a state, click one on the map, or search a ZIP, city or county."}
        </span>
      </div>
    );
  }
  return (
    <div className="detail" aria-live="polite">
      {body}
    </div>
  );
}
