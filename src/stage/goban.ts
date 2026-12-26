import { BoxGeometry, CircleGeometry, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, SphereGeometry, SRGBColorSpace } from 'three';
import { clamp, drawn, Prop, type Frame } from './kit';

const SIZE = 9;
const CELL = 11;
const EDGE = 7;
const WIDE = (SIZE - 1) * CELL + EDGE * 2;
const DEEP = WIDE * 1.06;
/** Star points of a 9x9 board, in playing order. Good manners put the first stone in the upper right. */
export const STAR_POINTS: [column: number, row: number][] = [[6, 2], [2, 6], [6, 6], [2, 2], [4, 4]];

const wood = (width: number, height: number, lines: boolean) => {
  const texture = drawn(width, height, (c) => {
    c.fillStyle = '#d8a55c';
    c.fillRect(0, 0, width, height);
    let seed = 7;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 170; i++) {
      const x = random() * width;
      const bend = (random() - 0.5) * 26;
      c.strokeStyle = random() > 0.45 ? `rgba(122,70,22,${0.04 + random() * 0.13})` : `rgba(255,226,170,${0.04 + random() * 0.12})`;
      c.lineWidth = 0.6 + random() * 5;
      c.beginPath();
      c.moveTo(x, 0);
      c.bezierCurveTo(x + bend, height * 0.3, x - bend, height * 0.7, x + bend * 0.4, height);
      c.stroke();
    }
    if (!lines) return;
    const sx = width / WIDE;
    const sy = height / DEEP;
    const x = (i: number) => (EDGE + i * CELL) * sx;
    const y = (i: number) => (EDGE + i * CELL * 1.0 + ((DEEP - WIDE) * i) / (SIZE - 1)) * sy;
    c.strokeStyle = 'rgba(38,20,6,0.9)';
    c.fillStyle = 'rgba(38,20,6,0.95)';
    for (let i = 0; i < SIZE; i++) {
      c.lineWidth = i === 0 || i === SIZE - 1 ? 5 : 3;
      c.beginPath();
      c.moveTo(x(i), y(0));
      c.lineTo(x(i), y(SIZE - 1));
      c.moveTo(x(0), y(i));
      c.lineTo(x(SIZE - 1), y(i));
      c.stroke();
    }
    for (const [column, row] of STAR_POINTS) {
      c.beginPath();
      c.arc(x(column), y(row), 10, 0, 7);
      c.fill();
    }
  });
  texture.colorSpace = SRGBColorSpace;
  return texture;
};

/** A Go board, where the marked points are called stars. Each career move is a stone on one of them. */
export class Goban extends Prop {
  private readonly board = new Group();
  private readonly stones: { body: Group; shade: Mesh; drop: number; x: number; z: number }[];
  /** Index of the stone to lift, or -1. */
  raised = -1;

  constructor() {
    super(126, 112);
    // The sides get no reflections: the teal light of the room would turn the wood green.
    const plain = new MeshStandardMaterial({ map: wood(512, 128, false), roughness: 0.7, envMapIntensity: 0 });
    plain.emissiveMap = plain.map;
    plain.emissive.set('#4a3018');
    const top = new MeshStandardMaterial({ map: wood(1024, 1086, true), roughness: 0.5 });
    // The canvas runs top to bottom, the box maps bottom to top.
    top.map!.repeat.y = -1;
    top.map!.offset.y = 1;
    const slab = new Mesh(new BoxGeometry(WIDE, 11, DEEP), [plain, plain, top, plain, plain, plain]);
    slab.position.y = -5.5;
    this.board.add(slab);

    const soft = drawn(128, 128, (c) => {
      const shade = c.createRadialGradient(64, 64, 18, 64, 64, 64);
      shade.addColorStop(0, 'rgba(30,14,2,0.72)');
      shade.addColorStop(1, 'rgba(30,14,2,0)');
      c.fillStyle = shade;
      c.fillRect(0, 0, 128, 128);
    });
    const shape = new SphereGeometry(5.1, 48, 24);
    const black = new MeshStandardMaterial({ color: '#17191f', roughness: 0.36, envMapIntensity: 1.1 });
    const white = new MeshStandardMaterial({ color: '#f1eee4', roughness: 0.2 });
    this.stones = STAR_POINTS.map(([column, row], i) => {
      const body = new Group();
      const stone = new Mesh(shape, i % 2 ? white : black);
      stone.scale.y = 0.46;
      const label = drawn(128, 128, (c) => {
        c.fillStyle = i % 2 ? '#17191f' : '#ffffff';
        c.font = '600 92px Jost, sans-serif';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillText(String(i + 1), 64, 70);
      });
      const number = new Mesh(new CircleGeometry(3.6, 32), new MeshBasicMaterial({ map: label, transparent: true, depthWrite: false, toneMapped: false }));
      number.geometry.attributes.uv.array.forEach((_, k, uv) => k % 2 && (uv[k] = 1 - uv[k]));
      number.rotation.x = -Math.PI / 2;
      number.position.y = 2.42;
      body.add(stone, number);
      const shade = new Mesh(new PlaneGeometry(17, 17), new MeshBasicMaterial({ map: soft, transparent: true, depthWrite: false }));
      shade.rotation.x = -Math.PI / 2;
      const x = -WIDE / 2 + EDGE + column * CELL;
      const z = -DEEP / 2 + EDGE + row * CELL + ((DEEP - WIDE) * row) / (SIZE - 1);
      shade.position.set(x + 1.2, 0.06, z + 1);
      this.board.add(shade, body);
      return { body, shade, drop: 0, x, z };
    });
    this.group.add(this.board);
  }

  async load() {}

  update({ time, delta, near, drift, progress, pointer }: Frame) {
    this.board.rotation.set(0.92 - pointer.y * 0.06 + (1 - near) * 0.3, -0.34 + pointer.x * 0.1 + drift * 0.9, 0, 'XYZ');
    this.board.position.y = -4 + Math.sin(time * 0.6) * 0.8;
    this.stones.forEach((stone, i) => {
      // One stone after another, never two at once.
      const placed = near > 0.72 && progress >= (i / this.stones.length) * 0.82 - 0.001 && (i === 0 || this.stones[i - 1].drop > 0.7);
      stone.drop = clamp(stone.drop + (placed ? delta * 2.6 : -delta * 2.2));
      const fall = 1 - (1 - stone.drop) ** 3;
      const raised = this.raised === i ? 5 : 0;
      const height = 2.35 + (1 - fall) * 46 + raised;
      stone.body.position.set(stone.x, stone.body.position.y + (height - stone.body.position.y) * (raised || stone.drop === 1 ? 0.2 : 1), stone.z);
      stone.body.scale.setScalar(Math.max(clamp(stone.drop * 4), 0.001));
      const shade = stone.shade.material as MeshBasicMaterial;
      shade.opacity = fall ** 3 * (raised ? 0.5 : 1);
    });
  }
}
