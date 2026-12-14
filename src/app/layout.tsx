import type { Metadata, Viewport } from "next";
import { Instrument_Sans, Instrument_Serif } from "next/font/google";
import { NIGHT_CRT_SEEN_SCRIPT } from "@/effects/night-crt-seen";
import { experiments } from "@/lib/experiments";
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

/** Root: fonts + global CSS only. The hill world lives in (site)/layout.tsx; /admin has its own calm layout. */
export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // suppressHydrationWarning: experiment nightCrt's head script may add data-crt-seen before React loads.
    <html lang="en" className={`${sans.variable} ${serif.variable}`} suppressHydrationWarning={experiments.nightCrt}>
      {experiments.nightCrt && (
        <head>
          <script dangerouslySetInnerHTML={{ __html: NIGHT_CRT_SEEN_SCRIPT }} />
        </head>
      )}
      <body>{children}</body>
    </html>
  );
}
