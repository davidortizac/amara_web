import type { NextConfig } from "next";
import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";

const isDev = process.env.NODE_ENV === "development";

/**
 * Política de seguridad de contenido. Next.js inyecta scripts en línea para la
 * hidratación, por eso script-src necesita 'unsafe-inline'. Turnstile se carga
 * desde challenges.cloudflare.com y el medidor de visitas (Web Analytics) desde
 * static.cloudflareinsights.com, que reporta a cloudflareinsights.com.
 */
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' https://challenges.cloudflare.com https://static.cloudflareinsights.com${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  `connect-src 'self' https://cloudflareinsights.com${isDev ? " ws:" : ""}`,
  "frame-src https://challenges.cloudflare.com",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
  // HTTPS se fuerza con HSTS y con "Always Use HTTPS" de Cloudflare.
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Las fotos ya están optimizadas (JPG < 150 KB); se sirven tal cual desde los
  // assets de Cloudflare, sin costo de transformación de imágenes.
  images: { unoptimized: true },
  // Una sola dirección canónica: www lleva al dominio principal.
  async redirects() {
    return [
      {
        source: "/:path*",
        has: [{ type: "host", value: "www.amaraspa.com.co" }],
        destination: "https://amaraspa.com.co/:path*",
        permanent: true,
      },
      // Servicio retirado del catálogo: los enlaces antiguos llevan al catálogo.
      {
        source: "/servicios/masaje-relajante-aceites-esenciales",
        destination: "/servicios",
        permanent: false,
      },
    ];
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;

// Permite usar los bindings de Cloudflare (límites de solicitudes) en `next dev`.
initOpenNextCloudflareForDev();
