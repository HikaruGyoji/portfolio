import { BufferGeometry, BufferGeometryLoader, Group, Mesh, MeshStandardMaterial } from 'three';
import { Clip, file, picture, Prop, type Frame } from './kit';
import { Phone } from './phone';

/** A tower that never quite falls, built from the models in the game. Tilt it with the pointer. */
export class Wobbly extends Prop {
  private readonly phone = new Phone(true);
  private readonly material = new MeshStandardMaterial({ vertexColors: true, roughness: 0.8, envMapIntensity: 0.2 });
  private readonly tower = [
    { name: 'crate', scale: 33, height: 16.5 },
    { name: 'crate-strong', scale: 23, height: 13.8 },
    { name: 'rabbit', scale: 13, height: 26 },
  ].map((floor) => ({ ...floor, body: new Mesh(new BufferGeometry(), this.material), angle: 0, speed: 0 }));
  private readonly stack = new Group();
  private readonly table = new Group();
  private clip?: Clip;
  private models?: Promise<void>;

  constructor() {
    super(116, 118);
    // It is always a bright day in the game, so the toys carry some light of their own colour.
    this.material.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb * 0.5;');
    };
    // Hidden until the shapes arrive. three.js keeps a material flat if it first meets a shape without normals.
    this.stack.visible = false;
    this.stack.add(...this.tower.map(({ body }) => body));
    this.table.add(this.phone.group, this.stack);
    this.table.position.y = -24;
    this.group.add(this.table);
  }

  private async build() {
    const models = await (await fetch(file('stage/wobbly.json'))).json();
    const loader = new BufferGeometryLoader();
    for (const { name, scale, body } of this.tower) {
      body.geometry = loader.parse(models[name]);
      body.scale.setScalar(scale);
    }
    this.stack.visible = true;
  }

  async load() {
    this.clip ??= new Clip('stage/wobbly.mp4');
    this.models ??= this.build();
    this.phone.show(await picture('stage/wobbly.webp'), 16 / 9);
  }

  update({ time, delta, near, drift, pointer }: Frame) {
    const tilt = Math.sin(time * 1.15) * 0.07 + Math.sin(time * 0.47) * 0.04 - pointer.x * 0.13;
    this.table.rotation.set(0.1 - pointer.y * 0.08, -0.2 + pointer.x * 0.12 + drift * 1.4, tilt);

    // Each floor follows the one below, a little late and a little too far.
    const step = Math.min(delta, 0.04);
    let below = -tilt * 0.4;
    let x = 0;
    let y = 26.4;
    this.tower.forEach((floor, i) => {
      floor.speed += ((below * 1.35 - floor.angle) * 62 - floor.speed * 5.4) * step;
      floor.angle += floor.speed * step;
      x += (floor.angle - below) * -9;
      floor.body.position.set(x, y, 0);
      floor.body.rotation.set(0, 0.16 + i * 0.12, floor.angle, 'ZYX');
      x -= Math.sin(floor.angle) * floor.height;
      y += Math.cos(floor.angle) * floor.height;
      below = floor.angle;
    });

    this.clip?.run(near > 0.5);
    if (this.clip?.playing) this.phone.show(this.clip.texture, 848 / 478);
  }
}
