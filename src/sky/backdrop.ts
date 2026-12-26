import {
  BufferGeometry, Camera, Color, Float32BufferAttribute, LinearFilter, Matrix4, Mesh, ShaderMaterial, Vector2, Vector3, Vector4,
  WebGLRenderTarget, type WebGLRenderer,
} from 'three';
import { fromEquatorial } from './astro';
import { AURORA, NOISE } from './glsl';

const fullScreenTriangle = () => {
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  return geometry;
};

const VERTEX = /* glsl */ `
  varying vec2 vNdc;
  void main() { vNdc = position.xy; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

/** Night sky, Milky Way and aurora. Soft by nature, so it is drawn small and scaled up. */
export class Backdrop {
  readonly uniforms = {
    uTime: { value: 0 },
    uCamera: { value: new Matrix4() },
    uLens: { value: new Vector4() },
    uAurora: { value: 1 },
    uGalacticPole: { value: fromEquatorial(192.8595, 27.1283) },
    uGalacticCentre: { value: fromEquatorial(266.405, -28.9362) },
    uGlow: { value: new Color(0, 0, 0) },
    uGlowAt: { value: new Vector3() },
    uAspect: { value: 1 },
  };

  private readonly target = new WebGLRenderTarget(2, 2, { depthBuffer: false, minFilter: LinearFilter, magFilter: LinearFilter });
  private readonly texel = new Vector2(1, 1);
  private readonly camera = new Camera();
  private readonly paint: Mesh;
  private readonly blit: Mesh;

  constructor() {
    this.paint = new Mesh(
      fullScreenTriangle(),
      new ShaderMaterial({
        depthTest: false,
        depthWrite: false,
        uniforms: this.uniforms,
        vertexShader: VERTEX,
        fragmentShader: /* glsl */ `
          uniform float uTime, uAurora, uAspect;
          uniform mat4 uCamera;
          uniform vec4 uLens;
          uniform vec3 uGalacticPole, uGalacticCentre, uGlow, uGlowAt;
          varying vec2 vNdc;
          ${NOISE}
          ${AURORA}
          void main() {
            vec3 dir = normalize(mat3(uCamera) * vec3((vNdc + uLens.zw) / uLens.xy, -1.0));
            float altitude = asin(clamp(dir.y, -1.0, 1.0));
            float azimuth = atan(dir.x, -dir.z);

            vec3 color = mix(vec3(0.045, 0.105, 0.165), vec3(0.022, 0.034, 0.085), smoothstep(-0.02, 0.30, altitude));
            color = mix(color, vec3(0.014, 0.018, 0.048), smoothstep(0.15, 0.85, altitude));
            color += vec3(0.150, 0.095, 0.060) * exp(-max(altitude, 0.0) * 17.0);

            // The Milky Way, in its real place.
            float latitude = asin(clamp(dot(dir, uGalacticPole), -1.0, 1.0));
            vec3 across = normalize(cross(uGalacticPole, uGalacticCentre));
            // Measured from the far side, so the seam of the noise lies at the galactic centre, below the horizon.
            vec2 along = vec2(atan(dot(dir, across), -dot(dir, uGalacticCentre)), latitude);
            float clouds = fbm(along * vec2(5.0, 9.0) + 3.1);
            float band = exp(-pow((latitude + (clouds - 0.5) * 0.12) / 0.17, 2.0));
            float dust = smoothstep(0.35, 0.75, fbm(along * vec2(7.0, 22.0) + 8.0)) * exp(-pow(latitude / 0.07, 2.0));
            color += vec3(0.115, 0.110, 0.165) * band * (0.35 + 1.1 * clouds) * (1.0 - 0.75 * dust);

            if (uAurora > 0.001) {
              float quiet = mix(0.35, 1.0, smoothstep(-0.55, -0.02, azimuth));
              float dither = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
              color += aurora(dir, uTime, dither) * quiet * uAurora;
            }

            // Light from the star in front of us, in the colour of its app.
            vec2 away = (vNdc - uGlowAt.xy) * vec2(uAspect, 1.0);
            float haze = exp(-dot(away, away) * 1.15) * (0.62 + 0.75 * fbm(vNdc * vec2(uAspect, 1.0) * 1.6 + uGlowAt.z + uTime * 0.01));
            color += uGlow * haze;
            gl_FragColor = vec4(color, 1.0);
          }
        `,
      }),
    );
    this.blit = new Mesh(
      fullScreenTriangle(),
      new ShaderMaterial({
        depthTest: false,
        depthWrite: false,
        uniforms: { uMap: { value: this.target.texture }, uTexel: { value: this.texel }, uSeed: this.uniforms.uTime },
        vertexShader: VERTEX,
        fragmentShader: /* glsl */ `
          uniform sampler2D uMap;
          uniform vec2 uTexel;
          uniform float uSeed;
          varying vec2 vNdc;
          void main() {
            // Four taps smooth out the dither of the aurora.
            vec2 at = vNdc * 0.5 + 0.5;
            vec2 a = uTexel * vec2(1.1, 0.45), b = uTexel * vec2(-0.45, 1.1);
            vec3 color = 0.25 * (texture2D(uMap, at + a).rgb + texture2D(uMap, at - a).rgb + texture2D(uMap, at + b).rgb + texture2D(uMap, at - b).rgb);
            // A little grain keeps the slow gradients from banding.
            float grain = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233)) + fract(uSeed) * 7.0) * 43758.5453) - 0.5;
            gl_FragColor = vec4(color + grain / 190.0, 1.0);
          }
        `,
      }),
    );
    this.paint.frustumCulled = false;
    this.blit.frustumCulled = false;
  }

  resize(size: Vector2, pixels: number) {
    const scale = Math.min(1, Math.sqrt(pixels / (size.x * size.y)));
    this.target.setSize(Math.round(size.x * scale), Math.round(size.y * scale));
    this.texel.set(1 / this.target.width, 1 / this.target.height);
    this.uniforms.uAspect.value = size.x / size.y;
  }

  render(renderer: WebGLRenderer) {
    renderer.setRenderTarget(this.target);
    renderer.render(this.paint, this.camera);
    renderer.setRenderTarget(null);
    renderer.render(this.blit, this.camera);
  }
}
