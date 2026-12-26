import {
  AdditiveBlending, BufferAttribute, BufferGeometry, Group, InstancedBufferAttribute, InstancedBufferGeometry, Float32BufferAttribute, Mesh,
  PlaneGeometry, ShaderMaterial, Vector2, Vector3,
} from 'three';
import { AURORA, NOISE } from './glsl';

const EARTH = 6_371_000;
const REFRACTION = 0.13;
/** One scene unit is 100 metres. */
const UNIT = 100;
export const EYE_HEIGHT = 0.95;

/** The North Shore mountains from open elevation data, with the lights of North and West Vancouver. */
export class Terrain {
  readonly group = new Group();
  readonly uniforms = {
    uTime: { value: 0 },
    uAurora: { value: 1 },
    uMoon: { value: new Vector3(0.62, 0.5, 0.6).normalize() },
    uEye: { value: new Vector3(0, EYE_HEIGHT, 0) },
    uSize: { value: new Vector2(1, 1) },
    /** 1 is the view across the harbour. Towards 0 the lights go out and the land becomes a silhouette. */
    uAwake: { value: 1 },
  };

  constructor(buffer: ArrayBuffer, detail: 1 | 2) {
    const view = new DataView(buffer);
    const columns = view.getUint16(0, true);
    const rows = view.getUint16(2, true);
    const halfAngle = (view.getFloat32(4, true) * Math.PI) / 180;
    const near = view.getFloat32(8, true);
    const far = view.getFloat32(12, true);
    const low = new Uint8Array(buffer, 16, columns * rows);
    const high = new Uint8Array(buffer, 16 + columns * rows, columns * rows);

    // Heights are stored as differences from the row in front.
    const height = new Int16Array(columns * rows);
    for (let i = 0; i < height.length; i++) {
      const step = ((low[i] | (high[i] << 8)) << 16) >> 16;
      height[i] = step + (i >= columns ? height[i - columns] : 0);
    }

    const across = Math.floor((columns - 1) / detail) + 1;
    const position = new Float32Array(across * rows * 3);
    const elevation = new Float32Array(across * rows);
    const lights: number[] = [];
    let seed = 1;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

    for (let row = 0; row < rows; row++) {
      const distance = near * (far / near) ** (row / (rows - 1));
      const drop = (distance * distance * (1 - REFRACTION)) / (2 * EARTH);
      const stride = distance * ((far / near) ** (1 / (rows - 1)) - 1);
      for (let i = 0; i < across; i++) {
        const angle = ((i * detail) / (columns - 1)) * 2 * halfAngle - halfAngle;
        const h = height[row * columns + i * detail];
        const k = row * across + i;
        position[k * 3] = (Math.sin(angle) * distance) / UNIT;
        position[k * 3 + 1] = (h - drop) / UNIT;
        position[k * 3 + 2] = (-Math.cos(angle) * distance) / UNIT;
        elevation[k] = h;

        // Homes climb the slopes to about 350 m. Stanley Park, close by in the west, stays dark.
        const park = (angle < -0.36 && distance < 4300) || distance < 2300;
        if (h > 2 && h < 350 && distance < 13_000 && !park) {
          const area = (stride * distance * 2 * halfAngle * detail) / (columns - 1) / 9000;
          let expected = area * 2.1 * (1 - h / 420) * Math.exp(-distance / 9000) * (h < 14 ? 1.7 : 1);
          while (expected > 0 && random() < expected) {
            const a = angle + ((random() - 0.5) * 2 * halfAngle * detail) / columns;
            const d = distance + (random() - 0.5) * stride;
            lights.push((Math.sin(a) * d) / UNIT, (h - drop + 5) / UNIT, (-Math.cos(a) * d) / UNIT, random(), h);
            expected -= 1;
          }
        }
      }
    }
    // The floodlit ski run on Grouse Mountain, a landmark of every winter evening here.
    for (let i = 0; i < 70; i++) {
      const t = i / 69;
      const a = ((12.4 + t * 0.55 + (random() - 0.5) * 0.12) * Math.PI) / 180;
      const d = 9700 + t * 700;
      lights.push((Math.sin(a) * d) / UNIT, (820 + t * 300 + (random() - 0.5) * 14) / UNIT, (-Math.cos(a) * d) / UNIT, 0.97 + random() * 0.03, 900);
    }

    const index = new Uint32Array((across - 1) * (rows - 1) * 6);
    let n = 0;
    for (let row = 0; row < rows - 1; row++) {
      for (let i = 0; i < across - 1; i++) {
        const a = row * across + i;
        const c = a + across;
        index.set([a, a + 1, c, a + 1, c + 1, c], n);
        n += 6;
      }
    }
    const land = new BufferGeometry();
    land.setAttribute('position', new BufferAttribute(position, 3));
    land.setAttribute('aElevation', new BufferAttribute(elevation, 1));
    land.setIndex(new BufferAttribute(index, 1));
    land.computeVertexNormals();

    this.group.add(this.land(land), this.water(), this.city(new Float32Array(lights)));
  }

  private land(geometry: BufferGeometry) {
    const mesh = new Mesh(
      geometry,
      new ShaderMaterial({
        uniforms: this.uniforms,
        vertexShader: /* glsl */ `
          attribute float aElevation;
          varying vec3 vNormal, vWorld;
          varying float vElevation;
          void main() {
            vNormal = normal;
            vWorld = position;
            vElevation = aElevation;
            gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: /* glsl */ `
          uniform vec3 uMoon, uEye;
          uniform float uAurora, uAwake;
          varying vec3 vNormal, vWorld;
          varying float vElevation;
          ${NOISE}
          void main() {
            float distance = length(vWorld - uEye);
            float grain = fbm(vWorld.xz * 0.55);
            float fine = fbm(vWorld.xz * 2.6 + 9.0);
            vec3 n = normalize(vNormal);
            if (n.y < 0.0) n = -n;
            n = normalize(n + vec3(grain - 0.47, 0.0, fine - 0.47) * 0.75);

            // Snow from about 700 m up, broken by trees and steep rock.
            float snow = smoothstep(520.0, 1020.0, vElevation + (fine - 0.47) * 900.0) * smoothstep(0.30, 0.66, n.y + (grain - 0.47) * 0.4);
            vec3 ground = mix(vec3(0.030, 0.050, 0.056), vec3(0.78, 0.84, 0.93), snow);

            float moon = max(dot(n, uMoon), 0.0);
            vec3 light = vec3(0.74, 0.82, 1.0) * pow(moon, 1.8) * 1.02 + vec3(0.070, 0.105, 0.165);
            light += vec3(0.05, 0.42, 0.34) * uAurora * (0.10 + 0.55 * max(-n.z, 0.0) + 0.12 * n.y);
            vec3 color = ground * light;

            // Town glow low on the slopes, haze with distance.
            color += vec3(0.105, 0.066, 0.036) * exp(-max(vElevation, 0.0) / 150.0) * smoothstep(17.0, 30.0, distance) * exp(-distance / 120.0);
            vec3 haze = mix(vec3(0.060, 0.115, 0.175), vec3(0.055, 0.190, 0.215), uAurora * 0.55);
            color = mix(color, haze, 1.0 - exp(-distance / 260.0));
            color = mix(haze * (0.16 + 0.10 * smoothstep(60.0, 260.0, distance)), color, 0.08 + 0.92 * uAwake);
            gl_FragColor = vec4(color, 1.0);
          }
        `,
      }),
    );
    mesh.frustumCulled = false;
    return mesh;
  }

  private water() {
    const geometry = new PlaneGeometry(1600, 1600).rotateX(-Math.PI / 2).translate(0, 0.012, 0);
    const mesh = new Mesh(
      geometry,
      new ShaderMaterial({
        uniforms: this.uniforms,
        vertexShader: /* glsl */ `
          varying vec3 vWorld;
          void main() { vWorld = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }
        `,
        fragmentShader: /* glsl */ `
          uniform vec3 uEye;
          uniform float uTime, uAurora, uAwake;
          varying vec3 vWorld;
          ${NOISE}
          ${AURORA}
          void main() {
            vec3 ray = vWorld - uEye;
            float distance = length(ray);
            vec3 dir = ray / distance;
            // Waves lie flat, so the mirror image is stretched towards the viewer.
            vec2 w = vec2(vWorld.x * 1.6, vWorld.z * 5.0);
            vec2 ripple = vec2(fbm(w + vec2(uTime * 0.12, uTime * 0.30)), fbm(w * 1.7 + vec2(31.0 - uTime * 0.16, uTime * 0.22))) - 0.47;
            vec3 mirror = normalize(vec3(dir.x + ripple.x * 0.16, -dir.y + 0.10 + abs(ripple.y) * 0.30, dir.z));
            float grazing = pow(1.0 - clamp(-dir.y, 0.0, 1.0), 5.0);
            vec3 sky = mix(vec3(0.045, 0.105, 0.165), vec3(0.022, 0.034, 0.085), smoothstep(-0.02, 0.35, mirror.y));
            vec3 color = sky * (0.42 + 0.5 * grazing) * (0.85 + 0.9 * ripple.y);
            color += aurora(mirror, uTime, 0.5) * uAurora * 0.95 * (0.8 + ripple.x);
            // The far shore glows into the harbour.
            color += vec3(0.230, 0.135, 0.062) * smoothstep(12.0, 42.0, distance) * (0.55 + 1.5 * max(ripple.y + 0.12, 0.0));
            gl_FragColor = vec4(color * (0.35 + 0.65 * uAwake), 1.0);
          }
        `,
      }),
    );
    mesh.frustumCulled = false;
    return mesh;
  }

  /** Each light is drawn twice: once where it is, once as a long shimmer in the water below. */
  private city(lights: Float32Array) {
    const count = lights.length / 5;
    const geometry = new InstancedBufferGeometry();
    geometry.instanceCount = count * 2;
    geometry.setAttribute('position', new Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
    geometry.setIndex([0, 1, 2, 0, 2, 3]);
    const at = new Float32Array(count * 2 * 3);
    const kind = new Float32Array(count * 2 * 3);
    for (let i = 0; i < count; i++) {
      const [x, y, z, r, h] = lights.subarray(i * 5, i * 5 + 5);
      at.set([x, y, z], i * 3);
      kind.set([r, 0, h], i * 3);
      at.set([x, y, z], (count + i) * 3);
      kind.set([r, 1, h], (count + i) * 3);
    }
    geometry.setAttribute('aAt', new InstancedBufferAttribute(at, 3));
    geometry.setAttribute('aKind', new InstancedBufferAttribute(kind, 3));

    const mesh = new Mesh(
      geometry,
      new ShaderMaterial({
        uniforms: this.uniforms,
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
        vertexShader: /* glsl */ `
          attribute vec3 aAt, aKind;
          uniform vec2 uSize;
          uniform vec3 uEye;
          uniform float uTime, uAwake;
          varying vec2 vUv;
          varying vec3 vColor;
          varying float vReflection;
          void main() {
            float seed = aKind.x;
            bool reflection = aKind.y > 0.5;
            float distance = length(aAt - uEye);
            vec3 at = aAt;
            if (reflection) at.y = -aAt.y;
            vec4 p = projectionMatrix * viewMatrix * vec4(at, 1.0);
            float strength = (0.30 + 0.90 * pow(fract(seed * 17.0), 2.0)) * (0.86 + 0.14 * sin(uTime * (1.0 + seed * 3.0) + seed * 60.0));
            vec3 warm = mix(vec3(1.0, 0.66, 0.34), vec3(1.0, 0.90, 0.74), fract(seed * 5.0));
            vColor = (seed > 0.965 ? vec3(0.86, 0.95, 1.0) * 1.1 : warm * strength) * (0.12 + 0.88 * uAwake);
            vec2 radius = vec2(1.1 + 1.5 * pow(fract(seed * 29.0), 3.0)) * clamp(46.0 / distance, 0.75, 1.5);
            if (reflection) {
              radius = vec2(1.6 + 1.6 * fract(seed * 7.0), 18.0 + 40.0 * fract(seed * 41.0));
              // Only lights near the shore reach the water in front of us.
              vColor *= 0.30 * exp(-aKind.z / 40.0) * step(distance, 62.0);
            }
            vUv = position.xy;
            vReflection = aKind.y;
            gl_Position = p + vec4(position.xy * radius * 2.0 / uSize * p.w, 0.0, 0.0);
            if (reflection) gl_Position.z = -gl_Position.w * 0.999;
          }
        `,
        fragmentShader: /* glsl */ `
          uniform float uTime;
          varying vec2 vUv;
          varying vec3 vColor;
          varying float vReflection;
          void main() {
            float light = vReflection > 0.5
              ? exp(-vUv.x * vUv.x * 4.0) * exp(-abs(vUv.y) * 2.6) * (0.55 + 0.45 * sin(vUv.y * 26.0 + uTime * 2.2 + vColor.r * 30.0))
              : exp(-dot(vUv, vUv) * 3.2);
            gl_FragColor = vec4(vColor * light, 1.0);
          }
        `,
      }),
    );
    mesh.frustumCulled = false;
    mesh.renderOrder = 2;
    return mesh;
  }
}
