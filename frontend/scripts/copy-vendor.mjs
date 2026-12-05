// Copies the MapLibre web worker into public/js/vendor/ before dev and build.
//
// MapLibre 6 runs its tile work in a separate worker file. A bundler does not
// copy that file, so the street map would fail to start. We serve our own copy
// (same origin, no CDN) and point MapLibre at it with setWorkerUrl()
// (see components/map/StreetMap.tsx). The file name has the version in it,
// so a new MapLibre version never uses an old cached worker.
//
// Runs automatically through package.json "predev" and "prebuild".

import { copyFile, mkdir, readFile, readdir, rm } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const ROOT = new URL("../", import.meta.url);
const VENDOR = fileURLToPath(new URL("public/js/vendor/", ROOT));
const PKG = new URL("node_modules/maplibre-gl/", ROOT);

const { version } = JSON.parse(
  await readFile(new URL("package.json", PKG), "utf8"),
);
const target = `maplibre-gl-worker-${version}.mjs`;

await mkdir(VENDOR, { recursive: true });
for (const name of await readdir(VENDOR)) {
  if (name.startsWith("maplibre-gl-worker-") && name !== target) {
    await rm(VENDOR + name);
  }
}
await copyFile(
  fileURLToPath(new URL("dist/maplibre-gl-worker.mjs", PKG)),
  VENDOR + target,
);
console.log(`copy-vendor: public/js/vendor/${target}`);
