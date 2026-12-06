import type { MetadataRoute } from "next";

/**
 * Lets phones install CineTube ("add to home screen") and open it full-screen. The service worker
 * (public/sw.js) only handles push and an offline page: videos always stream from YouTube.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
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
    categories: ["entertainment"],
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
      { src: "/pwa-icon/192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/pwa-icon/512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/pwa-icon/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
      { src: "/apple-icon", sizes: "180x180", type: "image/png" },
    ],
    // Long-press the home-screen icon (Android) for these.
    shortcuts: [
      { name: "Tập mới", short_name: "Tập mới", url: "/?format=new#tat-ca" },
      { name: "Xem tiếp", short_name: "Xem tiếp", url: "/me/history" },
      { name: "Bộ đang theo dõi", short_name: "Theo dõi", url: "/me/following" },
    ],
  };
}
