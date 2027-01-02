import type { MetadataRoute } from "next";
import { SITE_URL } from "@/content/business";
import { SERVICES } from "@/content/services";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = SITE_URL;
  return [
    { url: base, priority: 1 },
    { url: `${base}/servicios`, priority: 0.9 },
    { url: `${base}/cuidados`, priority: 0.8 },
    { url: `${base}/cuidados/corporal`, priority: 0.8 },
    { url: `${base}/reservar`, priority: 0.9 },
    { url: `${base}/privacidad`, priority: 0.3 },
    { url: `${base}/terminos`, priority: 0.3 },
    ...SERVICES.map((s) => ({ url: `${base}/servicios/${s.slug}`, priority: 0.8 })),
  ];
}
