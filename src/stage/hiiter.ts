import { Color, Mesh, ShaderMaterial, TorusGeometry } from 'three';
import type { Language } from '../data/copy';
import { Clip, glow, picture, Prop, type Frame } from './kit';
import { Phone } from './phone';

const RADIUS = 63;
const WORK = 20;
const REST = 10;

/** One round of the workout, in real time: a ring of 20 seconds, then 10 seconds of rest. */
export class Hiiter extends Prop {
  private readonly phone = new Phone();
  private readonly ring: Mesh<TorusGeometry, ShaderMaterial>;
  private readonly spark = glow(new Color('#ffb3a8'), 22);
  private clip?: Clip;
  private clock = 0;

  constructor() {
    super(126, 118);
    this.ring = new Mesh(
      new TorusGeometry(RADIUS, 0.95, 12, 320),
      new ShaderMaterial({
        uniforms: { uDone: { value: 0 }, uResting: { value: 0 } },
        vertexShader: /* glsl */ `
          varying float vArc;
          varying vec3 vNormal, vEye;
          void main() {
            vArc = uv.x;
            vNormal = normalMatrix * normal;
            vec4 p = modelViewMatrix * vec4(position, 1.0);
            vEye = -p.xyz;
            gl_Position = projectionMatrix * p;
          }
        `,
        fragmentShader: /* glsl */ `
          uniform float uDone, uResting;
          varying float vArc;
          varying vec3 vNormal, vEye;
          void main() {
            float at = 1.0 - vArc;
            float second = fract(at * 20.0);
            if (second < 0.07 || second > 0.93) discard;
            float lit = smoothstep(at - 0.002, at + 0.002, uDone);
            vec3 on = mix(vec3(0.97, 0.45, 0.40), vec3(0.40, 0.66, 0.86), uResting);
            vec3 n = normalize(vNormal);
            float light = 0.5 + 0.5 * max(dot(n, normalize(vec3(-0.4, 0.8, 0.6))), 0.0);
            float rim = pow(1.0 - max(dot(n, normalize(vEye)), 0.0), 2.0);
            vec3 color = mix(vec3(0.20, 0.13, 0.15) * (0.5 + light) + rim * 0.10, on * (0.62 + 0.55 * light) + rim * 0.25, lit);
            gl_FragColor = vec4(color, 1.0);
          }
        `,
      }),
    );
    this.ring.add(this.spark);
    this.group.add(this.phone.group, this.ring);
  }

  async load(language: Language) {
    this.clip?.run(false);
    this.phone.show(await picture(`stage/hiiter-${language}.webp`));
    this.clip = new Clip(`stage/hiiter-${language}.mp4`);
  }

  update({ time, delta, near, drift, pointer }: Frame) {
    if (near > 0.6) this.clock += delta;
    const t = this.clock % (WORK + REST);
    const resting = t > WORK;
    const done = resting ? 1 - (t - WORK) / REST : t / WORK;
    this.ring.material.uniforms.uDone.value = done;
    this.ring.material.uniforms.uResting.value = resting ? 1 : 0;
    // The torus starts at three o'clock; the ring is turned so that 0 s sits at the back.
    const angle = -done * Math.PI * 2;
    this.spark.position.set(Math.cos(angle) * RADIUS, Math.sin(angle) * RADIUS, 0);
    this.spark.material.color.set(resting ? '#a9d4f2' : '#ffb3a8');

    this.ring.rotation.set(-1.16 + pointer.y * 0.08, 0.16 + pointer.x * 0.08, 1.1);
    this.ring.position.y = -21;
    this.phone.group.rotation.set(-0.04 - pointer.y * 0.1, -0.42 + pointer.x * 0.16 + drift * 1.5 + Math.sin(time * 0.5) * 0.05, 0.05);
    this.phone.group.position.y = Math.sin(time * 0.8) * 1.4;

    this.clip?.run(near > 0.5);
    if (this.clip?.playing) this.phone.show(this.clip.texture);
  }
}
