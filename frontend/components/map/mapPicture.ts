import type { Camera, ViewBox } from "@/lib/map/map-view";
import type { PngLegend } from "@/lib/map/png-draw";
import { readLegend } from "@/lib/map/png-legend";
import type { SvgMapHandle } from "./SvgMap";

/** What the PNG export gets from the map (see ZipMapHandle.getPicture). */
export type MapPicture = {
  svg: SVGSVGElement;
  legend: PngLegend | null;
  /** fitAll: the view with every result for a given picture shape. */
  box?: (aspect: number) => ViewBox | null;
  /** The picture is made: back to the user's view. */
  done: () => void;
};

/** Wait for React to draw a state change (two animation frames). */
const nextPaint = () =>
  new Promise<void>((done) =>
    requestAnimationFrame(() => requestAnimationFrame(() => done())),
  );

type PictureInput = {
  svgMap: SvgMapHandle | null;
  /** Street map camera when the street map is on (the SVG takes it over). */
  streetCamera: Camera | null;
  fitAll: boolean;
  /** Turns picture mode (every marker alone, every ZIP labelled) on / off. */
  setPicture: (on: boolean) => void;
  /** The map box, to read its key. */
  mapBox: HTMLElement | null;
};

/** Prepare the SVG map for a PNG and hand it over (ZipMap.getPicture). */
export async function takePicture(p: PictureInput): Promise<MapPicture | null> {
  const svgMap = p.svgMap;
  if (!svgMap) return null;
  const before = svgMap.getCamera();
  if (p.streetCamera) svgMap.setCamera(p.streetCamera);
  if (p.fitAll) {
    svgMap.fitHome(false);
    p.setPicture(true);
  }
  const done = () => {
    p.setPicture(false);
    if (p.fitAll && before) svgMap.setCamera(before);
  };
  await nextPaint();
  const svg = svgMap.getSvg();
  if (!svg) {
    done(); // no picture: never leave the map in picture mode
    return null;
  }
  return {
    svg,
    legend: readLegend(p.mapBox),
    box: p.fitAll ? svgMap.homeBox : undefined,
    done,
  };
}
