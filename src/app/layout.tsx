import type { Metadata, Viewport } from "next";
import { Italiana, Poppins } from "next/font/google";
import { ChatWidget } from "@/components/chat/ChatWidget";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { PublicOnly } from "@/components/PublicOnly";
import { BUSINESS, SITE_URL } from "@/content/business";
import "./globals.css";

const italiana = Italiana({
  variable: "--font-italiana",
  subsets: ["latin"],
  weight: "400",
  display: "swap",
});

const poppins = Poppins({
  variable: "--font-poppins",
  subsets: ["latin", "latin-ext"],
  weight: ["300", "400", "500", "600"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: `Spa en ${BUSINESS.city}: faciales, masajes y moldeo · AMARA`,
    template: "%s · AMARA Spa",
  },
  description: BUSINESS.description,
  keywords: ["spa", "masajes", "masaje en pareja", "limpieza facial", "aromaterapia", "moldeo corporal", "bienestar", `spa en ${BUSINESS.city}`],
  openGraph: {
    type: "website",
    locale: "es_CO",
    siteName: "AMARA Spa",
    title: `AMARA Spa en ${BUSINESS.city} · Conecta tu interior`,
    description: BUSINESS.description,
    images: [{ url: "/images/compartir.jpg", width: 1200, height: 630, alt: "AMARA Spa, conecta tu interior" }],
  },
};

export const viewport: Viewport = {
  themeColor: "#fff9f3",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es-CO" className={`${italiana.variable} ${poppins.variable}`}>
      <body className="min-h-dvh overflow-x-hidden">
        <a href="#contenido" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-full focus:bg-cream focus:px-4 focus:py-2">
          Saltar al contenido
        </a>
        <PublicOnly>
          <Header />
        </PublicOnly>
        <main id="contenido">{children}</main>
        <PublicOnly>
          <Footer />
          <ChatWidget />
        </PublicOnly>
      </body>
    </html>
  );
}
