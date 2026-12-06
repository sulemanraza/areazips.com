"use client";

import { useMemo, useRef, useState } from "react";
import { PanelLayout } from "@/components/layout/PanelLayout";
import { MapLegend, type LegendItem } from "@/components/map/MapLegend";
import { useStateOutlines } from "@/components/map/useStateOutlines";
import { zipCountyTooltip } from "@/components/map/zipCountyTooltip";
import { ZipMap, type ZipMapHandle } from "@/components/map/ZipMap";
import { ExportBar } from "@/components/ui/ExportBar";
import { Toast, useToast } from "@/components/ui/Toast";
import { useAsyncValue } from "@/components/ui/useAsyncValue";
import { useInView } from "@/components/ui/useInView";
import { loadDetailForPrefixes } from "@/lib/data/loaders";
import {
  distanceScene,
  FROM_PAINT,
  TO_PAINT,
  type DistancePair,
} from "@/lib/map/distance-scene";
import { NO_ZIP_SET } from "@/lib/map/map-scene";
import { COUNTRY } from "@/lib/data/country";
import { distanceMiles, fromMiles, type Unit } from "@/lib/search/geo";
import { formatCount, formatDecimal } from "@/lib/search/totals";
import { BulkDistanceTable } from "./BulkDistanceTable";
import { DistancePanel } from "./DistancePanel";
import { DistanceResult } from "./DistanceResult";
import { useDistanceExports } from "./useDistanceExports";
import { useDistanceTool } from "./useDistanceTool";
import { useLineTooltip } from "./useLineTooltip";

const IGNORE = () => {};

/** The ZIP code distance tool: panel | map with the line | result or bulk table. */
export function DistanceTool() {
  const t = useDistanceTool();
  const [unit, setUnit] = useState<Unit>(COUNTRY.defaultUnit);
  const [hoverZip, setHoverZip] = useState<string | null>(null);
  const [hoverLine, setHoverLine] = useState<number | null>(null);
  const { message, show: toast } = useToast();
  const single = t.mode === "single";
  const toolRef = useRef<HTMLElement>(null);
  const mapInView = useInView(toolRef, ".mapbox");

  const pairs = useMemo<DistancePair[]>(() => {
    if (single) {
      const r = t.single;
      if (!r) return [];
      const mi = distanceMiles(r.from.point, r.to.point);
      return [
        {
          from: r.from,
          to: r.to,
          label: `${formatDecimal(fromMiles(mi, unit))} ${unit}`,
        },
      ];
    }
    return (t.bulk?.rows ?? []).flatMap((r) =>
      r.fromRecord && r.toRecord
        ? [
            {
              from: { point: r.fromRecord, record: r.fromRecord },
              to: { point: r.toRecord, record: r.toRecord },
              label: null,
              n: r.line,
            },
          ]
        : [],
    );
  }, [single, t.single, t.bulk, unit]);

  // Detailed shapes of the two ZIPs (two small ZIP3 files), loaded in idle time.
  const prefixes = single
    ? [
        ...new Set(
          pairs
            .flatMap((p) => [p.from.record, p.to.record])
            .flatMap((r) => (r?.type === "area" ? [r.zip.slice(0, 3)] : [])),
        ),
      ]
    : [];
  // Only once the map is near the screen (phones: below the result).
  const shapeKey =
    mapInView && prefixes.length ? prefixes.sort().join(",") : null;
  const shapes = useAsyncValue(
    shapeKey,
    () => loadDetailForPrefixes(prefixes),
    { idle: true },
  );

  const key = single
    ? `s|${t.single?.from.label}|${t.single?.to.label}`
    : `b|${t.bulk?.run ?? 0}`;
  const lineScene = useMemo(
    () => distanceScene(pairs, single ? shapes.value : null, key),
    [pairs, single, shapes.value, key],
  );
  const scene = useStateOutlines(lineScene, mapInView);
  const legend = useMemo<LegendItem[]>(
    () => [
      {
        cls: FROM_PAINT,
        label: single ? `From ${t.single?.from.label ?? ""}` : "From ZIPs",
        shape: "dot",
      },
      {
        cls: TO_PAINT,
        label: single ? `To ${t.single?.to.label ?? ""}` : "To ZIPs",
        shape: "dot",
      },
    ],
    [single, t.single],
  );

  const lineTooltip = useLineTooltip(t.bulk);
  const mapRef = useRef<ZipMapHandle>(null);
  const exports = useDistanceExports(t, mapRef, toast);
  const exportBar = (
    <ExportBar
      exports={exports}
      label={single ? "Share this distance" : "Export the distances"}
      notes={
        single ? null : (
          <p className="exports-note">
            Exports have the lines with a distance; ZIP codes stay text in
            Excel.
          </p>
        )
      }
    />
  );

  const miles = t.single
    ? distanceMiles(t.single.from.point, t.single.to.point)
    : null;
  const okRows = (t.bulk?.rows ?? []).filter((r) => r.miles !== null).length;
  return (
    <PanelLayout
      id="dist-tool"
      sectionRef={toolRef}
      className={`card tool tool-page disttool${single ? "" : " is-bulk"}`}
      labelledBy="dist-tool-title"
      heading={
        <h2 id="dist-tool-title" className="sr-only">
          ZIP code distance calculator
        </h2>
      }
      names={{ left: "inputs", right: "result" }}
      summary={{
        right: single
          ? miles === null
            ? "Result"
            : `${formatDecimal(fromMiles(miles, unit))} ${unit}`
          : `${formatCount(okRows)} rows`,
      }}
      left={<DistancePanel t={t} unit={unit} onUnit={setUnit} />}
      center={(layoutKey) => (
        <ZipMap
          ref={mapRef}
          scene={scene}
          off={NO_ZIP_SET}
          hoverZip={hoverZip}
          onHoverZip={setHoverZip}
          onTapZip={IGNORE}
          tooltip={zipCountyTooltip}
          hoverLine={single ? null : hoverLine}
          onHoverLine={setHoverLine}
          lineTooltip={lineTooltip}
          legend={<MapLegend items={legend} title="Map key" />}
          note={
            single
              ? "Straight line between the ZIP code locations"
              : "Numbers = table lines (hover for details)"
          }
          label="Map with the ZIP codes and the straight line between them. The result panel has the same numbers."
          fitLabel="Show both ends"
          layoutKey={layoutKey}
        />
      )}
      right={
        <div className="side" data-mode={t.mode}>
          {single ? (
            <DistanceResult
              result={t.single}
              unit={unit}
              status={t.singleStatus}
              exportBar={exportBar}
            />
          ) : (
            <BulkDistanceTable
              result={t.bulk}
              status={t.bulkStatus}
              hoverLine={hoverLine}
              onHoverLine={setHoverLine}
              exportBar={exportBar}
            />
          )}
        </div>
      }
    >
      <Toast message={message} />
    </PanelLayout>
  );
}
