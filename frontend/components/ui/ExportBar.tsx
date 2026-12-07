"use client";

import { useRef, type ReactNode } from "react";
import { Icon, type IconName } from "@/components/ui/Icon";
import { toolOf, track } from "@/lib/analytics/track";
import type { PngOptions } from "@/lib/map/png-layout";
import { PngButton } from "./PngButton";
import type { ExportStatus } from "./useExportActions";

/** What the bar needs from a tool's export hook (useExportActions or its own). */
export type ExportBarState = {
  /** The buttons this tool offers (shown in EXPORT_ORDER). */
  actions: readonly ExportAction[];
  /** Map PNG passes the options picked in its popover. */
  run: (action: ExportAction, png?: PngOptions) => void;
  status: ExportStatus;
  /** Action running or last run (data-kind, for tests). */
  kind: ExportAction | null;
};

/** Every export / share button a tool can show. */
export type ExportAction =
  | "xlsx"
  | "csv"
  | "copy"
  | "comma"
  | "lines"
  | "copy-result"
  | "google-ads"
  | "meta-ads"
  | "kml"
  | "geojson"
  | "png"
  | "share";

/** One order on every tool: files, copies, ad lists, map files, picture, link. */
export const EXPORT_ORDER: readonly ExportAction[] = [
  "xlsx",
  "csv",
  "copy",
  "comma",
  "lines",
  "copy-result",
  "google-ads",
  "meta-ads",
  "kml",
  "geojson",
  "png",
  "share",
];

const BUTTONS: Record<
  ExportAction,
  { label: string; icon: IconName; title?: string }
> = {
  xlsx: { label: "Excel (.xlsx)", icon: "excel" },
  csv: { label: "CSV", icon: "csv" },
  copy: { label: "Copy table", icon: "copy" },
  comma: { label: "Copy, comma", icon: "copy" },
  lines: { label: "Copy, lines", icon: "list" },
  "copy-result": { label: "Copy result", icon: "copy" },
  "google-ads": {
    label: "Copy for Google Ads",
    icon: "ads",
    title:
      "One “ZIP, State” per line for Google Ads › Locations › Add locations in bulk. No PO Box ZIPs.",
  },
  "meta-ads": {
    label: "Copy for Meta Ads",
    icon: "ads",
    title:
      "One ZIP per line for Meta Ads Manager (country: United States). No PO Box ZIPs.",
  },
  kml: { label: "KML", icon: "kml" },
  geojson: { label: "GeoJSON", icon: "geojson" },
  png: { label: "Map PNG", icon: "image" },
  share: { label: "Share link", icon: "share" },
};

type Props = {
  exports: ExportBarState;
  /** Group name for screen readers, e.g. "Export these ZIP codes". */
  label: string;
  /** Other button texts, e.g. { copy: "Copy ZIPs" }. */
  labels?: Partial<Record<ExportAction, string>>;
  /** Short lines above the buttons. */
  notes?: ReactNode;
};

/** Analytics for one click: which tool and which button / picture size only. */
function trackExport(box: Element | null, a: ExportAction, png?: PngOptions) {
  const tool = toolOf(box);
  if (!tool) return;
  if (a === "share") track("share_link", { tool });
  else if (a === "png")
    track("png_download", { tool, size: png?.size ?? "screen" });
  else track("export", { tool, format: a });
}

/**
 * The export / share bar of every tool: same look and order everywhere, Excel
 * in amber. data-status / data-kind tell tests when a file is being made.
 */
export function ExportBar({ exports, label, labels, notes }: Props) {
  const { actions, status, kind } = exports;
  const box = useRef<HTMLDivElement>(null);
  const run = (a: ExportAction, png?: PngOptions) => {
    trackExport(box.current, a, png);
    exports.run(a, png);
  };
  const busy = status === "working";
  const shown = EXPORT_ORDER.filter((a) => actions.includes(a));
  return (
    <div
      ref={box}
      className="exports-box"
      data-status={status}
      data-kind={kind ?? ""}
    >
      {notes}
      <div className="exports" role="group" aria-label={label} aria-busy={busy}>
        {shown.map((a) =>
          a === "png" ? (
            <PngButton
              key={a}
              label={labels?.png ?? BUTTONS.png.label}
              disabled={busy}
              onDownload={(opts) => run("png", opts)}
            />
          ) : (
            <button
              key={a}
              type="button"
              className={a === "xlsx" ? "btn btn-amber" : "btn"}
              title={BUTTONS[a].title}
              disabled={busy && a !== "share"}
              data-export={a}
              onClick={() => run(a)}
            >
              <Icon name={BUTTONS[a].icon} size={16} />
              {labels?.[a] ?? BUTTONS[a].label}
            </button>
          ),
        )}
      </div>
    </div>
  );
}
