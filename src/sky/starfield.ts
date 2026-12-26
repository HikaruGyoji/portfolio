import { BufferAttribute, BufferGeometry, Points, ShaderMaterial, AdditiveBlending, Vector4 } from 'three';
import { fromEquatorial, POLE, starColor } from './astro';

/**
 * 21,224 real stars from the Hipparcos catalogue, brightest first.
 * The first few thousand also know their place in the character 光 (hikaru, "light").
 */
export class Starfield {
  readonly uniforms = {
    uLimit: { value: 6 },
    uPixelRatio: { value: 1 },
    uTime: { value: 0 },
    uGather: { value: 0 },
    uGlyph: { value: new Vector4(0, 0, 0.5, 0.5) },
    uOpacity: { value: 1 },
    uTurn: { value: 0 },
    uPole: { value: POLE },
  };
  readonly points: Points<BufferGeometry, ShaderMaterial>;

  constructor(buffer: ArrayBuffer) {
    const [count, glyphCount] = new Uint16Array(buffer, 0, 2);
    const ra = new Uint16Array(buffer, 4, count);
    const dec = new Uint16Array(buffer, 4 + count * 2, count);
    const magnitude = new Uint8Array(buffer, 4 + count * 4, count);
    const colorIndex = new Uint8Array(buffer, 4 + count * 5, count);
    const glyphX = new Int8Array(buffer, 4 + count * 6, glyphCount);
    const glyphY = new Int8Array(buffer, 4 + count * 6 + glyphCount, glyphCount);

    const position = new Float32Array(count * 3);
    const color = new Float32Array(count * 3);
    const star = new Float32Array(count * 2);
    const glyph = new Float32Array(count * 2).fill(9);
    for (let i = 0; i < count; i++) {
      fromEquatorial((ra[i] / 65535) * 360, (dec[i] / 65535) * 180 - 90).toArray(position, i * 3);
      color.set(starColor(colorIndex[i] / 85 - 0.5), i * 3);
      star.set([magnitude[i] / 20 - 2, (i * 0.61803398875) % 1], i * 2);
      if (i < glyphCount) glyph.set([glyphX[i] / 127, glyphY[i] / 127], i * 2);
    }

    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(position, 3));
    geometry.setAttribute('aColor', new BufferAttribute(color, 3));
    geometry.setAttribute('aStar', new BufferAttribute(star, 2));
    geometry.setAttribute('aGlyph', new BufferAttribute(glyph, 2));

    this.points = new Points(
      geometry,
      new ShaderMaterial({
        uniforms: this.uniforms,
        transparent: true,
        depthTest: false,
        depthWrite: false,
        blending: AdditiveBlending,
        vertexShader: /* glsl */ `
          attribute vec3 aColor;
          attribute vec2 aStar, aGlyph;
          uniform float uLimit, uPixelRatio, uTime, uGather, uOpacity, uTurn;
          uniform vec4 uGlyph;
          uniform vec3 uPole;
          varying vec3 vColor;
          varying float vAlpha;
          void main() {
            float seed = aStar.y;
            // The sky turns around the pole (only near the end of the page).
            vec3 dir = position * cos(uTurn) + cross(uPole, position) * sin(uTurn) + uPole * dot(uPole, position) * (1.0 - cos(uTurn));
            vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * dir, 1.0);
            vec2 sky = p.w > 0.02 ? p.xy / p.w : normalize(p.xy) * 3.0;

            float brightness = uLimit - aStar.x;
            float twinkle = 1.0 + 0.22 * sin(uTime * (1.4 + seed * 2.6) + seed * 40.0) * (1.0 - smoothstep(0.1, 0.8, dir.y));
            float radius = 0.72 * pow(10.0, 0.110 * max(brightness, 0.0));
            float alpha = (0.12 + 0.88 * smoothstep(0.0, 3.2, brightness)) * smoothstep(-0.2, 0.3, brightness) * twinkle;
            if (p.w <= 0.02) alpha = 0.0;

            // Gathered: the same stars, as strokes of a character.
            float local = clamp(uGather * 1.7 - seed * 0.7, 0.0, 1.0);
            local = local * local * (3.0 - 2.0 * local);
            bool lettered = aGlyph.x < 2.0;
            vec2 target = uGlyph.xy + aGlyph * uGlyph.zw;
            vec2 path = mix(clamp(sky, -2.2, 2.2), target, local);
            vec2 drift = (target - sky) * local * (1.0 - local) * (seed - 0.5) * 0.9;
            path += vec2(-drift.y, drift.x);
            if (uGather > 0.0) {
              radius = mix(radius, 1.1 + 0.85 * fract(seed * 7.3), lettered ? local : 0.0);
              alpha = lettered ? mix(alpha, 0.55 + 0.45 * fract(seed * 13.7), local) : alpha * (1.0 - min(uGather * 1.6, 1.0));
            }

            vColor = aColor;
            vAlpha = alpha * uOpacity;
            gl_PointSize = max(radius * 2.0 * uPixelRatio * 1.9, 1.5);
            gl_Position = vAlpha > 0.004 ? vec4(uGather > 0.0 && lettered ? path : sky, 0.0, 1.0) : vec4(9.0, 9.0, 0.0, 1.0);
          }
        `,
        fragmentShader: /* glsl */ `
          varying vec3 vColor;
          varying float vAlpha;
          void main() {
            float d = length(gl_PointCoord - 0.5) * 2.0;
            float light = exp(-d * d * 7.0) + 0.16 * exp(-d * 3.2) * (1.0 - smoothstep(0.7, 1.0, d));
            gl_FragColor = vec4(mix(vColor, vec3(1.0), exp(-d * d * 14.0) * 0.6) * light * vAlpha, 1.0);
          }
        `,
      }),
    );
    this.points.frustumCulled = false;
  }
}
