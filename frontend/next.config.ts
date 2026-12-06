import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Self-contained server build for the Docker image (see frontend/Dockerfile)
  output: "standalone",
  /* config options here */
  experimental: {
    agentFeedback: true,
    // Images are uploaded one per request: 5 MB file limit plus multipart overhead.
    serverActions: {
      bodySizeLimit: "6mb",
    },
  },
  cacheComponents: true,
  partialPrefetching: true,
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
