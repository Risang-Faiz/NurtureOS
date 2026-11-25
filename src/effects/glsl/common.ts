/**
 * Shared GLSL helpers for every world shader.
 * - hash / value noise / fbm: soft organic randomness (clouds, wind, grass colour)
 * - bayer4: 4×4 ordered dither, the quiet "computer-rendered" texture
 * - toSrgb: shaders work in linear light and convert once at the end
 * - hill: ground height; MUST match hillHeight() in src/engine/projection.ts
 */
export const GLSL_COMMON = /* glsl */ `
  float hash12(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }

  float vnoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    float a = hash12(i);
    float b = hash12(i + vec2(1.0, 0.0));
    float c = hash12(i + vec2(0.0, 1.0));
    float d = hash12(i + vec2(1.0, 1.0));
    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    mat2 r = mat2(0.8, 0.6, -0.6, 0.8);
    for (int i = 0; i < 5; i++) {
      v += a * vnoise(p);
      p = r * p * 2.02 + 17.0;
      a *= 0.5;
    }
    return v;
  }

  float bayer4(vec2 p) {
    ivec2 i = ivec2(mod(p, 4.0));
    int idx = i.x + i.y * 4;
    int m[16] = int[16](0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5);
    return (float(m[idx]) + 0.5) / 16.0;
  }

  vec3 toSrgb(vec3 c) {
    c = max(c, 0.0);
    return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
  }

  vec3 ditherOut(vec3 srgb, vec2 fragCoord) {
    return srgb + (bayer4(fragCoord) - 0.5) / 255.0 * 1.5;
  }

  float hill(vec2 p) {
    return 1.1 * sin(p.x * 0.045 + 1.3) * cos(p.y * 0.035 + 0.4)
         + 0.55 * sin(p.x * 0.11 - p.y * 0.07 + 2.0)
         + 0.25 * sin(p.x * 0.23 + p.y * 0.19);
  }
`;
