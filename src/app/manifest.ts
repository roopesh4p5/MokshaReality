import type { MetadataRoute } from "next";
import { BRAND } from "@/lib/constants";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${BRAND.name} — Bengaluru Luxury Real Estate`,
    short_name: BRAND.name,
    description:
      "Discover upcoming, pre-launch, and ready luxury properties in Bengaluru with Neelima Gupta.",
    start_url: "/",
    display: "standalone",
    background_color: "#FAF8F5",
    theme_color: "#121216",
    icons: [
      {
        src: "/images/hero-luxury-residence.jpg",
        sizes: "192x192",
        type: "image/jpeg",
      },
    ],
  };
}
