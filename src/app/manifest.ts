import type { MetadataRoute } from "next";

/** Lets people put the site on their home screen. iPhones only allow reminders from there. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "ব্যাচেলর ডেরা",
    short_name: "ডেরা",
    description: "Everything about your mess, in one place.",
    lang: "bn",
    start_url: "/",
    display: "standalone",
    background_color: "#fff8ed",
    theme_color: "#ff9152",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
