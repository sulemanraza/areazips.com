"use client";

import { Icon, type IconName } from "@/components/ui/Icon";
import type { TableExportKind, TableExports } from "./useTableExports";

const BUTTONS: { kind: TableExportKind; icon: IconName }[] = [
  { kind: "xlsx", icon: "excel" },
  { kind: "csv", icon: "csv" },
  { kind: "copy", icon: "copy" },
];
const LABELS: Record<TableExportKind, string> = {
  xlsx: "Excel (.xlsx)",
  csv: "CSV",
  copy: "Copy table",
};

type Props = {
  exports: TableExports;
  /** Group name for screen readers, e.g. "Download the ZIP codes in view". */
  label: string;
  /** Other copy button text, e.g. "Copy ZIPs". */
  copyLabel?: string;
  /** One short line above the buttons. */
  note?: string;
};

/** Excel (amber) / CSV / copy buttons under a result table. data-status for tests. */
export function TableExportBar({ exports, label, copyLabel, note }: Props) {
  const busy = exports.status === "working";
  return (
    <div
      className="exports-box"
      data-status={exports.status}
      data-kind={exports.kind ?? ""}
    >
      {note ? <p className="exports-note">{note}</p> : null}
      <div className="exports" role="group" aria-label={label} aria-busy={busy}>
        {BUTTONS.map((b) => (
          <button
            key={b.kind}
            type="button"
            className={b.kind === "xlsx" ? "btn btn-amber" : "btn"}
            disabled={busy}
            data-export={b.kind}
            onClick={() => exports.run(b.kind)}
          >
            <Icon name={b.icon} size={16} />
            {b.kind === "copy" && copyLabel ? copyLabel : LABELS[b.kind]}
          </button>
        ))}
      </div>
    </div>
  );
}
