import {
  AdditiveBlending, CanvasTexture, Color, DoubleSide, Group, LinearFilter, LinearMipmapLinearFilter, Mesh, MeshBasicMaterial, PlaneGeometry,
  PMREMGenerator, Scene, Shape, ShapeGeometry, Sprite, SpriteMaterial, Texture, VideoTexture, type Vector2, type WebGLRenderer,
} from 'three';
import type { Language } from '../data/copy';

export interface Frame {
  time: number;
  delta: number;
  /** 0 while the star is far away, 1 when the reader has arrived. */
  near: number;
  /** -1 on the way in, 0 at the star, 1 on the way out. */
  drift: number;
  /** Scroll progress inside the section, 0 to 1. */
  progress: number;
  /** Pointer position, -1 to 1 on both axes, y up. */
  pointer: Vector2;
}

/** Something that unfolds from a star. Built around the origin; the stage scales it to its place on the page. */
export abstract class Prop {
  readonly group = new Group();
  constructor(readonly width: number, readonly height: number) {}
  abstract update(frame: Frame): void;
  /** Called once when the reader comes close, and again when the language changes. */
  abstract load(language: Language): Promise<void>;
}

export const clamp = (x: number, a = 0, b = 1) => Math.min(Math.max(x, a), b);
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
/** Overshoots a little before it settles. */
export const settle = (t: number) => 1 + 2.2 * (clamp(t) - 1) ** 3 + 1.2 * (clamp(t) - 1) ** 2;

export const file = (path: string) => `${import.meta.env.BASE_URL}static/${path}`;

function prepare(texture: Texture) {
  // Screens and artwork are shown exactly as they are, so no colour conversion.
  texture.flipY = false;
  texture.generateMipmaps = true;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.magFilter = LinearFilter;
  texture.anisotropy = 8;
  texture.needsUpdate = true;
  return texture;
}

const textures = new Map<string, Promise<Texture>>();
/** Loads a picture. The first row is v = 0, like in CSS. */
export function picture(path: string): Promise<Texture> {
  let loading = textures.get(path);
  if (!loading) {
    loading = fetch(file(path))
      .then((response) => response.blob())
      .then((blob) => createImageBitmap(blob))
      .then((bitmap) => prepare(new Texture(bitmap)));
    textures.set(path, loading);
  }
  return loading;
}

/** A muted loop. Until it really plays, the still picture stays on screen. */
export class Clip {
  readonly element = document.createElement('video');
  readonly texture: VideoTexture;
  playing = false;

  constructor(path: string) {
    Object.assign(this.element, { src: file(path), muted: true, loop: true, playsInline: true, preload: 'auto' });
    this.texture = new VideoTexture(this.element);
    this.texture.flipY = false;
    this.element.addEventListener('timeupdate', () => (this.playing = true), { once: true });
  }

  run(on: boolean) {
    if (on === this.element.paused) {
      if (on) this.element.play().catch(() => undefined);
      else this.element.pause();
    }
  }
}

export function drawn(width: number, height: number, paint: (context: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  paint(canvas.getContext('2d')!);
  return prepare(new CanvasTexture(canvas));
}

export function roundedRect(width: number, height: number, radius: number) {
  const [x, y, r] = [width / 2, height / 2, radius];
  const shape = new Shape();
  shape.moveTo(-x + r, -y).lineTo(x - r, -y).absarc(x - r, -y + r, r, -Math.PI / 2, 0, false);
  shape.lineTo(x, y - r).absarc(x - r, y - r, r, 0, Math.PI / 2, false);
  shape.lineTo(-x + r, y).absarc(-x + r, y - r, r, Math.PI / 2, Math.PI, false);
  shape.lineTo(-x, -y + r).absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5, false);
  return shape;
}

/** A flat rounded sheet whose picture starts at the top left. */
export function sheet(width: number, height: number, radius: number) {
  const geometry = new ShapeGeometry(roundedRect(width, height, radius), 14);
  const { position, uv } = geometry.attributes;
  for (let i = 0; i < position.count; i++) uv.setXY(i, position.getX(i) / width + 0.5, 0.5 - position.getY(i) / height);
  return geometry;
}

let glowTexture: Texture | undefined;
/** A soft light, for sparks and halos. */
export function glow(color: Color, size: number, opacity = 1) {
  glowTexture ??= drawn(128, 128, (c) => {
    const light = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    light.addColorStop(0, 'rgba(255,255,255,1)');
    light.addColorStop(0.12, 'rgba(255,255,255,0.75)');
    light.addColorStop(0.35, 'rgba(255,255,255,0.2)');
    light.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = light;
    c.fillRect(0, 0, 128, 128);
  });
  const sprite = new Sprite(new SpriteMaterial({ map: glowTexture, color, opacity, blending: AdditiveBlending, depthWrite: false, transparent: true, toneMapped: false }));
  sprite.scale.setScalar(size);
  return sprite;
}

/** A dark studio with a few soft lights, reflected in metal and glass. The colours come from the aurora. */
export function studio(renderer: WebGLRenderer) {
  const room = new Scene();
  room.background = new Color(0.012, 0.018, 0.035);
  const light = (color: string, power: number, w: number, h: number, x: number, y: number, z: number) => {
    const panel = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ color: new Color(color).multiplyScalar(power), side: DoubleSide }));
    panel.position.set(x, y, z);
    panel.lookAt(0, 0, 0);
    room.add(panel);
  };
  light('#eaf2ff', 9, 5, 7, -6, 5, 5);
  light('#ffffff', 5, 9, 2, 0, 9, 1);
  light('#53dccb', 6, 2, 9, 8, 0, 1);
  light('#a78bfa', 7, 2, 9, -8, -1, -3);
  light('#7aa2ff', 2, 12, 5, 0, -8, 3);
  const generator = new PMREMGenerator(renderer);
  const { texture } = generator.fromScene(room, 0.035);
  generator.dispose();
  return texture;
}
