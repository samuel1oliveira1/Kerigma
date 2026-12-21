import type { Metadata, Viewport } from "next";
import { Cinzel, Inter } from "next/font/google";
import "./globals.css";
import { ProvedorSessao } from "@/lib/sessao";
import { FundoGloria } from "@/components/FundoGloria";
import { NavInferior } from "@/components/NavInferior";
import { RegistrarSW } from "@/components/RegistrarSW";

const cinzel = Cinzel({ subsets: ["latin"], weight: ["600", "700"], variable: "--font-cinzel", display: "swap" });
const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });

export const metadata: Metadata = {
  title: { default: "Kerigma", template: "%s · Kerigma" },
  description: "Prepare sermões e aulas de EBD com a estrutura da Homilética.",
  applicationName: "Kerigma",
  appleWebApp: { capable: true, title: "Kerigma", statusBarStyle: "black-translucent" },
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: "/icons/apple-touch-icon.png",
  },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: "#070E2A",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={`${cinzel.variable} ${inter.variable}`}>
      <body>
        <FundoGloria />
        <ProvedorSessao>
          {children}
          <NavInferior />
        </ProvedorSessao>
        <RegistrarSW />
      </body>
    </html>
  );
}
