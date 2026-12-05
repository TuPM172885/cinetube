import type { MetadataRoute } from "next";

/** Lets phones "add to home screen" and open CineTube full-screen. No service worker: videos stream from YouTube. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "CineTube — Xem phim hợp pháp từ YouTube",
    short_name: "CineTube",
    description: "Phim tổng hợp từ YouTube, xem liền mạch theo mùa và tập.",
    lang: "vi",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "any",
    background_color: "#0e0f13",
    theme_color: "#0e0f13",
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
      { src: "/apple-icon", sizes: "180x180", type: "image/png" },
    ],
  };
}
