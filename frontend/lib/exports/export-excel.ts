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

function cell(value: string | number, index: number): Cell {
  // Column 0 is the ZIP: always a text cell, so 01001 stays 01001.
  if (index === 0) return { type: String, value: String(value), format: "@" };
  if (typeof value === "number") return { type: Number, value };
  return { type: String, value: String(safeCell(value)) };
}

/**
 * Two sheets: "ZIP codes" (header + one row per ZIP, ZIP column as text,
 * frozen header) and "About" (what was searched, sources, ZCTA note).
 */
export function excelSheets(
  rows: readonly ExportRow[],
  ctx: ExportContext,
  date: Date,
): Sheet<Blob>[] {
  const header: Cell[] = exportHeader(ctx.unit).map((value) => ({
    value,
    fontWeight: "bold",
  }));
  const body = rows.map((r) => exportCells(r).map(cell));
  const notes = exportNotes(ctx, date).map((line) => [
    { type: String, value: line } as Cell,
  ]);
  return [
    {
      sheet: "ZIP codes",
      data: [header, ...body],
      columns: COLUMN_WIDTHS.map((width) => ({ width })),
      stickyRowsCount: 1,
    },
    { sheet: "About", data: notes, columns: [{ width: 100 }] },
  ];
}

/** Build the .xlsx file (loads the writer on first use). */
export async function makeExcelBlob(
  rows: readonly ExportRow[],
  ctx: ExportContext,
  date = new Date(),
): Promise<Blob> {
  const { default: writeExcelFile } =
    await import("write-excel-file/universal");
  return writeExcelFile(excelSheets(rows, ctx, date)).toBlob();
}
