/**
 * Generated stand-in images for seed content: /placeholder/<label>?w=1600&h=1000
 *
 * A small landscape in the site's own language: a sky at one of five times of
 * day (picked from the label, so each project looks different), a sun, two
 * rolling hills and a faint pixel-cross grid. The label and a PLACEHOLDER tag
 * sit inside a crop-safe area (cards crop to 4:3) so nobody mistakes it for real work. Portrait labels get
 * a head-and-shoulders silhouette for the dither effect to assemble.
 */
const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

const escapeXml = (s: string) =>
  s.replace(/[<>&"']/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;", "'": "&#39;" })[c]!);

// zenith, haze, sun, near hill, far hill
const SKIES = [
  ["#3566d6", "#f3dccb", "#fff1c9", "#7fb84a", "#a9cf7a"], // morning
  ["#0b3fd4", "#cfe1f8", "#ffffff", "#6fae3a", "#9cc96a"], // noon
  ["#1546c4", "#e2d8ec", "#fff0c2", "#79a845", "#a3c07a"], // afternoon
  ["#2b4fb5", "#ffd6a6", "#ffd27a", "#8a9a40", "#b4b56a"], // golden hour
  ["#33407f", "#ffaa76", "#ff8a4c", "#6a6a36", "#9a8456"], // sunset
];

function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

export async function GET(request: Request, ctx: RouteContext<"/placeholder/[label]">) {
  const { label } = await ctx.params;
  const url = new URL(request.url);
  const w = clamp(Number(url.searchParams.get("w")) || 1600, 16, 4000);
  const h = clamp(Number(url.searchParams.get("h")) || 1000, 16, 4000);
  const raw = decodeURIComponent(label).slice(0, 80);
  const text = escapeXml(raw);
  const isPortrait = /portrait/i.test(raw);
  const seed = hash(raw);
  const [zenith, haze, sun, near, far] = SKIES[seed % SKIES.length];
  const sunX = w * (0.2 + ((seed >> 4) % 60) / 100);
  const sunY = h * (0.28 + ((seed >> 9) % 20) / 100);
  const fs = Math.round(Math.min(w, h) * 0.045);
  const cell = Math.round(Math.min(w, h) / 38);

  const hills = isPortrait
    ? ""
    : `<path d="M0 ${h * 0.7} C ${w * 0.25} ${h * 0.58} ${w * 0.45} ${h * 0.66} ${w * 0.62} ${h * 0.62} S ${w * 0.9} ${h * 0.56} ${w} ${h * 0.6} V ${h} H 0 Z" fill="${far}"/>
  <path d="M0 ${h * 0.82} C ${w * 0.2} ${h * 0.72} ${w * 0.42} ${h * 0.78} ${w * 0.6} ${h * 0.76} S ${w * 0.88} ${h * 0.7} ${w} ${h * 0.74} V ${h} H 0 Z" fill="${near}"/>`;

  const portrait = isPortrait
    ? `<g fill="#f3dccb" opacity="0.95">
    <circle cx="${w * 0.5}" cy="${h * 0.4}" r="${w * 0.17}"/>
    <path d="M ${w * 0.16} ${h} C ${w * 0.18} ${h * 0.7} ${w * 0.32} ${h * 0.6} ${w * 0.5} ${h * 0.6} C ${w * 0.68} ${h * 0.6} ${w * 0.82} ${h * 0.7} ${w * 0.84} ${h} Z"/>
  </g>`
    : "";

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${zenith}"/>
      <stop offset="0.75" stop-color="${haze}"/>
    </linearGradient>
    <radialGradient id="glow">
      <stop offset="0" stop-color="${sun}" stop-opacity="0.9"/>
      <stop offset="1" stop-color="${sun}" stop-opacity="0"/>
    </radialGradient>
    <pattern id="px" width="${cell}" height="${cell}" patternUnits="userSpaceOnUse">
      <path d="M ${cell / 2 - cell * 0.18} ${cell / 2} H ${cell / 2 + cell * 0.18} M ${cell / 2} ${cell / 2 - cell * 0.18} V ${cell / 2 + cell * 0.18}" stroke="#fff" stroke-width="${Math.max(1, cell * 0.06)}" opacity="0.16"/>
    </pattern>
  </defs>
  <rect width="100%" height="100%" fill="url(#sky)"/>
  ${isPortrait ? "" : `<circle cx="${sunX}" cy="${sunY}" r="${Math.min(w, h) * 0.3}" fill="url(#glow)"/>
  <circle cx="${sunX}" cy="${sunY}" r="${Math.min(w, h) * 0.045}" fill="${sun}"/>`}
  ${hills}
  ${portrait}
  <rect width="100%" height="100%" fill="url(#px)"/>
  <text x="${w * 0.13}" y="${h * 0.9}" font-family="Georgia, serif" font-style="italic" font-size="${fs}" fill="#fff" opacity="0.95">${text}</text>
  <text x="${w * 0.87}" y="${h * 0.9}" text-anchor="end" font-family="system-ui, sans-serif" font-size="${Math.round(fs * 0.42)}" letter-spacing="${fs * 0.1}" fill="#fff" opacity="0.8">PLACEHOLDER</text>
</svg>`;

  return new Response(svg, {
    headers: {
      "Content-Type": "image/svg+xml",
      // Short cache: placeholders are temporary and may change.
      "Cache-Control": "public, max-age=300, stale-while-revalidate=3600",
    },
  });
}
