import type { Metadata, Viewport } from "next";
import { Instrument_Sans, Instrument_Serif } from "next/font/google";
import { DevTimeSlider } from "@/engine/DevTimeSlider";
import { SkyEngine } from "@/engine/SkyEngine";
import { WorldCanvasLazy } from "@/effects/WorldCanvasLazy";
import { SmoothScroll } from "@/lib/motion/SmoothScroll";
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
  title: { default: "Polaris", template: "%s · Polaris" },
  description: "A portfolio that lives on a hill — one day, from morning to sunset.",
};

export const viewport: Viewport = {
  themeColor: "#3566d6",
};

const isDev = process.env.NODE_ENV === "development";

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${sans.variable} ${serif.variable}`}>
      <body>
        <SmoothScroll>
          <SkyEngine />
          <WorldCanvasLazy />
          {children}
          {isDev && <DevTimeSlider />}
        </SmoothScroll>
      </body>
    </html>
  );
}
