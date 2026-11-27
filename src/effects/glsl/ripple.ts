/**
 * Cursor ripples on the Opening sky (ref 13 motion), as a GLSL function used
 * by SkyDome. The sky itself stays clear; only where the cursor has moved does
 * it bend like the surface of water, then settle.
 *
 * How it works:
 * - A LiquidField (src/effects/liquid.ts, the same ripple model as the About
 *   portrait) runs on the CPU over a 160×90 grid that covers the screen. Moving
 *   the pointer leaves small ripples; a click drops a bigger splash ring. Each
 *   frame its heights are uploaded into a
 *   small one-channel texture (0.5 = flat water).
 * - Here the slope of that height map shifts where the sky, sun and clouds are
 *   looked up (refraction), and the ring crests get a soft light.
 * - Strength follows the world channel `ripple` (1 on the Opening, 0 from
 *   Hello on), so the effect fades out as you scroll; at 0, or when the water
 *   is still, SkyDome skips it entirely.
 */
export const GLSL_RIPPLE = /* glsl */ `
  uniform float uRippleAmt;   // world channel: 0 off … 1 Opening
  uniform sampler2D uRipple;  // water height in .r, 0.5 = flat
  uniform vec2 uRippleTexel;
  uniform float uRippleOn;    // 1 while the water is moving

  // Returns the lookup shift; crest = how bright the ripple crest is here.
  vec2 rippleAt(vec2 uv, out float crest) {
    float hc = texture2D(uRipple, uv).r - 0.5;
    float hx = texture2D(uRipple, uv + vec2(uRippleTexel.x, 0.0)).r - texture2D(uRipple, uv - vec2(uRippleTexel.x, 0.0)).r;
    float hy = texture2D(uRipple, uv + vec2(0.0, uRippleTexel.y)).r - texture2D(uRipple, uv - vec2(0.0, uRippleTexel.y)).r;
    crest = clamp(abs(hc) * 2.4, 0.0, 1.0) * uRippleAmt;
    return vec2(hx, hy) * 0.22 * uRippleAmt;
  }
`;
