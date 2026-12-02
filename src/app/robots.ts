import type { MetadataRoute } from "next";
import { BRAND } from "@/lib/constants";

export default function robots(): MetadataRoute.Robots {
  const disallowed = ["/app/", "/api/", "/saved"];

  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: disallowed,
      },
      {
        userAgent: ["Googlebot", "Googlebot-Image", "Bingbot"],
        allow: "/",
        disallow: disallowed,
      },
    ],
    sitemap: `${BRAND.siteUrl}/sitemap.xml`,
  };
}
