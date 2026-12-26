import {
  AdditiveBlending, Color, InstancedBufferAttribute, InstancedBufferGeometry, Float32BufferAttribute, Mesh, ShaderMaterial, Vector2, type Vector3,
} from 'three';

const STEPS = 20;

/** Lines between stars: thin ribbons that stop short of each star, like on a printed star chart. */
export class Lines {
  readonly uniforms = {
    uReveal: { value: 0 },
    uOpacity: { value: 1 },
    uWidth: { value: 1.3 },
    uGap: { value: 13 },
    uSize: { value: new Vector2(1, 1) },
  };
  readonly mesh: Mesh<InstancedBufferGeometry, ShaderMaterial>;

  constructor(segments: [Vector3, Vector3][], from: Color, to: Color) {
    const strip: number[] = [];
    for (let i = 0; i <= STEPS; i++) strip.push(i / STEPS, -1, 0, i / STEPS, 1, 0);
    const index: number[] = [];
    for (let i = 0; i < STEPS; i++) index.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3);

    const geometry = new InstancedBufferGeometry();
    geometry.instanceCount = segments.length;
    geometry.setAttribute('position', new Float32BufferAttribute(strip, 3));
    geometry.setIndex(index);
    geometry.setAttribute('aFrom', new InstancedBufferAttribute(new Float32Array(segments.flatMap(([a]) => a.toArray())), 3));
    geometry.setAttribute('aTo', new InstancedBufferAttribute(new Float32Array(segments.flatMap(([, b]) => b.toArray())), 3));
    geometry.setAttribute('aOrder', new InstancedBufferAttribute(new Float32Array(segments.map((_, i) => i / segments.length)), 1));

    this.mesh = new Mesh(
      geometry,
      new ShaderMaterial({
        uniforms: { ...this.uniforms, uFrom: { value: from }, uTo: { value: to }, uCount: { value: segments.length } },
        transparent: true,
        depthTest: false,
        depthWrite: false,
        blending: AdditiveBlending,
        vertexShader: /* glsl */ `
          attribute vec3 aFrom, aTo;
          attribute float aOrder;
          uniform float uReveal, uWidth, uGap, uCount;
          uniform vec2 uSize;
          varying float vAlong, vSide;
          vec4 project(float t) { return projectionMatrix * vec4(mat3(viewMatrix) * normalize(mix(aFrom, aTo, t)), 1.0); }
          void main() {
            vec4 a = project(0.0), b = project(1.0);
            float pixels = a.w > 0.05 && b.w > 0.05 ? max(length((a.xy / a.w - b.xy / b.w) * uSize * 0.5), 1.0) : 1200.0;
            float gap = min(uGap / pixels, 0.45);
            float drawn = clamp((uReveal - aOrder) * uCount, 0.0, 1.0);
            float t = mix(gap, mix(gap, 1.0 - gap, drawn), position.x);
            vec4 here = project(t), next = project(t + 0.004);
            vec2 heading = normalize((next.xy / next.w - here.xy / here.w) * uSize + 1e-6);
            vec2 offset = vec2(-heading.y, heading.x) * position.y * uWidth / uSize;
            vAlong = aOrder + t / uCount;
            vSide = position.y;
            gl_Position = here.w > 0.05 && drawn > 0.0 ? vec4(here.xy / here.w + offset, 0.0, 1.0) : vec4(9.0, 9.0, 0.0, 1.0);
          }
        `,
        fragmentShader: /* glsl */ `
          uniform vec3 uFrom, uTo;
          uniform float uOpacity;
          varying float vAlong, vSide;
          void main() {
            float edge = 1.0 - smoothstep(0.35, 1.0, abs(vSide));
            gl_FragColor = vec4(mix(uFrom, uTo, vAlong) * edge * uOpacity, 1.0);
          }
        `,
      }),
    );
    this.mesh.frustumCulled = false;
  }
}
