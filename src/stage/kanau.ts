import { ExtrudeGeometry, Group, Mesh, MeshStandardMaterial, ShaderMaterial, Texture } from 'three';
import { NOISE } from '../sky/glsl';
import type { Language } from '../data/copy';
import { drawn, picture, Prop, roundedRect, settle, sheet, type Frame } from './kit';
import { Phone } from './phone';

const CARD = { width: 40, height: 56 };
const CARDS = [
  { art: 'card-aurora', frame: 0, title: { en: ['See the northern', 'lights'], ja: ['オーロラを見る'] } },
  { art: 'card-fuji', frame: 1, title: { en: ['Climb Mount Fuji'], ja: ['富士山に登る'] } },
  { art: 'card-uyuni', frame: 0, title: { en: ['Stand on the Uyuni', 'salt flats'], ja: ['ウユニ塩湖に立つ'] } },
];

/** Foil that changes colour with the angle, like the cards in the app. */
const foil = (frame: number) =>
  new ShaderMaterial({
    uniforms: { uMap: { value: new Texture() }, uFrame: { value: frame }, uOn: { value: 0 } },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormal, vEye;
      void main() {
        vec4 p = modelViewMatrix * vec4(position, 1.0);
        vUv = uv;
        vNormal = normalMatrix * normal;
        vEye = -p.xyz;
        gl_Position = projectionMatrix * p;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uMap;
      uniform float uFrame, uOn;
      varying vec2 vUv;
      varying vec3 vNormal, vEye;
      ${NOISE}
      vec3 rainbow(float t) { return 0.5 + 0.5 * cos(6.2831 * (t + vec3(0.0, 0.33, 0.67))); }
      void main() {
        vec3 r = reflect(-normalize(vEye), normalize(vNormal));
        vec3 art = texture2D(uMap, vUv).rgb * uOn;
        float luma = dot(art, vec3(0.3, 0.59, 0.11));

        float wave = length(vUv - vec2(0.7, 0.55)) * 1.7 + r.x * 2.2 - r.y * 1.5;
        float band = pow(0.5 + 0.5 * sin(wave * 9.0), 3.0);
        float glitter = pow(noise(vUv * vec2(170.0, 238.0) + r.xy * 9.0), 9.0) * 2.4;
        vec3 color = art + rainbow(wave) * (0.05 + 0.24 * band + glitter * 0.4) * (0.18 + luma);

        // A bright streak where the light catches the card.
        float streak = exp(-pow((vUv.x + vUv.y * 0.6 - 0.8 + r.x * 3.2) / 0.10, 2.0));
        color += streak * 0.20;

        vec2 edge = min(vUv, 1.0 - vUv) * vec2(${CARD.width.toFixed(1)}, ${CARD.height.toFixed(1)});
        float border = 1.0 - smoothstep(0.0, 0.12, min(edge.x, edge.y) - mix(0.35, 1.7, uFrame));
        vec3 rim = mix(vec3(0.55, 0.62, 0.78) + streak * 0.5, 0.35 + 0.75 * rainbow(vUv.y * 0.9 + vUv.x * 0.5 + r.x * 2.0 - r.y), uFrame);
        gl_FragColor = vec4(mix(color, rim, border), 1.0);
      }
    `,
  });

/** Three wishes from the deck, floating out of the phone. */
export class Kanau extends Prop {
  private readonly phone = new Phone();
  private readonly cards = CARDS.map(({ frame }) => {
    const card = new Group();
    const face = new Mesh(sheet(CARD.width, CARD.height, 2.6), foil(frame));
    face.position.z = 0.46;
    const core = new Mesh(
      new ExtrudeGeometry(roundedRect(CARD.width, CARD.height, 2.6), { depth: 0.8, bevelEnabled: false, curveSegments: 10 }).translate(0, 0, -0.4),
      new MeshStandardMaterial({ color: '#8d90c9', metalness: 0.7, roughness: 0.35 }),
    );
    card.add(face, core);
    return { card, face };
  });

  constructor() {
    super(124, 116);
    this.group.add(this.phone.group, ...this.cards.map(({ card }) => card));
  }

  async load(language: Language) {
    const [screen] = await Promise.all([picture(`stage/kanau-${language}.webp`), document.fonts.load('600 40px Jost')]);
    this.phone.show(screen);
    await Promise.all(
      CARDS.map(async ({ art, title }, i) => {
        const { image } = await picture(`stage/${art}.webp`);
        const { uniforms } = this.cards[i].face.material;
        uniforms.uMap.value = drawn(560, 784, (c) => {
          c.drawImage(image as ImageBitmap, 0, 0, 560, 784);
          const shade = c.createLinearGradient(0, 540, 0, 784);
          shade.addColorStop(0, 'rgba(6,9,24,0)');
          shade.addColorStop(1, 'rgba(6,9,24,0.82)');
          c.fillStyle = shade;
          c.fillRect(0, 540, 560, 244);
          c.fillStyle = '#fff';
          c.font = language === 'ja' ? '700 46px "Zen Kaku Gothic New", "Hiragino Sans", sans-serif' : '600 50px Jost, sans-serif';
          const lines = title[language];
          lines.forEach((line, n) => c.fillText(line, 44, 738 - (lines.length - 1 - n) * 54));
        });
        uniforms.uOn.value = 1;
      }),
    );
  }

  update({ time, near, drift, pointer }: Frame) {
    this.phone.group.position.set(-27, Math.sin(time * 0.7) * 1.2, -16);
    this.phone.group.rotation.set(-0.03 - pointer.y * 0.06, 0.34 + pointer.x * 0.1 + drift * 1.2, 0.03);
    this.phone.group.scale.setScalar(0.94);
    const rest = [
      { x: 3.5, y: -3, z: 32, turn: -0.16, lean: -0.05, size: 0.92 },
      { x: 45.5, y: 28, z: 2, turn: -0.36, lean: -0.08, size: 0.87 },
      { x: 45, y: -28, z: 4, turn: -0.32, lean: 0.06, size: 0.87 },
    ];
    this.cards.forEach(({ card }, i) => {
      const out = settle((near - 0.35 - i * 0.12) / 0.4) * (near > 0.35 + i * 0.12 ? 1 : 0);
      const { x, y, z, turn, lean, size } = rest[i];
      const sway = Math.sin(time * 0.9 + i * 2.1);
      card.position.set(-18 + (x + 18) * out, y * out + sway * 1.6, -8 + (z + 8) * out);
      card.rotation.set(
        -pointer.y * 0.34 + Math.sin(time * 0.6 + i) * 0.09,
        turn + pointer.x * 0.42 + Math.sin(time * 0.75 + i * 1.7) * 0.2 + (1 - out) * 2.4,
        lean + sway * 0.02,
      );
      card.scale.setScalar(Math.max(out * size, 0.001));
    });
  }
}
