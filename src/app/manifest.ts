import type { MetadataRoute } from "next";

/**
 * Web App Manifest.
 *
 * Served at /manifest.webmanifest and wired into <head> automatically by the
 * App Router. Without this the site had no installable identity: no theme
 * colour, no square icon for Android/iOS home screens, and no app name on
 * install prompts — browsers fell back to a generic screenshot tile.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Founders & Footsteps — Ghana's All-in-One Service Platform",
    short_name: "Founders & Footsteps",
    description:
      "Construction, car rentals, vehicle sales, events, travel, tech repairs, logistics, salon, graphic design, and marketplace. One trusted brand. Accra, Ghana.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#F5EBDD",
    theme_color: "#3B241A",
    orientation: "portrait",
    categories: ["business", "shopping", "travel", "logistics"],
    icons: [
      { src: "/icon.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icon.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml" },
    ],
  };
}
