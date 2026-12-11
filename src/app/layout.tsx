import type { Metadata, Viewport } from "next";
import { Inter, Instrument_Serif, JetBrains_Mono } from "next/font/google";
import { Suspense } from "react";
import { BottomTabs } from "@/components/layout/bottom-tabs";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { siteName, siteTagline, siteUrl } from "@/lib/site";
import "@/styles/globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
const instrumentSerif = Instrument_Serif({ variable: "--font-instrument-serif", subsets: ["latin"], weight: "400", style: ["normal", "italic"] });
const jetbrainsMono = JetBrains_Mono({ variable: "--font-jetbrains-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  applicationName: siteName,
  title: { default: siteName, template: `%s | ${siteName}` },
  description: siteTagline,
  appleWebApp: { capable: true, title: siteName, statusBarStyle: "black-translucent" },
  openGraph: { siteName, type: "website", title: siteName, description: siteTagline },
  twitter: { card: "summary_large_image", title: siteName, description: siteTagline },
};

export const viewport: Viewport = {
  themeColor: "#0b2316",
  colorScheme: "dark",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      data-theme="blueprint"
      className={`${inter.variable} ${instrumentSerif.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col" suppressHydrationWarning>
        <SiteHeader />
        <main className="mx-auto w-[min(1180px,100%-2rem)] flex-1 py-6 sm:py-10">{children}</main>
        <SiteFooter />
        <Suspense fallback={null}>
          <BottomTabs />
        </Suspense>
      </body>
    </html>
  );
}
