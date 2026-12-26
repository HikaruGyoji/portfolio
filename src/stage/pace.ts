import { AdditiveBlending, Color, Mesh, PlaneGeometry, ShaderMaterial } from 'three';
import { NOISE } from '../sky/glsl';
import { picture, Prop, smooth, type Frame } from './kit';
import { Phone } from './phone';

/** Three seconds to answer, then the example is read aloud. The dial behind the phone keeps the time. */
export class Pace extends Prop {
  private readonly phone = new Phone();
  private readonly dial: Mesh<PlaneGeometry, ShaderMaterial>;
  private clock = 0;

  constructor(private readonly files: [question: string, answer: string], color: string, private readonly side: 1 | -1) {
    super(136, 124);
    this.dial = new Mesh(
      new PlaneGeometry(168, 168),
      new ShaderMaterial({
        uniforms: { uClock: { value: 0 }, uColor: { value: new Color(color) }, uTime: { value: 0 } },
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
        vertexShader: 'varying vec2 vAt; void main() { vAt = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: /* glsl */ `
          uniform float uClock, uTime;
          uniform vec3 uColor;
          varying vec2 vAt;
          ${NOISE}
          float band(float r, float at, float width) {
            float soft = fwidth(r);
            return 1.0 - smoothstep(width - soft, width + soft, abs(r - at));
          }
          void main() {
            float r = length(vAt);
            float around = fract(atan(vAt.x, vAt.y) / 6.28318 + 1.0);
            float light = 0.0;
            for (int i = 0; i < 3; i++) {
              float at = 46.0 + float(i) * 8.0;
              float fill = clamp(uClock - float(i), 0.0, 1.0);
              float on = step(around, fill);
              float head = exp(-abs(around - fill) * 260.0) * step(0.001, fill) * step(fill, 0.999);
              light += band(r, at, 1.15) * (0.10 + 0.85 * on) + exp(-pow((r - at) / 3.2, 2.0)) * (0.16 * on + head);
            }
            // The answer: the dial turns into a voice.
            float speaking = smoothstep(3.0, 3.15, uClock) * (1.0 - smoothstep(6.4, 6.9, uClock));
            float slot = floor(around * 96.0);
            float loud = noise(vec2(slot * 0.37, uTime * 5.0)) * noise(vec2(slot * 0.11 + 4.0, uTime * 2.3));
            float reach = 65.5 + loud * 26.0;
            float bar = step(0.28, fract(around * 96.0)) * step(65.5, r) * (1.0 - smoothstep(reach - 0.6, reach, r));
            float pulse = exp(-pow((r - 62.0 - (uClock - 3.0) * 26.0) / 2.4, 2.0)) * step(3.0, uClock) * (1.0 - smoothstep(3.0, 3.8, uClock));
            vec3 color = uColor * (light + bar * speaking * 0.9 + pulse) + vec3(1.0) * light * 0.12;
            gl_FragColor = vec4(color, 1.0);
          }
        `,
      }),
    );
    this.dial.position.z = -14;
    this.group.add(this.dial, this.phone.group);
  }

  async load() {
    const [question, answer] = await Promise.all(this.files.map((name) => picture(`stage/${name}.webp`)));
    this.phone.show(question);
    this.phone.next(answer);
  }

  update({ time, delta, near, drift, pointer }: Frame) {
    if (near > 0.6) this.clock = (this.clock + delta) % 7.6;
    this.dial.material.uniforms.uClock.value = this.clock;
    this.dial.material.uniforms.uTime.value = time;
    this.phone.fade(smooth(3, 3.09, this.clock) * (1 - smooth(7.3, 7.39, this.clock)));
    const kick = Math.exp(-Math.max(this.clock - 3, 0) * 5) * (this.clock > 3 ? 1 : 0);
    this.phone.group.scale.setScalar(1 + kick * 0.035);
    this.phone.group.rotation.set(-0.02 - pointer.y * 0.1, this.side * -0.32 + pointer.x * 0.16 + drift * 1.5 + Math.sin(time * 0.5) * 0.05, this.side * 0.04);
    this.phone.group.position.y = Math.sin(time * 0.8) * 1.2;
    this.dial.rotation.set(-pointer.y * 0.12, this.side * -0.16 + pointer.x * 0.16, 0);
  }
}
