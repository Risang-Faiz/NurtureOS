import type { Metadata, Viewport } from "next";
import { Instrument_Sans, Instrument_Serif } from "next/font/google";
import { ARRIVAL_SCRIPT } from "@/lib/arrival-script";
import { SITE_NAME, siteUrl } from "@/lib/site-url";
import "./globals.css";

const sans = Instrument_Sans({
  variable: "--font-instrument-sans",
  subsets: ["latin"],
  display: "swap",
});

const serif = Instrument_Serif({
  variable: "--font-instrument-serif",
  subsets: ["latin"],
  weight: "400",
  style: ["italic", "normal"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: siteUrl(),
  title: { default: SITE_NAME, template: `%s · ${SITE_NAME}` },
  description: "A portfolio that lives on a hill — one day, from morning to sunset.",
  openGraph: { siteName: SITE_NAME, type: "website", locale: "en" },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  themeColor: "#3566d6",
};

/**
 * Root: fonts + global CSS, and the few inline lines that close the arrival
 * clouds before the first paint (lib/arrival-script.ts). They put an attribute
 * on <html> before React starts, hence suppressHydrationWarning.
 * The hill world lives in (site)/layout.tsx; /admin has its own calm layout.
 */
export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${sans.variable} ${serif.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: ARRIVAL_SCRIPT }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
