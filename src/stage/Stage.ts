import { DirectionalLight, Mesh, MeshStandardMaterial, PerspectiveCamera, Scene, Vector2, type Texture, type WebGLRenderer } from 'three';
import type { Language } from '../data/copy';
import type { Box } from '../sky/view';
import { Goban } from './goban';
import { Hiiter } from './hiiter';
import { Hiramevo } from './hiramevo';
import { Kanau } from './kanau';
import { studio, type Frame, type Prop } from './kit';
import { Pace } from './pace';
import { Rakuwari } from './rakuwari';
import { Wobbly } from './wobbly';

const DISTANCE = 1900;

const make: Record<string, () => Prop> = {
  hiiter: () => new Hiiter(),
  kanau: () => new Kanau(),
  'pace-ko': () => new Pace(['pace-ko-home', 'pace-ko-answer'], '#ff4f74', -1),
  pace: () => new Pace(['pace-home', 'pace-answer'], '#3f93ff', 1),
  hiramevo: () => new Hiramevo(),
  wobbly: () => new Wobbly(),
  rakuwari: () => new Rakuwari(),
  experience: () => new Goban(),
};

/** The 3D objects in front of the sky. One unit is one CSS pixel at the depth of the page. */
export class Stage {
  private readonly scene = new Scene();
  private readonly camera = new PerspectiveCamera(30, 1, 300, 5000);
  private readonly props = new Map<string, Prop>();
  private readonly room: Texture;
  private language: Language = 'en';

  constructor(renderer: WebGLRenderer) {
    this.room = studio(renderer);
    this.camera.position.z = DISTANCE;
    const key = new DirectionalLight('#f2f6ff', 1.7);
    key.position.set(-0.6, 1, 1.1);
    const fill = new DirectionalLight('#d3f5ef', 0.42);
    fill.position.set(1, 0.1, 0.4);
    this.scene.add(key, fill);
  }

  resize(size: Vector2) {
    this.camera.fov = (Math.atan(size.y / 2 / DISTANCE) * 360) / Math.PI;
    this.camera.aspect = size.x / size.y;
    this.camera.updateProjectionMatrix();
  }

  speak(language: Language) {
    if (language === this.language) return;
    this.language = language;
    this.props.forEach((prop) => prop.load(language));
  }

  has = (id: string) => id in make;

  /** Builds an object ahead of time, so it is ready when the reader arrives. */
  prepare(id: string) {
    let prop = this.props.get(id);
    if (!prop && make[id]) {
      prop = make[id]();
      prop.group.visible = false;
      // Set per material, because the shared scene environment ignores envMapIntensity.
      prop.group.traverse((item) => {
        if (!(item instanceof Mesh)) return;
        for (const material of [item.material].flat()) if (material instanceof MeshStandardMaterial) material.envMap = this.room;
      });
      prop.load(this.language);
      this.props.set(id, prop);
      this.scene.add(prop.group);
    }
    return prop;
  }

  place(id: string, box: Box, x: number, y: number, zoom: number, frame: Frame) {
    const prop = this.prepare(id);
    if (!prop) return;
    prop.group.visible = frame.near > 0.004;
    if (!prop.group.visible) {
      if (prop.group.userData.awake) prop.update(frame);
      prop.group.userData.awake = false;
      return;
    }
    prop.group.userData.awake = true;
    const fit = Math.min(box.width / prop.width, box.height / prop.height);
    prop.group.position.set(x, y, 0);
    prop.group.scale.setScalar(fit * zoom);
    prop.update(frame);
  }

  hide() {
    this.props.forEach((prop) => (prop.group.visible = false));
  }

  get empty() {
    return [...this.props.values()].every((prop) => !prop.group.visible);
  }

  get goban() {
    return this.props.get('experience') as Goban | undefined;
  }

  render(renderer: WebGLRenderer) {
    if (!this.empty) renderer.render(this.scene, this.camera);
  }
}
