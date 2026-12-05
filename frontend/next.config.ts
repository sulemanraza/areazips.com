import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Fully static site for Cloudflare: `next build` writes plain files to out/.
  output: "export",
  // /about → /about/ (matches canonical URLs and Cloudflare static hosting).
  trailingSlash: true,
  // No image server in a static export.
  images: { unoptimized: true },
  // Cache Components, Partial Prefetching and agentFeedback were removed:
  // the first two do not work with output "export", the last is not wanted.
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
