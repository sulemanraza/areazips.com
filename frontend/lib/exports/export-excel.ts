/**
 * Excel (.xlsx) export. The sheet layout is plain data (tested); the writer
 * library (write-excel-file, ~25 KB gzip with its zip helper) is loaded only
 * when the user clicks the button.
 */

import type { Cell, Sheet } from "write-excel-file/universal";
import {
  exportCells,
  exportHeader,
  exportNotes,
  type ExportContext,
  type ExportRow,
} from "./export-rows";
import { safeCell } from "./export-text";

/** Column widths in characters, in header order. */
const COLUMN_WIDTHS = [10, 16, 22, 7, 22, 12, 13, 18, 24];

/** Column 0 (the ZIP) is always text, so 01001 stays 01001. */
const ZIP_COLUMN = [0];

function cell(value: string | number, text: boolean): Cell {
  if (text) return { type: String, value: String(value), format: "@" };
  if (typeof value === "number") return { type: Number, value };
  return { type: String, value: String(safeCell(value)) };
}

/** Any table for Excel: header, rows (first column = ZIP), notes for the "About" sheet. */
export type ExcelTable = {
  header: readonly string[];
  rows: readonly (readonly (string | number)[])[];
  notes: readonly string[];
  /** Column widths in characters, in header order. */
  widths: readonly number[];
  /** Columns stored as text (codes with leading zeros: ZIP, FIPS). Default: [0]. */
  textColumns?: readonly number[];
};

/**
 * Two sheets: "ZIP codes" (header + one row per ZIP, ZIP column as text,
 * frozen header) and "About" (sources, ZCTA note, what was exported).
 */
export function tableSheets(t: ExcelTable): Sheet<Blob>[] {
  const header: Cell[] = t.header.map((value) => ({
    value,
    fontWeight: "bold",
  }));
  const text = new Set(t.textColumns ?? ZIP_COLUMN);
  const body = t.rows.map((r) => r.map((v, i) => cell(v, text.has(i))));
  const notes = t.notes.map((line) => [{ type: String, value: line } as Cell]);
  return [
    {
      sheet: "ZIP codes",
      data: [header, ...body],
      columns: t.widths.map((width) => ({ width })),
      stickyRowsCount: 1,
    },
    { sheet: "About", data: notes, columns: [{ width: 100 }] },
  ];
}

/** The radius results as sheets (see tableSheets). */
export function excelSheets(
  rows: readonly ExportRow[],
  ctx: ExportContext,
  date: Date,
): Sheet<Blob>[] {
  return tableSheets({
    header: exportHeader(ctx.unit),
    rows: rows.map(exportCells),
    notes: exportNotes(ctx, date),
    widths: COLUMN_WIDTHS,
  });
}

/** Build an .xlsx file from sheets (loads the writer on first use). */
export async function sheetsToBlob(sheets: Sheet<Blob>[]): Promise<Blob> {
  const { default: writeExcelFile } =
    await import("write-excel-file/universal");
  return writeExcelFile(sheets).toBlob();
}

/** Build the radius .xlsx file (loads the writer on first use). */
export async function makeExcelBlob(
  rows: readonly ExportRow[],
  ctx: ExportContext,
  date = new Date(),
): Promise<Blob> {
  return sheetsToBlob(excelSheets(rows, ctx, date));
}
