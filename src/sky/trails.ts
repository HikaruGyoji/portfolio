import { AdditiveBlending, Float32BufferAttribute, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, ShaderMaterial, Vector2, type BufferGeometry } from 'three';
import { POLE } from './astro';

const STARS = 3200;
const STEPS = 30;

/** A long exposure: every star draws the arc it has travelled around the pole. */
export class Trails {
  readonly uniforms = {
    /** How far the sky has turned, and how much of that the exposure has caught, in radians. */
    uTurn: { value: 0 },
    uLength: { value: 0 },
    uOpacity: { value: 0 },
    uSize: { value: new Vector2(1, 1) },
    uPole: { value: POLE },
  };
  readonly mesh: Mesh<InstancedBufferGeometry, ShaderMaterial>;

  constructor(stars: BufferGeometry) {
    const strip: number[] = [];
    const index: number[] = [];
    for (let i = 0; i <= STEPS; i++) strip.push(i / STEPS, -1, 0, i / STEPS, 1, 0);
    for (let i = 0; i < STEPS; i++) index.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3, i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    const geometry = new InstancedBufferGeometry();
    geometry.instanceCount = STARS;
    geometry.setAttribute('position', new Float32BufferAttribute(strip, 3));
    geometry.setIndex(index);
    const copy = (name: string, size: number) => new InstancedBufferAttribute((stars.getAttribute(name).array as Float32Array).slice(0, STARS * size), size);
    geometry.setAttribute('aDirection', copy('position', 3));
    geometry.setAttribute('aColor', copy('aColor', 3));
    geometry.setAttribute('aStar', copy('aStar', 2));

    this.mesh = new Mesh(
      geometry,
      new ShaderMaterial({
        uniforms: this.uniforms,
        transparent: true,
        depthTest: false,
        depthWrite: false,
        blending: AdditiveBlending,
        vertexShader: /* glsl */ `
          attribute vec3 aDirection, aColor;
          attribute vec2 aStar;
          uniform float uTurn, uLength, uOpacity;
          uniform vec2 uSize;
          uniform vec3 uPole;
          varying vec3 vColor;
          varying float vSide;
          vec4 at(float t) {
            float angle = uLength * t - uTurn;
            vec3 dir = aDirection * cos(angle) + cross(uPole, aDirection) * sin(angle) + uPole * dot(uPole, aDirection) * (1.0 - cos(angle));
            return projectionMatrix * vec4(mat3(viewMatrix) * dir, 1.0);
          }
          void main() {
            vec4 here = at(position.x), next = at(position.x + 0.01);
            vec2 heading = normalize((next.xy / next.w - here.xy / here.w) * uSize + 1e-6);
            float brightness = clamp((7.4 - aStar.x) / 5.0, 0.0, 1.0);
            float width = 0.55 + 1.15 * brightness;
            vColor = aColor * (0.10 + 0.62 * brightness) * pow(1.0 - position.x, 0.8) * uOpacity;
            vSide = position.y;
            vec2 offset = vec2(-heading.y, heading.x) * position.y * width * 2.0 / uSize;
            gl_Position = here.w > 0.05 && uOpacity > 0.004 ? vec4(here.xy / here.w + offset, 0.0, 1.0) : vec4(9.0, 9.0, 0.0, 1.0);
          }
        `,
        fragmentShader: 'varying vec3 vColor; varying float vSide; void main() { gl_FragColor = vec4(vColor * (1.0 - smoothstep(0.3, 1.0, abs(vSide))), 1.0); }',
      }),
    );
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
  }
}
