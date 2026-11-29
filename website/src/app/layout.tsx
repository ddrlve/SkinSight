import type { Metadata, Viewport } from "next";
import { Instrument_Serif, Manrope } from "next/font/google";
import type { ReactNode } from "react";
import { Shell } from "@/components/Shell";
import { LanguageProvider } from "@/lib/i18n";
import { SmoothScroll, ThemeProvider, themeScript } from "@/lib/motion";
import "./globals.css";

const sans = Manrope({ subsets: ["latin"], variable: "--font-sans", display: "swap" });
const serif = Instrument_Serif({ subsets: ["latin"], weight: "400", style: "italic", variable: "--font-serif", display: "swap" });

export const metadata: Metadata = {
  title: "SkinSight",
  description: "Foto satu area wajah, lihat masalah kulit yang paling terlihat. Diproses di perangkatmu.",
  icons: { icon: "/mochi-icon.svg" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f4f7fc" },
    { media: "(prefers-color-scheme: dark)", color: "#0d0f16" },
  ],
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="id" className={`${sans.variable} ${serif.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <ThemeProvider>
          <LanguageProvider>
            <SmoothScroll />
            <Shell>{children}</Shell>
          </LanguageProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
