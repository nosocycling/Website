import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { SiteHeader, SiteFooter } from "@/components/SiteHeader";
import { HideOnHome } from "@/components/HideOnHome";
import { AdobeFonts } from "@/components/AdobeFonts";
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
        {/* pencil look for the hand-drawn button outlines (.btn-hand in globals.css): wobbly line, grainy stroke */}
        <svg aria-hidden width="0" height="0" className="absolute">
          <filter id="pencil" x="-5%" y="-20%" width="110%" height="140%">
            <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="7" result="wobble" />
            <feDisplacementMap in="SourceGraphic" in2="wobble" scale="3.5" xChannelSelector="R" yChannelSelector="G" result="line" />
            <feTurbulence type="fractalNoise" baseFrequency="1.1" numOctaves="1" seed="2" result="grain" />
            <feColorMatrix in="grain" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -2.2 0 0 0 1.9" result="grainA" />
            <feComposite in="line" in2="grainA" operator="in" />
          </filter>
        </svg>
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
