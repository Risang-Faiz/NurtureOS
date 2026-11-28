/**
 * Cursor ripples on the Opening sky (ref 13 motion), as a GLSL function used
 * by SkyDome. The sky itself stays clear; only where the cursor has moved does
 * it bend like the surface of water, then settle.
 *
 * How it works:
 * - A LiquidField (src/effects/liquid.ts, the same ripple model as the About
 *   portrait) runs on the CPU over a 160×90 grid that covers the screen. Moving
 *   the pointer leaves small ripples; press and hold to charge, let go for a
 *   splash ring that is bigger the longer you held. Each
 *   frame its heights are uploaded into a
 *   small one-channel texture (0.5 = flat water).
 * - Here the slope of that height map shifts where the sky, sun and clouds are
 *   looked up (refraction), and the ring crests get a soft light.
 * - While a press is held (uPress.z = charge 0…1) a small lens sits under the
 *   pointer: it pulls the sky inward and a bright ring tightens around it as
 *   the charge builds, so you can see the energy gathering before the burst.
 * - Strength follows the world channel `ripple` (1 on the Opening, 0 from
 *   Hello on), so the effect fades out as you scroll; at 0, or when the water
 *   is still, SkyDome skips it entirely.
 */
export const GLSL_RIPPLE = /* glsl */ `
  uniform float uRippleAmt;   // world channel: 0 off … 1 Opening
  uniform sampler2D uRipple;  // water height in .r, 0.5 = flat
  uniform vec2 uRippleTexel;
  uniform float uRippleOn;    // 1 while the water is moving
  uniform vec3 uPress;        // held press: xy = screen uv, z = charge 0…1 (< 0 = none)

  // Returns the lookup shift; crest = how bright the ripple crest is here.
  vec2 rippleAt(vec2 uv, out float crest) {
    float hc = texture2D(uRipple, uv).r - 0.5;
    float hx = texture2D(uRipple, uv + vec2(uRippleTexel.x, 0.0)).r - texture2D(uRipple, uv - vec2(uRippleTexel.x, 0.0)).r;
    float hy = texture2D(uRipple, uv + vec2(0.0, uRippleTexel.y)).r - texture2D(uRipple, uv - vec2(0.0, uRippleTexel.y)).r;
    crest = clamp(abs(hc) * 3.6, 0.0, 1.0) * uRippleAmt;
    return vec2(hx, hy) * 0.33 * uRippleAmt; // heights are stored at 60/255 per unit
  }

  // The charging lens under a held press. Returns the lookup shift; light = its ring.
  vec2 pressLens(vec2 uv, float aspect, out float light) {
    light = 0.0;
    if (uPress.z < 0.0) return vec2(0.0);
    float k = uPress.z;
    vec2 d = (uv - uPress.xy) * vec2(aspect, 1.0);
    float r = length(d);
    float size = mix(0.11, 0.05, k);                  // the lens tightens as it charges
    float inside = exp(-(r * r) / (size * size));
    light = exp(-pow((r - size) / (0.006 + 0.01 * (1.0 - k)), 2.0)) * (0.18 + 0.5 * k) * uRippleAmt;
    return -(uv - uPress.xy) * inside * (0.08 + 0.3 * k) * uRippleAmt; // pull the sky inward
  }
`;
