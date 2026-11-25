/**
 * Generated stand-in images for seed content: /placeholder/<label>?w=1600&h=1000
 * A soft sky-to-meadow gradient with the label written on it, so nobody
 * mistakes a placeholder for real work. Removed once real uploads exist.
 */
const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

const escapeXml = (s: string) =>
  s.replace(/[<>&"']/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;", "'": "&#39;" })[c]!);

export async function GET(request: Request, ctx: RouteContext<"/placeholder/[label]">) {
  const { label } = await ctx.params;
  const url = new URL(request.url);
  const w = clamp(Number(url.searchParams.get("w")) || 1600, 16, 4000);
  const h = clamp(Number(url.searchParams.get("h")) || 1000, 16, 4000);
  const text = escapeXml(decodeURIComponent(label).slice(0, 80));
  const fontSize = Math.round(Math.min(w, h) * 0.06);

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#2c63dd"/>
      <stop offset="0.62" stop-color="#b9cdf0"/>
      <stop offset="0.63" stop-color="#8cc552"/>
      <stop offset="1" stop-color="#3f7a26"/>
    </linearGradient>
  </defs>
  <rect width="100%" height="100%" fill="url(#g)"/>
  ${
    // A head-and-shoulders silhouette for portrait placeholders, so the dither
    // effect has a recognisable shape to assemble.
    /portrait/i.test(text)
      ? `<g fill="#f3dccb" opacity="0.95">
    <circle cx="${w * 0.5}" cy="${h * 0.4}" r="${w * 0.17}"/>
    <path d="M ${w * 0.16} ${h} C ${w * 0.18} ${h * 0.7} ${w * 0.32} ${h * 0.6} ${w * 0.5} ${h * 0.6} C ${w * 0.68} ${h * 0.6} ${w * 0.82} ${h * 0.7} ${w * 0.84} ${h} Z"/>
  </g>`
      : ""
  }
  <text x="50%" y="${/portrait/i.test(text) ? "12%" : "42%"}" text-anchor="middle" font-family="system-ui, sans-serif" font-size="${fontSize}" fill="#fff" opacity="0.92">${text}</text>
  <text x="50%" y="${/portrait/i.test(text) ? "12%" : "42%"}" dy="${fontSize * 1.4}" text-anchor="middle" font-family="system-ui, sans-serif" font-size="${Math.round(fontSize * 0.38)}" letter-spacing="${fontSize * 0.08}" fill="#fff" opacity="0.7">PLACEHOLDER · ${w}×${h}</text>
</svg>`;

  return new Response(svg, {
    headers: {
      "Content-Type": "image/svg+xml",
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}
