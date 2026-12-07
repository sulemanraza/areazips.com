"use client";

import { useMemo, type ReactNode } from "react";
import { Icon } from "@/components/ui/Icon";
import { Tabs, tabPanelProps } from "@/components/ui/Tabs";
import { ZipCard } from "@/components/ui/ZipCard";
import { formatCount } from "@/lib/search/totals";
import type { LocationData } from "./useLocationData";
import type { LocationTool } from "./useLocationTool";

type Props = {
  t: LocationTool;
  data: LocationData;
  /** ZIPs in the list (after filters). */
  count: number;
  acsLabel: string;
  /** The list tab's content (LocationTable). */
  list: ReactNode;
  onPickZip: (zip: string) => void;
  onCopy: (zip: string) => void;
};

/** Detail tab: the picked ZIP's card, or a hint. */
function Details({
  t,
  data,
  acsLabel,
  onPickZip,
  onCopy,
}: Omit<Props, "list" | "count">) {
  // Looked up once per pick (not on every hover re-render).
  const record = useMemo(
    () =>
      t.selected
        ? (data.stateZips?.find((z) => z.zip === t.selected) ?? null)
        : null,
    [t.selected, data.stateZips],
  );
  if (!record) {
    return (
      <div className="detail-empty">
        <Icon name="zip-area" size={34} />
        <b>{t.selected && !data.stateZips ? "Loading…" : "Click a ZIP"}</b>
        <span>
          on the map or in the list to see its city, county, area and
          population.
        </span>
      </div>
    );
  }
  return (
    <ZipCard
      z={record}
      neighbors={data.neighbors ? (data.neighbors.get(record.zip) ?? []) : null}
      split={data.splits?.zips.get(record.zip) ?? null}
      hudVersion={data.splits?.hudVersion ?? null}
      acsLabel={acsLabel}
      onPickZip={onPickZip}
      onCopy={onCopy}
    />
  );
}

/** Right panel of a state / city page: "ZIP list" | "ZIP details" tabs. */
export function LocationSide({ list, count, ...p }: Props) {
  const { t } = p;
  return (
    <div className="side" data-tab={t.tab}>
      <Tabs
        items={[
          {
            id: "list",
            label: (
              <>
                ZIP list <span className="count">{formatCount(count)}</span>
              </>
            ),
          },
          { id: "details", label: "ZIP details" },
        ]}
        selected={t.tab}
        onSelect={t.setTab}
        idPrefix="loc"
        label="ZIP list or the details of one ZIP"
        className="tabs"
      />
      <div
        {...tabPanelProps("loc", "list")}
        className="side-panel"
        hidden={t.tab !== "list"}
      >
        {list}
      </div>
      <div
        {...tabPanelProps("loc", "details")}
        className="side-panel"
        hidden={t.tab !== "details"}
      >
        <div className="detail" aria-live="polite">
          <Details {...p} />
        </div>
      </div>
    </div>
  );
}
