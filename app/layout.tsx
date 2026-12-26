import type { Metadata, Viewport } from "next";
import { Feel } from "@/components/feel";
import "./globals.css";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { ToastProvider } from "@/components/toast";
import { CompareProvider } from "@/components/compare-tray";
import { Tracker } from "@/components/tracker";
import { SessionProvider } from "@/components/session";
import { themeInitScript } from "@/components/theme-toggle";
import { appUrl } from "@/lib/env";
import { fontVars } from "@/lib/fonts";

export const metadata: Metadata = {
  metadataBase: new URL(appUrl()),
  title: { default: "I’m a Runner · Find your fit. Own your stride.", template: "%s · I’m a Runner" },
  description: "Discover, compare and choose the right running shoes with detailed specifications, expert insights and real-time price intelligence for India.",
  applicationName: "I’m a Runner",
  openGraph: { type: "website", siteName: "I’m a Runner", locale: "en_IN" },
  twitter: { card: "summary_large_image" },
  alternates: { canonical: "/" },
  // Search Console / Bing Webmaster ownership tags (set the codes in .env; nothing is output when blank)
  verification: {
    ...(process.env.GOOGLE_SITE_VERIFICATION ? { google: process.env.GOOGLE_SITE_VERIFICATION } : {}),
    ...(process.env.BING_SITE_VERIFICATION ? { other: { "msvalidate.01": process.env.BING_SITE_VERIFICATION } } : {}),
  },
};
export const viewport: Viewport = { themeColor: [{ media: "(prefers-color-scheme: light)", color: "#fafafa" }, { media: "(prefers-color-scheme: dark)", color: "#0c0c0e" }], width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN" className={fontVars} suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: themeInitScript }} /></head>
      <body className="min-h-screen">
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[80] focus:rounded-full focus:bg-ink focus:px-4 focus:py-2 focus:text-bg">Skip to content</a>
        <SessionProvider>
        <ToastProvider>
          <CompareProvider>
            <SiteHeader />
            <main id="main">{children}</main>
            <SiteFooter />
          </CompareProvider>
        </ToastProvider>
        </SessionProvider>
        <Tracker />
        <Feel />
      </body>
    </html>
  );
}
