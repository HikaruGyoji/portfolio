import { BufferGeometry, Color, ExtrudeGeometry, Float32BufferAttribute, Group, LineBasicMaterial, LineSegments, Mesh, MeshBasicMaterial, MeshStandardMaterial } from 'three';
import type { Language } from '../data/copy';
import { clamp, drawn, mix, picture, Prop, roundedRect, sheet, smooth, type Frame } from './kit';
import { Phone } from './phone';

const NOTE = { width: 21, height: 15 };
const PAPER = ['#ffffff', '#e4e7ff', '#fff2c2', '#ffffff', '#dff5ea', '#e4e7ff', '#fff2c2', '#ffffff'];
const CYCLE = 11;
/** Where the notes drift: around the phone, far enough not to cut through it as they turn. */
const LOOSE = [[47, 20, -14], [39, 46, 17], [-39, 41, 25], [-53, 10, 17], [-55, -22, 23], [-39, -45, 25], [41, -41, 19], [56, -13, 27]];

/** Notes drift around the phone, then fall into order. */
export class Hiramevo extends Prop {
  private readonly phone = new Phone();
  private readonly notes: { body: Group; loose: number[]; tidy: number[] }[];
  private readonly links: LineSegments<BufferGeometry, LineBasicMaterial>;

  constructor() {
    super(132, 116);
    this.notes = PAPER.map((color, i) => {
      const body = new Group();
      const paper = drawn(336, 240, (c) => {
        c.fillStyle = color;
        c.fillRect(0, 0, 336, 240);
        c.fillStyle = '#4f5fe8';
        c.beginPath();
        c.arc(42, 48, 13, 0, 7);
        c.fill();
        c.fillStyle = 'rgba(26,26,34,0.78)';
        c.fillRect(70, 40, 150 + ((i * 37) % 80), 16);
        c.fillStyle = 'rgba(26,26,34,0.28)';
        for (let line = 0; line < 3; line++) c.fillRect(30, 98 + line * 38, 276 - ((i * 53 + line * 71) % 120), 13);
      });
      const face = new Mesh(sheet(NOTE.width, NOTE.height, 2.2), new MeshBasicMaterial({ map: paper, toneMapped: false }));
      face.position.z = 0.36;
      const core = new Mesh(
        new ExtrudeGeometry(roundedRect(NOTE.width, NOTE.height, 2.2), { depth: 0.6, bevelEnabled: false, curveSegments: 8 }).translate(0, 0, -0.3),
        new MeshStandardMaterial({ color, roughness: 0.8 }),
      );
      body.add(face, core);
      return {
        body,
        loose: [...LOOSE[i], Math.sin(i * 2.1) * 0.5, Math.cos(i * 1.7) * 0.6, Math.sin(i * 3.3) * 0.5],
        tidy: [i % 2 ? 53 : 29.5, 30 - Math.floor(i / 2) * 19.5, 14, 0, -0.16, 0],
      };
    });
    this.links = new LineSegments(new BufferGeometry(), new LineBasicMaterial({ color: new Color('#8d9aff'), transparent: true, depthWrite: false, toneMapped: false }));
    this.links.frustumCulled = false;
    this.links.geometry.setAttribute('position', new Float32BufferAttribute(new Float32Array(PAPER.length * 6), 3));
    this.group.add(this.phone.group, this.links, ...this.notes.map(({ body }) => body));
  }

  async load(language: Language) {
    this.phone.show(await picture(`stage/hiramevo-${language}.webp`));
  }

  update({ time, near, drift, pointer }: Frame) {
    const t = time % CYCLE;
    const lines = this.links.geometry.attributes.position;
    const order = smooth(4, 6, t) * (1 - smooth(9.4, 10.8, t));
    this.phone.group.position.set(mix(0, -24, order), Math.sin(time * 0.8) * 1.2, 0);
    this.phone.group.rotation.set(-0.02 - pointer.y * 0.1, 0.24 + pointer.x * 0.16 + drift * 1.5, 0.02);

    this.notes.forEach(({ body, loose, tidy }, i) => {
      const wait = i * 0.09;
      const go = smooth(4 + wait, 5.3 + wait, t) * (1 - smooth(9.2 + wait, 10.3 + wait, t));
      const lift = Math.sin(go * Math.PI) * 28;
      const wander = 1 - go;
      const at = loose.map((value, k) => mix(value, tidy[k], go));
      body.position.set(
        at[0] + Math.sin(time * 0.5 + i * 1.9) * 3.5 * wander + pointer.x * 3 * wander,
        at[1] + Math.cos(time * 0.43 + i * 2.6) * 3.5 * wander + pointer.y * 2 * wander,
        at[2] + lift,
      );
      body.rotation.set(at[3] + Math.sin(time * 0.6 + i) * 0.2 * wander, at[4] + Math.cos(time * 0.5 + i * 2) * 0.25 * wander, at[5]);
      body.scale.setScalar(Math.max(smooth(0.35 + i * 0.04, 0.8 + i * 0.03, near), 0.001));
      const next = this.notes[(i + 1) % this.notes.length].body.position;
      // The links run behind the phone.
      lines.setXYZ(i * 2, body.position.x, body.position.y, Math.min(body.position.z, 0) - 11);
      lines.setXYZ(i * 2 + 1, next.x, next.y, Math.min(next.z, 0) - 11);
    });
    lines.needsUpdate = true;
    this.links.material.opacity = clamp(near * 2 - 1) * 0.5 * (1 - order);
  }
}
