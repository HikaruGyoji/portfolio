import { CircleGeometry, CylinderGeometry, Group, Mesh, MeshStandardMaterial, SRGBColorSpace } from 'three';
import type { Language } from '../data/copy';
import { drawn, picture, Prop, smooth, type Frame } from './kit';
import { Phone } from './phone';

const COINS = [
  { sign: '¥', color: '#e9c46f' },
  { sign: '$', color: '#dfe4ee' },
  { sign: '€', color: '#e7a987' },
  { sign: '£', color: '#cfe0c8' },
];
const RADIUS = 12.5;
const THICK = 2.4;

const stamp = (sign: string, field: string, line: string) =>
  drawn(256, 256, (c) => {
    c.fillStyle = field;
    c.fillRect(0, 0, 256, 256);
    c.strokeStyle = line;
    c.lineWidth = 15;
    c.beginPath();
    c.arc(128, 128, 117, 0, 7);
    c.stroke();
    c.fillStyle = line;
    c.font = '700 158px "Helvetica Neue", Arial, sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'alphabetic';
    const { actualBoundingBoxAscent: up, actualBoundingBoxDescent: down } = c.measureText(sign);
    c.fillText(sign, 128, 128 + (up - down) / 2);
  });

/** Everyone pays in their own currency. The coins circle the phone until it settles the bill. */
export class Rakuwari extends Prop {
  private readonly phone = new Phone();
  private readonly coins: Group[];

  constructor() {
    super(136, 118);
    this.coins = COINS.map(({ sign, color }) => {
      const map = stamp(sign, '#ffffff', '#6d6a72');
      map.colorSpace = SRGBColorSpace;
      const metal = { color, metalness: 0.3, roughness: 0.46, envMapIntensity: 0.6 };
      const face = new MeshStandardMaterial({ ...metal, map, emissive: color, emissiveMap: map, emissiveIntensity: 0.22, bumpMap: stamp(sign, '#ffffff', '#303030'), bumpScale: 4 });
      const edge = new Mesh(new CylinderGeometry(RADIUS, RADIUS, THICK, 72, 1, true).rotateX(Math.PI / 2), new MeshStandardMaterial(metal));
      const disc = new CircleGeometry(RADIUS, 72);
      // The canvas runs top to bottom.
      disc.attributes.uv.array.forEach((v, k, uv) => k % 2 && (uv[k] = 1 - v));
      const front = new Mesh(disc, face);
      front.position.z = THICK / 2;
      const back = new Mesh(disc, face);
      back.position.z = -THICK / 2;
      back.rotation.y = Math.PI;
      const coin = new Group();
      coin.add(edge, front, back);
      return coin;
    });
    this.group.add(this.phone.group, ...this.coins);
  }

  async load(language: Language) {
    this.phone.show(await picture(`stage/rakuwari-${language}.webp`));
  }

  update({ time, near, drift, pointer }: Frame) {
    this.phone.group.rotation.set(-0.02 - pointer.y * 0.1, -0.34 + pointer.x * 0.16 + drift * 1.5 + Math.sin(time * 0.5) * 0.05, 0.04);
    this.phone.group.position.y = Math.sin(time * 0.8) * 1.2;
    this.coins.forEach((coin, i) => {
      const angle = time * 0.34 + (i / COINS.length) * Math.PI * 2 + drift * 2;
      const x = Math.cos(angle) * 54;
      const z = Math.sin(angle) * 44;
      coin.position.set(x, -z * 0.86 + Math.sin(time * 0.9 + i * 1.8) * 2, z);
      coin.rotation.set(0.12 - pointer.y * 0.2, Math.sin(time * 0.8 + i * 1.4) * 0.75 + pointer.x * 0.3, Math.sin(time * 0.5 + i) * 0.12);
      coin.scale.setScalar(Math.max(smooth(0.35 + i * 0.07, 0.75 + i * 0.07, near), 0.001));
    });
  }
}
