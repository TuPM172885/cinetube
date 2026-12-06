import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "i.ytimg.com" },
      { protocol: "https", hostname: "image.tmdb.org" },
    ],
  },
  partialPrefetching: true,
  // The home page is the catalog now: old listing URLs keep working (query strings are passed through).
  async redirects() {
    return [
      { source: "/movies", destination: "/", permanent: true },
      { source: "/series", destination: "/", permanent: true },
      { source: "/genres", destination: "/", permanent: true },
    ];
  },
  async headers() {
    // The push service worker must never be served stale, and only controls this origin.
    return [
      {
        source: "/sw.js",
        headers: [
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Content-Type", value: "application/javascript; charset=utf-8" },
        ],
      },
    ];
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
