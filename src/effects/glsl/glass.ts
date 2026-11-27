/**
 * Crystal glass over the sky (Opening only; world channel `glass`), as a GLSL
 * function used by SkyDome. The sky, sun and clouds are drawn through it.
 *
 * How it works — every layer just moves the point where the sky is looked up
 * (refraction), plus a few highlights on top:
 * - Liquid: two crossing swells with a little domain warp. They never stop,
 *   so the whole sky slowly undulates like thick water.
 * - Crystal: an animated Voronoi pattern rides on those swells. Each cell is
 *   a facet tilted its own way (a fixed sideways shift of what is behind it);
 *   the cell seeds drift, so facets slowly melt into new shapes. Facet borders
 *   become bright rims with a faint rainbow; facets turned toward the sun glint.
 * - Cursor: a small ripple-height texture (filled on the CPU by LiquidField,
 *   the same model as the portrait, ref 13) bends the glass along its slope
 *   and lights up the crests.
 * - Shockwave ("the boom"): a ring that rolls out from the sun once when the
 *   page opens, pushing the glass outward and flashing the sky; then smaller
 *   pulses every few seconds while the Opening is on screen.
 * - Strength scales with uGlass, so the glass melts away as the Opening scrolls
 *   out; at 0 SkyDome skips this entirely.
 */
export const GLSL_GLASS = /* glsl */ `
  uniform float uGlass;       // 0 off … 1 full crystal glass
  uniform float uGlassTime;   // seconds; frozen at 0 with reduced motion
  uniform sampler2D uRipple;  // cursor ripples: height in .r, 0.5 = flat
  uniform vec2 uRippleTexel;
  uniform float uRippleOn;
  uniform vec2 uShock;        // x: seconds since the big shockwave, y: since the last pulse (< 0 = none)

  struct Glass {
    vec2 offset;  // how far to shift the sky lookup
    float rim;    // facet border brightness
    float glint;  // facet catching the sun
    float crest;  // cursor ripple crest
    float ring;   // shockwave band
  };

  vec2 glassHash(vec2 p) {
    return vec2(hash12(p), hash12(p + 19.19));
  }

  Glass glassAt(vec2 uv, float aspect, vec2 sunPos) {
    Glass g;
    vec2 p = uv * vec2(aspect, 1.0);
    float t = uGlassTime;

    // Liquid swells.
    vec2 w = vec2(
      sin(p.y * 3.1 + t * 0.55 + sin(p.x * 1.7 - t * 0.35) * 1.3),
      cos(p.x * 2.6 - t * 0.45 + sin(p.y * 2.2 + t * 0.3) * 1.1)
    );

    // Crystal facets (animated Voronoi), riding the swells.
    vec2 q = p * 4.2 + w * 0.22;
    vec2 iq = floor(q);
    vec2 fq = fract(q);
    float f1 = 8.0;
    float f2 = 8.0;
    vec2 seed = vec2(0.0);
    for (int j = -1; j <= 1; j++) {
      for (int i = -1; i <= 1; i++) {
        vec2 b = vec2(float(i), float(j));
        vec2 h = glassHash(iq + b);
        vec2 o = 0.5 + 0.38 * sin(t * 0.22 + 6.2831 * h);
        vec2 r = b + o - fq;
        float d = dot(r, r);
        if (d < f1) { f2 = f1; f1 = d; seed = h; }
        else if (d < f2) { f2 = d; }
      }
    }
    float edge = sqrt(f2) - sqrt(f1);
    vec2 tilt = (seed - 0.5) * 2.0;
    g.rim = 1.0 - smoothstep(0.0, 0.07, edge);

    // Cursor ripples (slope bends the glass, crests light up).
    vec2 rip = vec2(0.0);
    g.crest = 0.0;
    if (uRippleOn > 0.5) {
      float hc = texture2D(uRipple, uv).r - 0.5;
      float hx = texture2D(uRipple, uv + vec2(uRippleTexel.x, 0.0)).r - texture2D(uRipple, uv - vec2(uRippleTexel.x, 0.0)).r;
      float hy = texture2D(uRipple, uv + vec2(0.0, uRippleTexel.y)).r - texture2D(uRipple, uv - vec2(0.0, uRippleTexel.y)).r;
      rip = vec2(hx, hy) * 0.32;
      g.crest = clamp(abs(hc) * 2.4, 0.0, 1.0);
    }

    // Shockwave rings from the sun.
    vec2 ds = (uv - sunPos) * vec2(aspect, 1.0);
    float dist = length(ds);
    vec2 dir = ds / max(dist, 1e-4);
    // The boom: a wide front that slows as it spreads, with a thinner echo behind it.
    float rBig = 1.9 * (1.0 - exp(-uShock.x * 0.9));
    float big = uShock.x >= 0.0
      ? (exp(-pow((dist - rBig) / 0.13, 2.0)) + 0.5 * exp(-pow((dist - rBig * 0.72) / 0.05, 2.0))) * exp(-uShock.x * 0.45)
      : 0.0;
    float pulse = uShock.y >= 0.0 ? exp(-pow((dist - uShock.y * 0.8) / 0.06, 2.0)) * exp(-uShock.y * 0.7) * 0.6 : 0.0;
    g.ring = big + pulse;
    g.rim *= 1.0 + g.ring * 3.0; // facet edges flare as the front passes

    // Facets turned toward the sun glint, with a slow shimmer.
    vec2 toSun = normalize(-ds + 1e-4);
    float facing = max(dot(normalize(tilt + 1e-4), toSun), 0.0);
    g.glint = pow(facing, 7.0) * (0.55 + 0.45 * sin(t * 0.9 + seed.x * 40.0));

    g.offset = (w * 0.010 + tilt * 0.017 + rip + dir * g.ring * 0.11) * uGlass;
    g.rim *= uGlass;
    g.glint *= uGlass;
    g.crest *= uGlass;
    g.ring *= uGlass;
    return g;
  }
`;
