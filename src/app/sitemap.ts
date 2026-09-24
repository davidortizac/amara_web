import type { MetadataRoute } from "next";
import { SERVICES } from "@/content/services";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  return [
    { url: base, priority: 1 },
    { url: `${base}/servicios`, priority: 0.9 },
    { url: `${base}/reservar`, priority: 0.9 },
    { url: `${base}/privacidad`, priority: 0.3 },
    { url: `${base}/terminos`, priority: 0.3 },
    ...SERVICES.map((s) => ({ url: `${base}/servicios/${s.slug}`, priority: 0.8 })),
  ];
}
