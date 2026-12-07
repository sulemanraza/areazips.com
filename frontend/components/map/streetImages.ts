// Street map icons drawn to match the SVG map: PO Box squares and center
// pins (split from streetLayers.ts, pure move).
import type { Map as MapLibreMap } from "maplibre-gl";
import { PIN_PATH, PO_HALF_PX } from "@/lib/map/map-style";
import { drawIcon, ICON_RATIO } from "./streetDraw";
import type { Palette } from "./streetLayers";
import { lineMarkerImages } from "./streetLines";

/** Edge of the selected PO Box square (px), like the SVG map. */
const SELECTED_PO_LINE = 3;

/** PO Box square (SVG: rect, 1.5 px white edge; selected: wider yellow edge). */
function square(fill: string, edge: string, line = 1.5): ImageData {
  const size = 2 * PO_HALF_PX + 2 * line;
  return drawIcon(size, size, (ctx) => {
    ctx.fillStyle = fill;
    ctx.strokeStyle = edge;
    ctx.lineWidth = line;
    ctx.fillRect(line, line, 2 * PO_HALF_PX, 2 * PO_HALF_PX);
    ctx.strokeRect(line, line, 2 * PO_HALF_PX, 2 * PO_HALF_PX);
  });
}

/** Center pin (same path and circles as the SVG pin), tip at the bottom middle. */
function pin(color: string, dot: string): ImageData {
  return drawIcon(24, 34, (ctx) => {
    ctx.translate(12, 32);
    ctx.fillStyle = "#fff";
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    const body = new Path2D(PIN_PATH);
    ctx.fill(body);
    ctx.stroke(body);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(0, -20, 6.5, 0, 2 * Math.PI);
    ctx.fill();
    ctx.fillStyle = dot;
    ctx.beginPath();
    ctx.arc(0, -20, 3.5, 0, 2 * Math.PI);
    ctx.fill();
  });
}

/** Every icon of the overlay: PO squares, pins per paint, line markers. */
export function addImages(map: MapLibreMap, pal: Palette) {
  const opts = { pixelRatio: ICON_RATIO };
  map.addImage("az-po", square(pal.pobox, pal.halo), opts);
  map.addImage("az-po-off", square(pal.excluded, pal.zipLine), opts);
  map.addImage(
    "az-po-sel",
    square(pal.pobox, pal.selected, SELECTED_PO_LINE),
    opts,
  );
  // Pin per paint token ("az-pin-k3"); "az-pin-" = brand color.
  map.addImage("az-pin-", pin(pal.brand, pal.pinDot), opts);
  for (const [token, color] of pal.paints) {
    map.addImage(`az-pin-${token}`, pin(color, pal.pinDot), opts);
  }
  lineMarkerImages(map, pal);
}
