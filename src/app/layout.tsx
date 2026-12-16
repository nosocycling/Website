import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { SiteHeader, SiteFooter } from "@/components/SiteHeader";
import { HideOnHome } from "@/components/HideOnHome";
import { AdobeFonts } from "@/components/AdobeFonts";
import { ScrollMemory } from "@/components/ScrollToHash";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: { default: "NOSO Cycling", template: "%s · NOSO Cycling" },
  // PLATZHALTER: echte Beschreibung eintragen
  description: "NOSO Cycling: Community-Brand. Kit nur für Leute, die mitfahren.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover", // lets the fixed header run under the notch (safe-area padding in SiteHeader)
  themeColor: "#ffffff",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="de" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <head>
        <link rel="preconnect" href="https://use.typekit.net" crossOrigin="anonymous" />
      </head>
      <body className="flex min-h-full flex-col">
        <AdobeFonts />
        <ScrollMemory />
        <SiteHeader />
        {/* the header is fixed: every page but the homepage (whose hero runs under it) starts below it */}
        <HideOnHome>
          <div aria-hidden className="h-[calc(var(--header-h)+env(safe-area-inset-top))] shrink-0" />
        </HideOnHome>
        <main className="flex-1">{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}
