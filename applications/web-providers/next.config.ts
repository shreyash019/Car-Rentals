import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  basePath: "/providers",
  // Dev only: lets other devices on the same Wi-Fi use the dev server.
  allowedDevOrigins: process.env.DEV_ORIGINS?.split(",") ?? [],
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    optimizePackageImports: ["@car-rentals/ui"],
    serverActions: {
      allowedOrigins: (process.env.PUBLIC_ORIGINS ?? "localhost:3001").split(
        ",",
      ),
    },
  },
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
