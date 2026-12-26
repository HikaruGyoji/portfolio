import {
  AdditiveBlending, Color, DynamicDrawUsage, Float32BufferAttribute, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, ShaderMaterial, Vector2,
} from 'three';
import { starDirection, type StarName } from './catalog';

export interface Beacon {
  star: StarName;
  color: Color;
  /** Radius of the glow, in CSS pixels. */
  size: number;
  /** 0 to 1. */
  light: number;
}

/** The stars that stand for something: a white core, a coloured glow and four fine rays. */
export class Beacons {
  readonly uniforms = { uSize: { value: new Vector2(1, 1) }, uTime: { value: 0 } };
  readonly mesh: Mesh<InstancedBufferGeometry, ShaderMaterial>;
  private readonly state: InstancedBufferAttribute;
  private readonly tint: InstancedBufferAttribute;

  constructor(readonly items: Beacon[]) {
    const geometry = new InstancedBufferGeometry();
    geometry.instanceCount = items.length;
    geometry.setAttribute('position', new Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
    geometry.setIndex([0, 1, 2, 0, 2, 3]);
    geometry.setAttribute('aDirection', new InstancedBufferAttribute(new Float32Array(items.flatMap((item) => starDirection(item.star).toArray())), 3));
    this.tint = new InstancedBufferAttribute(new Float32Array(items.length * 3), 3);
    this.state = new InstancedBufferAttribute(new Float32Array(items.length * 2), 2).setUsage(DynamicDrawUsage);
    geometry.setAttribute('aTint', this.tint);
    geometry.setAttribute('aState', this.state);
    items.forEach((item, i) => item.color.toArray(this.tint.array, i * 3));

    this.mesh = new Mesh(
      geometry,
      new ShaderMaterial({
        uniforms: this.uniforms,
        transparent: true,
        depthTest: false,
        depthWrite: false,
        blending: AdditiveBlending,
        vertexShader: /* glsl */ `
          attribute vec3 aDirection, aTint;
          attribute vec2 aState;
          uniform vec2 uSize;
          varying vec2 vUv;
          varying vec3 vTint;
          varying float vLight, vRadius;
          void main() {
            vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * aDirection, 1.0);
            vUv = position.xy;
            vTint = aTint;
            vLight = aState.y;
            vRadius = aState.x;
            gl_Position = p.w > 0.02 && aState.y > 0.003 ? vec4(p.xy / p.w + position.xy * aState.x * 2.0 / uSize, 0.0, 1.0) : vec4(9.0, 9.0, 0.0, 1.0);
          }
        `,
        fragmentShader: /* glsl */ `
          uniform float uTime;
          varying vec2 vUv;
          varying vec3 vTint;
          varying float vLight, vRadius;
          void main() {
            float d = length(vUv);
            float fade = 1.0 - smoothstep(0.55, 1.0, d);
            float px = d * vRadius;
            float core = exp(-px * px / 7.0);
            float halo = 0.42 * exp(-d * 7.0) + 0.16 * exp(-d * 2.6);
            vec2 a = abs(vUv);
            float rays = (exp(-a.x * vRadius * 0.95) * exp(-a.y * 5.2) + exp(-a.y * vRadius * 0.95) * exp(-a.x * 5.2)) * (1.0 - smoothstep(80.0, 200.0, vRadius));
            float breathe = 0.94 + 0.06 * sin(uTime * 1.7 + vTint.r * 20.0);
            vec3 color = vec3(1.0) * core * 1.15 + mix(vTint, vec3(1.0), 0.25) * rays * 0.55 + vTint * halo * breathe;
            gl_FragColor = vec4(color * fade * vLight, 1.0);
          }
        `,
      }),
    );
    this.mesh.frustumCulled = false;
  }

  update() {
    this.items.forEach((item, i) => this.state.setXY(i, item.size, item.light));
    this.state.needsUpdate = true;
  }
}
