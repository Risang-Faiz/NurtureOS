/**
 * Water on the Opening sky (ref 13 motion), as GLSL used by SkyDome. The sky
 * stays clear; the cursor and clicks disturb it like the surface of a pond.
 *
 * How it works — every ripple is drawn straight from a formula, per pixel, so
 * it is sharp at any screen size and always moves at the right speed (it
 * doesn't depend on the frame rate or on a coarse grid):
 * - Calm on purpose: every ring eases in over ~80 ms (no pop), the packets
 *   hold few, wide wavelets, and the follow-up rings come slowly.
 * - A splash is a ring-shaped packet of a few wavelets that travels outward;
 *   a big one keeps sending out softer follow-up rings from its centre for a
 *   couple of seconds, like a real drop.
 *   As it goes it gets wider and its wavelength longer (like real ripples
 *   spreading), it gets lower with distance, and it fades with age. A bright
 *   "impact" bump sits at the centre for the first moments.
 * - The sky is looked up through the water: the slope of all the ripples
 *   shifts where sky, sun and clouds are read (refraction); crests catch light
 *   and slopes are shaded light/dark by which way they face (top-left light).
 * - Only a held press touches the water; a cursor just passing leaves it calm.
 *   Up to 4 big splashes (the release; bigger = faster, wider, longer-lived)
 *   and 10 small ones (left along the path of a held drag) are live at once; their centre, start time and strength come in uSplash.
 * - While a press is held (uPress.z = charge 0…1) a lens sits under the
 *   pointer and sucks the sky in, harder and wider the longer you hold, with
 *   rings flowing inward and a brightening core.
 * - Strength follows the world channel `ripple` (1 on the Opening, 0 from
 *   Hello on); at 0 SkyDome skips all of this.
 */
export const SPLASH_SLOTS = 14; // 4 big + 10 small; must match the GLSL array size below

export const GLSL_RIPPLE = /* glsl */ `
  uniform float uRippleAmt;   // world channel: 0 off … 1 Opening
  uniform float uRippleNow;   // seconds, same clock as the splash start times
  uniform vec4 uSplash[14];   // xy = screen uv, z = start time, w = strength (0 = empty slot)
  uniform vec3 uPress;        // held press: xy = screen uv, z = charge 0…1 (< 0 = none)

  // One splash at distance r (screen-height units) and age t: height and radial slope.
  void splashWave(float r, float t, float s, out float h, out float dh) {
    float speed = 0.3 + 0.1 * s;                       // screen heights per second
    float front = speed * t;
    float width = 0.024 + 0.018 * s + 0.06 * t;        // the packet spreads as it travels
    float wavelength = 0.018 + 0.009 * s + 0.016 * t;  // and its waves stretch out (few, wide rings)
    float life = 0.9 + 3.2 * s;                        // seconds
    float amp = s * exp(-t * 2.0 / life) / (1.0 + 2.2 * front);
    amp *= smoothstep(0.0, 0.08, t);                   // eases in: no pop on the first frame
    float x = r - front;
    float env = exp(-(x * x) / (width * width));
    float k = 6.2831 / wavelength;
    float c = cos(x * k);
    h = amp * env * c;
    dh = amp * env * (-sin(x * k) * k - c * 2.0 * x / (width * width));
    // The impact: a quick bump at the centre that drops away.
    float bump = amp * 0.45 * exp(-(r * r) / pow(0.015 + 0.02 * s, 2.0)) * exp(-t * 7.0);
    h += bump;
  }

  // Sum of all live splashes: returns the lookup shift; crest = light on the wave
  // tops; shade = light and dark on the slopes (one side catches the sky's light,
  // the other side is in shadow), which is what makes rings read as water.
  vec2 rippleAt(vec2 uv, float aspect, out float crest, out float shade) {
    vec2 shift = vec2(0.0);
    crest = 0.0;
    for (int i = 0; i < 14; i++) {
      vec4 sp = uSplash[i];
      if (sp.w <= 0.0) continue;
      float t = uRippleNow - sp.z;
      if (t < 0.0 || t > 0.9 + 3.2 * sp.w + 1.5) continue;
      vec2 d = (uv - sp.xy) * vec2(aspect, 1.0);
      float r = length(d);
      vec2 dir = (d / max(r, 1e-4)) / vec2(aspect, 1.0);
      // Big splashes (slots 0-3) keep sending out rings for a while, like a real
      // drop: a train of 4 rings, each later and softer than the one before.
      int rings = i < 4 ? 4 : 1;
      for (int j = 0; j < 4; j++) {
        if (j >= rings) break;
        float tj = t - float(j) * (0.58 + 0.12 * sp.w);
        if (tj < 0.0) break;
        float h;
        float dh;
        splashWave(r, tj, sp.w * pow(0.62, float(j)), h, dh);
        shift += dir * dh;
        crest += max(h, 0.0);
      }
    }
    crest = clamp(crest * 0.5, 0.0, 1.0) * uRippleAmt;
    shade = clamp(dot(shift, vec2(-0.45, 0.89)) * 0.0036, -0.16, 0.16) * uRippleAmt;
    return shift * 0.00042 * uRippleAmt;
  }

  // The charging lens under a held press: it sucks the sky in harder and wider
  // the longer you hold, with rings flowing inward and a core that brightens.
  // Returns the lookup shift; light = its glow.
  vec2 pressLens(vec2 uv, float aspect, out float light) {
    light = 0.0;
    if (uPress.z < 0.0) return vec2(0.0);
    float k = uPress.z;
    vec2 d = (uv - uPress.xy) * vec2(aspect, 1.0);
    float r = length(d);
    vec2 dir = (d / max(r, 1e-4)) / vec2(aspect, 1.0);
    float reach = mix(0.06, 0.26, k);                       // the pull widens as it charges
    float inside = exp(-(r * r) / (reach * reach));
    float rings = sin(r * 75.0 + uRippleNow * (5.0 + 12.0 * k)); // + time: the rings travel inward
    float core = exp(-(r * r) / pow(0.012 + 0.03 * k, 2.0));
    light = (core * (0.12 + 0.55 * k) + max(rings, 0.0) * inside * 0.07 * k) * uRippleAmt;
    vec2 pull = -(uv - uPress.xy) * inside * (0.05 + 0.45 * k);
    return (pull + dir * rings * inside * 0.004 * (0.4 + k)) * uRippleAmt;
  }
`;
