/**
 * The Polaris star, as a GLSL function used by SkyDome.
 *
 * How it works: drawn analytically per pixel, no texture. A tiny hot core, a
 * soft halo, a long four-point cross flare (thin along one axis, long along
 * the other) and a fainter diagonal pair. A slow two-sine twinkle keeps it
 * alive. Brightness comes from world.star, so it fades in near sunset and
 * shines on the secret night page. Position: STAR_POS in engine/projection.ts.
 */
export const GLSL_STAR = /* glsl */ `
  uniform float uStar;
  uniform vec2 uStarPos;

  vec3 polarisStar(vec2 uv, float aspect, float time) {
    if (uStar <= 0.001) return vec3(0.0);
    vec2 d = (uv - uStarPos) * vec2(aspect, 1.0);
    float r = length(d);
    float twinkle = 0.85 + 0.15 * sin(time * 2.3) * sin(time * 1.3 + 1.0);
    float core = exp(-r * r * 9000.0);
    float halo = exp(-r * 34.0) * 0.32;
    float cross = exp(-abs(d.x) * 260.0) * exp(-abs(d.y) * 13.0)
                + exp(-abs(d.y) * 260.0) * exp(-abs(d.x) * 13.0);
    float diag = exp(-abs(d.x + d.y) * 320.0) * exp(-abs(d.x - d.y) * 24.0)
               + exp(-abs(d.x - d.y) * 320.0) * exp(-abs(d.x + d.y) * 24.0);
    float intensity = (core * 1.8 + halo + cross * 0.75 + diag * 0.25) * twinkle * uStar;
    return vec3(1.0, 0.96, 0.88) * intensity;
  }
`;
