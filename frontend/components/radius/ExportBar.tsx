"use client";

import { Icon, type IconName } from "@/components/ui/Icon";
import { GOOGLE_ADS_PASTE_LIMIT } from "@/lib/site";
import { formatCount } from "@/lib/search/totals";
import type { ExportKind, ExportStatus } from "./useExports";

type Props = {
  /** Which tab the file exports use ("Area ZIPs" / "PO Box & unique"). */
  tabLabel: string;
  kind: ExportKind | null;
  status: ExportStatus;
  /** Next Google Ads paste batch (0-based) and how many there are. */
  googleBatch: { next: number; total: number };
  onExport: (kind: ExportKind) => void;
  onShare: () => void;
};

const BUTTONS: {
  kind: ExportKind;
  label: string;
  icon: IconName;
  title?: string;
}[] = [
  { kind: "xlsx", label: "Excel (.xlsx)", icon: "excel" },
  { kind: "csv", label: "CSV", icon: "csv" },
  { kind: "comma", label: "Copy, comma", icon: "copy" },
  { kind: "lines", label: "Copy, lines", icon: "list" },
  {
    kind: "google-ads",
    label: "Copy for Google Ads",
    icon: "ads",
    title:
      "One “ZIP, State” per line for Google Ads › Locations › Add locations in bulk. No PO Box ZIPs.",
  },
  {
    kind: "meta-ads",
    label: "Copy for Meta Ads",
    icon: "ads",
    title:
      "One ZIP per line for Meta Ads Manager (country: United States). No PO Box ZIPs.",
  },
  { kind: "kml", label: "KML", icon: "kml" },
  { kind: "geojson", label: "GeoJSON", icon: "geojson" },
  { kind: "png", label: "Map PNG", icon: "image" },
];

/**
 * Export and share buttons under the results. data-status / data-kind tell
 * tests (and screen readers via aria-busy) when a file is being made.
 */
export function ExportBar({
  tabLabel,
  kind,
  status,
  googleBatch,
  onExport,
  onShare,
}: Props) {
  const busy = status === "working";
  const batched = googleBatch.total > 1;
  // Above the Google Ads paste limit the button copies one batch per click.
  const label = (b: (typeof BUTTONS)[number]) =>
    b.kind === "google-ads" && batched
      ? `Copy batch ${googleBatch.next + 1} of ${googleBatch.total}`
      : b.label;
  return (
    <div className="exports-box" data-status={status} data-kind={kind ?? ""}>
      <p className="exports-note">
        Exports: {tabLabel}, without removed ZIPs. Ad lists never include PO Box
        ZIPs.
      </p>
      {batched ? (
        <p className="exports-note" data-ads-batches={googleBatch.total}>
          Google Ads takes {formatCount(GOOGLE_ADS_PASTE_LIMIT)} ZIPs per paste,
          so they are copied in {googleBatch.total} batches: copy, paste, then
          copy the next batch.
        </p>
      ) : null}
      <div
        className="exports"
        role="group"
        aria-label="Export these ZIP codes"
        aria-busy={busy}
      >
        {BUTTONS.map((b) => (
          <button
            key={b.kind}
            type="button"
            className={b.kind === "xlsx" ? "btn btn-amber" : "btn"}
            title={b.title}
            disabled={busy}
            data-export={b.kind}
            onClick={() => onExport(b.kind)}
          >
            <Icon name={b.icon} size={16} />
            {label(b)}
          </button>
        ))}
        <button
          type="button"
          className="btn"
          onClick={onShare}
          data-export="share"
        >
          <Icon name="share" size={16} />
          Share link
        </button>
      </div>
    </div>
  );
}
