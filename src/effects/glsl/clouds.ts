/**
 * Cloud bank + cloud slicing (ref 2), as a GLSL function used by SkyDome.
 *
 * How it works:
 * - The screen is cut into N vertical strips. Each strip reads the SAME cloud
 *   field, shifted up/down by its own offset (uStrips[i], computed in JS by
 *   stripOffsets()). That shift is the whole "slice" effect: the clouds stay one
 *   picture, but each column slides like in the reference poster.
 * - The bank: a billowy top silhouette (low-frequency fbm along x) plus puffy
 *   detail (2-D fbm) gives cumulus-like lumps. Below the base the bank is solid.
 * - Light: tops facing the sky are bright and warmed by the sun colour; lower
 *   parts fall into a cool shadow tinted by the sky. Slight per-strip exposure
 *   differences and a soft glow above each strip's top echo the poster's cut-up
 *   photo look.
 * - Cheap early-outs skip pixels far above the bank.
 */
export const GLSL_CLOUDS = /* glsl */ `
  uniform float uCloudBase;
  uniform float uCloudHeight;
  uniform float uCloudAlpha;
  uniform float uStrips[10];
  uniform float uStripCount;
  uniform float uSlice;
  uniform float uTime;

  // Returns premultiplied colour (rgb * a) in .rgb and coverage in .a,
  // plus a soft glow amount in glowOut (to brighten the sky above the strip).
  vec4 cloudBank(vec2 uv, float aspect, vec3 sun, vec3 skyMid, vec3 skyHorizon, out float glowOut) {
    glowOut = 0.0;
    if (uCloudAlpha <= 0.001) return vec4(0.0);

    float n = uStripCount;
    float idx = min(floor(uv.x * n), n - 1.0);
    float off = uStrips[int(idx)];
    float H = max(uCloudHeight, 0.05);
    float y = uv.y - off - uCloudBase;          // height above the bank's base
    if (y > H * 1.6) return vec4(0.0);           // clear sky: skip the heavy work

    float drift = uTime * 0.006;
    vec2 p = vec2(uv.x * aspect, y);

    // Silhouette: big lumps along the top edge.
    float edge = H * (0.5 + 0.55 * fbm(vec2(p.x * 1.4 + drift, 3.7)));
    // Puffs: rounder detail that bites into the edge.
    float puff = fbm(p * vec2(2.6, 3.4) + vec2(drift * 2.0, 1.3));
    float F = (edge - y) / H * 2.4 + (puff - 0.5) * 1.1;
    float a = smoothstep(0.0, 0.28, F);
    // Whole bank: solid all the way down. Once strips detach (slice > 1) their
    // undersides thin out, so drifting strips float instead of leaving a wall.
    float detach = clamp((uSlice - 1.0) * 6.0, 0.0, 1.0);
    float underside = mix(H * 6.0, H * 0.3, detach);
    a *= smoothstep(-underside, 0.0, y + (puff - 0.5) * H * 0.6);

    glowOut = exp(-max(y - edge, 0.0) / H * 7.0) * 0.16 * step(edge, y) * uCloudAlpha;
    if (a <= 0.001) return vec4(0.0);

    // Lighting.
    float detail = fbm(p * 6.5 + vec2(drift * 3.0, 5.0));
    float height01 = clamp(y / max(edge, 0.001), -1.0, 1.0);
    float lit = clamp(0.52 + 0.55 * height01 + (detail - 0.5) * 0.6, 0.0, 1.0);
    vec3 shadow = mix(skyMid, skyHorizon, 0.5) * 0.72 + vec3(0.05, 0.06, 0.09);
    vec3 light = mix(vec3(1.0), sun, 0.3);
    vec3 col = mix(shadow, light, lit);
    // Thin, wispy edges are sun-lit and bright (never dark "mountains").
    col = mix(light, col, smoothstep(0.15, 0.85, a));

    // Each strip is exposed a hair differently, like cut-up photo strips.
    col *= 1.0 + (hash12(vec2(idx, 7.0)) - 0.5) * 0.06 * min(abs(off) * 40.0, 1.0);

    a *= uCloudAlpha;
    return vec4(col * a, a);
  }
`;
