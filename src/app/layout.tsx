import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Jost } from "next/font/google";
import { ChatWidget } from "@/components/chat/ChatWidget";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { BUSINESS } from "@/content/business";
import "./globals.css";

const cormorant = Cormorant_Garamond({
  variable: "--font-cormorant",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
  style: ["normal", "italic"],
  display: "swap",
});

const jost = Jost({
  variable: "--font-jost",
  subsets: ["latin"],
  weight: ["300", "400", "500"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"),
  title: {
    default: "AMARA Spa · Conecta tu interior",
    template: "%s · AMARA Spa",
  },
  description: BUSINESS.description,
  keywords: ["spa", "masajes", "masaje en pareja", "limpieza facial", "sueroterapia", "bienestar", "Colombia"],
  openGraph: {
    type: "website",
    locale: "es_CO",
    siteName: "AMARA Spa",
    title: "AMARA Spa · Conecta tu interior",
    description: BUSINESS.description,
    images: [{ url: "/images/ritual-velas.jpg", width: 405, height: 630, alt: "Ritual AMARA con velas y rosas" }],
  },
};

export const viewport: Viewport = {
  themeColor: "#fbf7f3",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es-CO" className={`${cormorant.variable} ${jost.variable}`}>
      <body className="min-h-dvh overflow-x-hidden">
        <a href="#contenido" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-full focus:bg-cream focus:px-4 focus:py-2">
          Saltar al contenido
        </a>
        <Header />
        <main id="contenido">{children}</main>
        <Footer />
        <ChatWidget />
      </body>
    </html>
  );
}
