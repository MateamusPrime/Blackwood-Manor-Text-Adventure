import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Static export: the game runs entirely in the browser, so the build is
  // plain files in out/ that Cloudflare serves as assets (see wrangler.jsonc).
  output: 'export',
};

export default nextConfig;
