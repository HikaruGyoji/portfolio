/** Noise shared by the sky, the water and the land. */
export const NOISE = /* glsl */ `
  float hash(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }
  float fbm(vec2 p) {
    float sum = 0.0, amp = 0.5;
    for (int i = 0; i < 4; i++) { sum += amp * noise(p); p = p * 2.03 + 17.7; amp *= 0.5; }
    return sum;
  }
`;

/**
 * Aurora: thin sheets of light standing on a plane far above the ground, seen from below.
 * The view ray climbs through the sheets, so folds and vertical rays appear by themselves.
 */
export const AURORA = /* glsl */ `
  float sheet(vec2 p, float time, float sharpness) {
    float bend = noise(vec2(p.x * 0.62 + time * 0.015, p.y * 0.25)) + 0.35 * noise(vec2(p.x * 1.9 - time * 0.03, 4.0));
    float across = p.y * 0.82 + bend * 2.3 + time * 0.012;
    float line = abs(fract(across) - 0.5) * 2.0;
    float strength = noise(vec2(floor(across) * 7.3 + 2.0, p.x * 0.45 + time * 0.02));
    return exp(-line * line * sharpness) * smoothstep(0.22, 0.70, strength);
  }
  vec3 aurora(vec3 dir, float time, float dither) {
    if (dir.y < 0.015) return vec3(0.0);
    vec2 ground = dir.xz / (dir.y + 0.06);
    // Near the horizon one step crosses a lot of sky. Wider sheets there keep it smooth.
    float stride = length(ground) * 0.033;
    float sharpness = min(34.0, 0.30 / (stride * stride));
    float detail = clamp(0.075 / stride, 0.0, 1.0);
    vec3 light = vec3(0.0);
    for (int i = 0; i < 28; i++) {
      float h = (float(i) + dither) / 28.0;
      vec2 p = ground * (1.0 + h * 1.1);
      float rays = 0.25 + 1.25 * mix(0.5, noise(vec2(p.x * 7.0 + p.y * 1.5, time * 0.10)), detail) * (0.6 + 0.6 * mix(0.5, noise(vec2(p.x * 19.0, time * 0.16)), detail * detail));
      vec3 color = mix(vec3(0.05, 0.90, 0.62), vec3(0.14, 0.62, 0.92), smoothstep(0.05, 0.40, h));
      color = mix(color, vec3(0.62, 0.28, 0.95), smoothstep(0.22, 0.80, h));
      light += color * sheet(p, time, sharpness) * rays * exp(-h * 2.3) * smoothstep(0.0, 0.07, h);
    }
    // Real curtains fade into the haze near the horizon and thin out overhead.
    light *= 0.36 * sqrt(sharpness / 34.0);
    // Bright folds roll off instead of burning out.
    light /= 1.0 + 1.15 * max(light.r, max(light.g, light.b));
    return light * smoothstep(0.045, 0.17, dir.y) * (1.0 - smoothstep(0.42, 0.85, dir.y));
  }
`;
