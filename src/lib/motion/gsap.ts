"use client";
/**
 * GSAP entry point. Import gsap / ScrollTrigger from here (never from "gsap"
 * directly) so plugins are registered exactly once. Also registers the site's
 * two easings ("soft", "drift"), the same curves as the CSS motion tokens.
 */
import gsap from "gsap";
import { CustomEase } from "gsap/CustomEase";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { EASE_CURVES } from "./tokens";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger, CustomEase);
  CustomEase.create("soft", EASE_CURVES.soft);
  CustomEase.create("drift", EASE_CURVES.drift);
}

export { gsap, ScrollTrigger };
