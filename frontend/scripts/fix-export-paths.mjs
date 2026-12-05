// Workaround for a Next.js 16.5 static-export bug on Windows.
//
// The router prefetches files like  out/zip-code-map/__next.zip-code-map.__PAGE__.txt
// but on Windows `next build` writes   out/zip-code-map/__next.zip-code-map/__PAGE__.txt
// (a backslash in the segment path becomes a folder). This script moves such
// files to the expected flat name. On Linux/macOS there is nothing to fix,
// so it does nothing. Remove it once Next.js fixes the bug.
//
// Runs automatically after `npm run build` (package.json "postbuild").

import { readdir, rename, rm, stat } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const OUT_DIR = fileURLToPath(new URL("../out/", import.meta.url));
const PREFIX = "__next.";

/** All files below `dir`, as paths relative to it (forward slashes). */
async function listFiles(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const nested = await Promise.all(
    entries.map(async (entry) => {
      if (!entry.isDirectory()) return [entry.name];
      const children = await listFiles(join(dir, entry.name));
      return children.map((child) => `${entry.name}/${child}`);
    }),
  );
  return nested.flat();
}

/** Flatten one wrongly nested "__next.*" folder into its parent. */
async function flattenFolder(parent, folderName) {
  const folder = join(parent, folderName);
  for (const file of await listFiles(folder)) {
    const flatName = `${folderName}.${file.replaceAll("/", ".")}`;
    await rename(join(folder, file), join(parent, flatName));
  }
  await rm(folder, { recursive: true });
  return 1;
}

/** Walk the export and fix every "__next.*" folder. Returns how many were fixed. */
async function fixTree(dir) {
  let fixed = 0;
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    fixed += entry.name.startsWith(PREFIX)
      ? await flattenFolder(dir, entry.name)
      : await fixTree(join(dir, entry.name));
  }
  return fixed;
}

const exists = await stat(OUT_DIR).catch(() => null);
if (exists?.isDirectory()) {
  const fixed = await fixTree(OUT_DIR);
  if (fixed > 0)
    console.log(`fix-export-paths: flattened ${fixed} folder(s) in out/`);
}
