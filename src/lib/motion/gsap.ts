"use client";
/**
 * GSAP entry point. Import gsap / ScrollTrigger from here (never from "gsap"
 * directly) so plugins are registered exactly once.
 */
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

export { gsap, ScrollTrigger };
