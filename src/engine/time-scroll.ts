"use client";
/**
 * The way back from a time of day to a scroll position (the sky engine goes
 * the other way). SkyEngine hands over its measured points; SunDrag asks
 * "where on the page is it this late?".
 */
type Point = { y: number; v: number };
let points: Point[] = [];

export const timeScroll = {
  setPoints(p: Point[]) {
    points = p;
  },
  /** scrollY at which the sky shows time `t`, or null when the page has no day (one still sky). */
  scrollFor(t: number): number | null {
    if (points.length < 2) return null;
    let y = points[points.length - 1].y;
    if (t <= points[0].v) y = 0;
    else
      for (let i = 0; i < points.length - 1; i++) {
        const a = points[i];
        const b = points[i + 1];
        if (t <= b.v && b.v > a.v) {
          y = a.y + ((t - a.v) / (b.v - a.v)) * (b.y - a.y);
          break;
        }
      }
    const max = document.documentElement.scrollHeight - window.innerHeight;
    return Math.min(max, Math.max(0, y - window.innerHeight / 2));
  },
};
