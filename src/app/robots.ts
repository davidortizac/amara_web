import type { MetadataRoute } from "next";
import { SITE_URL } from "@/content/business";

export default function robots(): MetadataRoute.Robots {
  const base = SITE_URL;
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/mis-reservas"] },
    sitemap: `${base}/sitemap.xml`,
  };
}
