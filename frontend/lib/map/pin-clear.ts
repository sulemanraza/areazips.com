/**
 * Center pins stay readable on both maps: PO Box squares that fall under a
 * pin or its label ("Houston") are hidden while they would cover it. Screen
 * pixels; the pin's tip is at (x, y). Pure, shared by the SVG and street map.
 */

import { RING_LABEL_PX } from "./map-style";

/** Pin drawing (map-style PIN_PATH): ±11 px wide, 31 px tall above the tip. */
const PIN_HALF_W = 11;
/** Label bottom above the tip (SVG y −38 baseline; street text offset 2.9 em). */
const LABEL_TOP = 52;
/** Average width of one label character (sans, 12 px) and room around it. */
const CHAR_W = 0.62 * RING_LABEL_PX;
const PAD = 4;

export type ScreenPin = { x: number; y: number; label: string };
export type ScreenPoint = { zip: string; x: number; y: number };

/** Box [left, top, right, bottom] a pin and its label cover (px). */
export function pinClearBox(pin: ScreenPin): [number, number, number, number] {
  const half = Math.max(PIN_HALF_W, (pin.label.length * CHAR_W) / 2) + PAD;
  return [pin.x - half, pin.y - LABEL_TOP, pin.x + half, pin.y + PAD];
}

/** ZIPs of the points (PO squares, `halfPx` half size) that touch any pin's box. */
export function zipsUnderPins(
  points: readonly ScreenPoint[],
  pins: readonly ScreenPin[],
  halfPx: number,
): Set<string> {
  const under = new Set<string>();
  if (!pins.length) return under;
  const boxes = pins.map(pinClearBox);
  for (const p of points)
    if (
      boxes.some(
        ([l, t, r, b]) =>
          p.x + halfPx > l &&
          p.x - halfPx < r &&
          p.y + halfPx > t &&
          p.y - halfPx < b,
      )
    )
      under.add(p.zip);
  return under;
}
