import type { NextConfig } from "next";
import { PHASE_DEVELOPMENT_SERVER } from "next/constants";

const nextConfig = (phase: string): NextConfig => ({
  // Fully static site for Cloudflare: `next build` writes plain files to out/.
  // Not in `next dev`: there, "export" makes every URL whose params are not in
  // generateStaticParams a 500 error (e.g. /zip-codes/ny/houston/), even with
  // dynamicParams = false. Without it, dev shows the 404 page like the live site.
  output: phase === PHASE_DEVELOPMENT_SERVER ? undefined : "export",
  // /about → /about/ (matches canonical URLs and Cloudflare static hosting).
  trailingSlash: true,
  // No image server in a static export.
  images: { unoptimized: true },
  // Cache Components, Partial Prefetching and agentFeedback were removed:
  // the first two do not work with output "export", the last is not wanted.
  turbopack: {
    // Drop Next.js' always-bundled polyfills: our browserslist targets have
    // them built in (lib/no-polyfills.js says which; Lighthouse "Legacy
    // JavaScript"). The key is the request inside next/dist/client/app-globals.js.
    resolveAlias: {
      "../build/polyfills/polyfill-module": "./lib/no-polyfills.js",
    },
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
});

export default nextConfig;
