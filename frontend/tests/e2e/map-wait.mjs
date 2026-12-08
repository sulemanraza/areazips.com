// Map waits shared by the e2e suites. No side effects (no browser launch), so
// suites with their own browser (zipmap.mjs) can import it too. Not a suite.

/**
 * Equal reads in a row (300 ms apart) before a map counts as still: 600 ms,
 * longer than the refit after a layout change (whenSizeSettles waits up to
 * 400 ms), so a test never reads the camera between a resize and its refit.
 */
const SETTLED_READS = 2;

/** Zoom difference allowed when the street map takes over the SVG map's camera. */
export const CAMERA_ZOOM_TOLERANCE = 0.05;

/**
 * Wait until a map's camera (visible box, zoom, size) and the page scroll have
 * not changed for 600 ms. The SVG map moves frame by frame with no "idle"
 * event, so this is how a test knows a fit / zoom animation has ended.
 */
export async function settled(p, sel) {
  let last = "";
  let same = 0;
  for (let i = 0; i < 40; i++) {
    const now = await p.evaluate((s) => {
      const e = document.querySelector(s);
      const r = e.getBoundingClientRect();
      return `${e.dataset.bbox}|${e.dataset.zoom}|${r.width}x${r.height}|${scrollY}`;
    }, sel);
    same = now === last ? same + 1 : 0;
    if (same >= SETTLED_READS) return;
    last = now;
    await p.waitForTimeout(300);
  }
}

/** Open the street map and wait for it. */
export async function streetOn(p) {
  await p.click("button[data-street]");
  await p.waitForSelector('.street-map[data-status="ready"]', {
    timeout: 30000,
  });
  await p.waitForSelector(".street-map[data-zoom]");
}

/**
 * Open the street map from the SVG map and check it starts at the same zoom.
 * Both zooms are read only when the map is idle: the SVG map after its last
 * animation frame, the street map after MapLibre's moveend (data-zoom).
 * `check` is the calling suite's PASS / FAIL printer.
 */
export async function checkSameCamera(p, check) {
  await settled(p, ".zmap");
  const svgZoom = Number(await p.getAttribute(".zmap", "data-zoom"));
  await streetOn(p);
  await settled(p, ".street-map");
  const stZoom = Number(await p.getAttribute(".street-map", "data-zoom"));
  check(
    "street map opens at the same camera",
    Math.abs(stZoom - svgZoom) <= CAMERA_ZOOM_TOLERANCE,
    `${svgZoom} → ${stZoom}`,
  );
}
