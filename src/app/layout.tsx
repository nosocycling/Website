import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { SiteHeader, SiteFooter } from "@/components/SiteHeader";
import { OrderWindowBanner } from "@/components/OrderWindowBanner";
import { HideOnHome } from "@/components/HideOnHome";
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

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="de" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <HideOnHome>
          <OrderWindowBanner />
          <SiteHeader />
        </HideOnHome>
        <main className="flex-1">{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}
