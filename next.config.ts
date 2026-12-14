import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Hide the Next.js dev indicator badge (bottom-left) so the demo
  // looks like the real site. Real errors still surface in the console.
  devIndicators: false,
  experimental: {
    agentFeedback: true,
  },
  // cacheComponents/partialPrefetching were on from the template; they
  // only produced instant-navigation console errors on client-guarded
  // pages, so they are off for this project.
  reactCompiler: true,
};

export default nextConfig;
