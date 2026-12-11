import type { MetadataRoute } from "next";
import { siteName, siteTagline } from "@/lib/site";

// Lets phones install the site like an app ("Add to Home Screen").
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: siteName,
    short_name: siteName,
    description: siteTagline,
    start_url: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#0b2316",
    theme_color: "#0b2316",
    icons: [
      { src: "/pwa-icon/192", sizes: "192x192", type: "image/png" },
      { src: "/pwa-icon/512", sizes: "512x512", type: "image/png" },
    ],
  };
}
