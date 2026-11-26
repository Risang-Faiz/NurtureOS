/**
 * Night star field, as a GLSL function used by SkyDome (secret night page).
 *
 * How it works: the screen is cut into a grid of cells measured in real
 * pixels (so stars stay crisp at any size). A hash of each cell decides
 * whether it holds a star, where inside the cell it sits, how bright it is and
 * how fast it twinkles. Two layers: many small faint stars, a few bigger ones.
 * Every pixel only looks at its own cell, so the cost is tiny and constant.
 * Strength is uNight (0 by day, 1 at night, from world.t in SkyDome), so the
 * home page never shows it; stars fade out towards the horizon haze.
 * Needs: hash12 (glsl/common.ts) and uResolution (declared by SkyDome).
 */
export const GLSL_STARS = /* glsl */ `
  uniform float uNight;

  float starLayer(vec2 px, float cellPx, float chance, float radius, float seed, float time) {
    vec2 p = px / cellPx;
    vec2 cell = floor(p);
    float h = hash12(cell + seed);
    if (h > chance) return 0.0;
    vec2 pos = vec2(hash12(cell + seed + 7.13), hash12(cell + seed + 3.91)) * 0.7 + 0.15;
    float d = length(fract(p) - pos) * cellPx;
    float core = exp(-d * d / (radius * radius));
    float bright = 0.35 + 0.65 * hash12(cell + seed + 1.7);
    float speed = 0.6 + 2.4 * hash12(cell + seed + 5.3);
    float twinkle = 0.65 + 0.35 * sin(time * speed + h * 60.0);
    return core * bright * twinkle;
  }

  vec3 starField(vec2 uv, float aboveHorizon, float time) {
    if (uNight <= 0.001) return vec3(0.0);
    vec2 px = uv * uResolution;
    float scale = max(uResolution.y / 900.0, 0.75); // keep density similar on retina screens
    float faint = starLayer(px, 15.0 * scale, 0.22, 0.9 * scale, 0.0, time) * 0.55;
    float bright = starLayer(px, 46.0 * scale, 0.10, 1.5 * scale, 41.0, time);
    float fade = smoothstep(0.03, 0.35, aboveHorizon);
    return vec3(0.82, 0.92, 1.0) * (faint + bright) * fade * uNight;
  }
`;
