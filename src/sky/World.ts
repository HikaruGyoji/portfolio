import { Camera, Color, NeutralToneMapping, Scene, Vector2, Vector3, WebGLRenderer } from 'three';
import type { Language } from '../data/copy';
import { apps } from '../data/apps';
import { clamp, mix, smooth } from '../stage/kit';
import { Stage } from '../stage/Stage';
import { above, fromHorizontal, POLE } from './astro';
import { Backdrop } from './backdrop';
import { Beacons, type Beacon } from './beacons';
import { CASSIOPEIA, DRACO, FIGURES, starDirection, type Figure, type StarName } from './catalog';
import { loadBinary } from './data';
import { Lines } from './lines';
import { Starfield } from './starfield';
import { EYE_HEIGHT, Terrain } from './terrain';
import { Trails } from './trails';
import { applyView, between, facing, frame, type Box, type View } from './view';

/** Everything about the sky that changes from section to section. */
interface Mood {
  aurora: number;
  /** Faintest star shown, in magnitudes. */
  limit: number;
  glow: Color;
  dipper: number;
  cassiopeia: number;
  draco: number;
  trails: number;
  /** The mountains and the town: 1 in full view, 0 as a silhouette. */
  land: number;
}

interface Stop {
  id: string;
  pin: HTMLElement;
  /** Scroll range in which the reader is at this stop. */
  from: number;
  to: number;
  box: Box;
  view: View;
  mood: Mood;
  focus: Vector3;
  /** On phones a section scrolls by, and its object has to scroll with it. */
  scrolls: boolean;
  labels: { element: HTMLElement; direction: Vector3; width: number }[];
  /** Threads from a star down to the card that hangs from it. */
  strings: { path: SVGPathElement; direction: Vector3; x: number; y: number }[];
}

const NIGHT: Mood = { aurora: 0.1, limit: 6.6, glow: new Color(0, 0, 0), dipper: 0, cassiopeia: 0, draco: 0, trails: 0, land: 0 };
const mood = (changes: Partial<Mood>): Mood => ({ ...NIGHT, ...changes });
const copyMood = (m: Mood): Mood => ({ ...m, glow: m.glow.clone() });
const mixMood = (a: Mood, b: Mood, t: number, target: Mood) => {
  for (const key of ['aurora', 'limit', 'dipper', 'cassiopeia', 'draco', 'trails', 'land'] as const) target[key] = mix(a[key], b[key], t);
  target.glow.lerpColors(a.glow, b.glow, t);
  return target;
};
const newView = (): View => ({ facing: facing(new Vector3(0, 0, -1)), focal: 1000, x: 0, y: 0 });
const copyView = (v: View): View => ({ ...v, facing: v.facing.clone() });

const SKILLS_SKY = fromHorizontal(40, 56);
const POLARIS = starDirection('Polaris');

/** Runs the sky: reads the scroll position, flies the camera, and draws everything. */
export class World {
  private readonly renderer: WebGLRenderer;
  private readonly stage: Stage;
  private readonly camera = new Camera();
  private readonly size = new Vector2(1, 1);
  private readonly backdrop = new Backdrop();
  private readonly sky = new Scene();
  private readonly ground = new Scene();
  private readonly trails: Trails;
  private readonly lines: Record<Figure, Lines>;
  private readonly beacons: Beacons;
  private readonly groups: Record<string, Beacon[]>;

  private stops: Stop[] = [];
  private position = 0;
  private readonly view = newView();
  private readonly mood = copyMood(NIGHT);
  /** After a jump (menu links), the camera flies straight from here instead of passing every star. */
  private leap: { view: View; mood: Mood; start: number } | null = null;

  private readonly pointer = new Vector2();
  private readonly pointerTarget = new Vector2();
  private time = 0;
  private last = 0;
  private frameId = 0;
  private gathered = { from: -99, hold: 0 };
  private intro: number;
  private ratio = 1;
  private readonly slow = { frames: 0, sum: 0, level: 0 };
  private readonly watcher: ResizeObserver;
  private readonly projected = new Vector3();
  /** Star under the pointer or in focus. It shines brighter. */
  highlight: StarName | null = null;

  static async create(canvas: HTMLCanvasElement, language: Language, playIntro: boolean) {
    const base = `${import.meta.env.BASE_URL}static/sky/`;
    const [stars, terrain] = await Promise.all([loadBinary(`${base}stars.bin`), loadBinary(`${base}terrain.bin`)]);
    return new World(canvas, new Starfield(stars), new Terrain(terrain, canvas.clientWidth < 700 ? 2 : 1), language, playIntro);
  }

  private constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly stars: Starfield,
    private readonly terrain: Terrain,
    language: Language,
    playIntro: boolean,
  ) {
    this.renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.autoClear = false;
    this.renderer.toneMapping = NeutralToneMapping;
    this.camera.position.set(0, EYE_HEIGHT, 0);
    this.stage = new Stage(this.renderer);
    this.stage.speak(language);
    this.intro = playIntro ? 0 : 99;

    const teal = new Color('#2dd4bf');
    const violet = new Color('#a78bfa');
    const draw = (figure: Figure) => new Lines(FIGURES[figure].map(([a, b]) => [starDirection(a), starDirection(b)]), teal, violet);
    this.lines = { dipper: draw('dipper'), cassiopeia: draw('cassiopeia'), draco: draw('draco') };

    const light = (star: StarName, color: string): Beacon => ({ star, color: new Color(color), size: 40, light: 0 });
    this.groups = {
      dipper: apps.map((app) => light(app.star, app.light)),
      cassiopeia: CASSIOPEIA.map((star) => light(star, '#c4b5fd')),
      draco: DRACO.map((star) => light(star, '#99f6e4')),
      polaris: [light('Polaris', '#dbeafe')],
    };
    this.beacons = new Beacons(Object.values(this.groups).flat());
    this.trails = new Trails(stars.points.geometry);
    this.sky.add(...Object.values(this.lines).map(({ mesh }) => mesh), this.trails.mesh, stars.points, this.beacons.mesh);
    this.ground.add(terrain.group);

    this.watcher = new ResizeObserver(() => this.measure());
    this.watcher.observe(document.body);
    this.watcher.observe(canvas);
    addEventListener('pointermove', this.point, { passive: true });
    document.addEventListener('visibilitychange', this.wake);
    this.measure();
    this.position = this.locate();
    this.wake();
  }

  dispose() {
    cancelAnimationFrame(this.frameId);
    this.watcher.disconnect();
    removeEventListener('pointermove', this.point);
    document.removeEventListener('visibilitychange', this.wake);
    this.renderer.dispose();
  }

  speak(language: Language) {
    this.stage.speak(language);
    this.measure();
  }

  /** The stars come together as 光 for a moment. */
  gather() {
    if (this.time - this.gathered.from > 5.5) this.gathered = { from: this.time, hold: 1.6 };
  }

  raiseStone(index: number) {
    if (this.stage.goban) this.stage.goban.raised = index;
  }

  private readonly point = (event: PointerEvent) => {
    if (event.pointerType === 'mouse') this.pointerTarget.set((event.clientX / innerWidth) * 2 - 1, 1 - (event.clientY / innerHeight) * 2);
  };

  private readonly wake = () => {
    cancelAnimationFrame(this.frameId);
    if (document.hidden) return;
    this.last = performance.now();
    this.frameId = requestAnimationFrame(this.tick);
  };

  /** Reads where the sections are, and works out what the camera has to do at each of them. */
  private measure() {
    const { clientWidth: w, clientHeight: h } = this.canvas;
    if (!w || !h) return;
    if (this.size.x !== w || this.size.y !== h) {
      this.size.set(w, h);
      this.setRatio();
      this.stage.resize(this.size);
      const sized = [...Object.values(this.lines), this.beacons, this.terrain, this.trails];
      sized.forEach(({ uniforms }) => uniforms.uSize.value.copy(this.size));
    }

    this.stops = [...document.querySelectorAll<HTMLElement>('[data-stop]')].map((section) => {
      const id = section.dataset.stop!;
      const pin = section.querySelector<HTMLElement>('[data-pin]') ?? section;
      const outer = section.getBoundingClientRect();
      const inner = pin.getBoundingClientRect();
      const slotted = pin.querySelector<HTMLElement>('[data-slot]');
      const slot = slotted?.getBoundingClientRect() ?? inner;
      const from = outer.top + scrollY;
      const box: Box = {
        x: slot.left + slot.width / 2 - w / 2,
        y: h / 2 - (slot.top - inner.top + slot.height / 2),
        width: slot.width,
        height: slot.height,
      };
      const labels = [...pin.querySelectorAll<HTMLElement>('[data-star]')].map((element) => ({
        element,
        direction: starDirection(element.dataset.star as StarName),
        width: (element.firstElementChild as HTMLElement).offsetWidth,
      }));
      const strings = [...pin.querySelectorAll<SVGPathElement>('[data-string]')].map((path) => {
        const star = path.dataset.string as StarName;
        const card = pin.querySelector(`[data-hang="${star}"]`)!.getBoundingClientRect();
        return { path, direction: starDirection(star), x: card.left + card.width / 2 - inner.left, y: card.top - inner.top };
      });
      const scrolls = !!slotted && getComputedStyle(pin).position !== 'sticky';
      return { id, pin, from, to: Math.max(from, from + outer.height - innerHeight), box, scrolls, labels, strings, ...this.compose(id, box) };
    });
  }

  private compose(id: string, box: Box): Pick<Stop, 'view' | 'mood' | 'focus'> {
    const { x: w, y: h } = this.size;
    const small = w < 700;
    const wide = Math.min(1.05 * w, 1.65 * h);
    const look = (focus: Vector3, focal: number, up?: Vector3): View => ({ facing: facing(focus, up), focal, x: box.x, y: box.y });

    const app = apps.find((item) => item.id === id);
    if (app) {
      const focus = starDirection(app.star);
      const glow = new Color(app.color).multiplyScalar(0.34);
      return { focus, view: look(focus, small ? 1500 : 2.7 * Math.min(w, 1.5 * h)), mood: mood({ aurora: 0.12, limit: 8, dipper: 1, glow }) };
    }
    switch (id) {
      case 'experience': {
        // On tall screens the camera looks up further, to keep the horizon out of the picture.
        const focal = wide * 1.1;
        const focus = fromHorizontal(62, Math.max(34, above(h / 2 + box.y, focal) + 4));
        return { focus, view: look(focus, focal), mood: mood({ aurora: 0, limit: 6.4, glow: new Color('#d8954a').multiplyScalar(0.16) }) };
      }
      case 'skills':
        return { focus: SKILLS_SKY, view: { ...look(SKILLS_SKY, wide * 1.1), x: 0, y: 0 }, mood: mood({ aurora: 0, limit: 5.8 }) };
      case 'cassiopeia':
        return { focus: starDirection('Navi'), view: frame(CASSIOPEIA.map(starDirection), box, POLE), mood: mood({ limit: 7.4, cassiopeia: 1 }) };
      case 'draco':
        return { focus: starDirection('Thuban'), view: frame(DRACO.map(starDirection), box), mood: mood({ aurora: 0.55, limit: 6.8, draco: 1, land: 0.3 }) };
      case 'contact': {
        // Wide enough for Polaris and the mountains in one picture.
        const horizon = 0.12 * h;
        const focal = clamp((box.y + h / 2 - horizon) / Math.tan(0.87), 240, 900);
        return { focus: POLARIS, view: look(POLE, focal), mood: mood({ aurora: 0.35, limit: 6.2, trails: 1, land: 1 }) };
      }
      default: {
        // The first screen: looking north across the harbour, camera level.
        const g = small ? 0.4 * w : 0.3 * h;
        this.stars.uniforms.uGlyph.value.set(small ? 0 : 0.42, small ? -0.06 : 0.14, (g * 2) / w, (g * 2) / h);
        return {
          focus: fromHorizontal(small ? -1.5 : -11.3, 0),
          // On phones the shore keeps its distance to the end of the section, below the words.
          view: { facing: facing(fromHorizontal(small ? -1.5 : -11.3, 0)), focal: small ? 1.95 * w : wide, x: 0, y: small ? box.y - box.height / 2 + 118 : -0.345 * h },
          mood: mood({ aurora: 1, limit: 6.7, dipper: 1, land: 1 }),
        };
      }
    }
  }

  private setRatio() {
    this.ratio = Math.min(devicePixelRatio, [2, 1.5, 1][this.slow.level]);
    this.renderer.setPixelRatio(this.ratio);
    this.renderer.setSize(this.size.x, this.size.y, false);
    this.backdrop.resize(this.size.clone().multiplyScalar(this.ratio), [380_000, 220_000, 120_000][this.slow.level]);
    this.stars.uniforms.uPixelRatio.value = this.ratio;
  }

  /** Scroll position as a number of stops: 2 is the third stop, 2.5 is halfway to the next. */
  private locate() {
    const y = scrollY;
    const next = this.stops.findIndex((stop) => y <= stop.to);
    if (next < 0) return this.stops.length - 1;
    const stop = this.stops[next];
    if (next === 0 || y >= stop.from) return next;
    const before = this.stops[next - 1];
    return next - 1 + smooth(0.1, 0.9, (y - before.to) / (stop.from - before.to));
  }

  /** How far a section has scrolled past the place its view was made for. */
  private lift({ scrolls, from, to }: Stop) {
    return scrolls ? clamp(scrollY - from, -this.size.y, to - from) : 0;
  }

  private project(direction: Vector3) {
    const p = this.projected.copy(direction).transformDirection(this.camera.matrixWorldInverse).applyMatrix4(this.camera.projectionMatrix);
    return { x: (p.x * this.size.x) / 2, y: (p.y * this.size.y) / 2 };
  }

  private readonly tick = (now: number) => {
    this.frameId = requestAnimationFrame(this.tick);
    const delta = Math.min((now - this.last) / 1000, 0.1);
    this.last = now;
    this.time += delta;
    this.watchSpeed(delta);
    if (!this.stops.length) return;

    this.fly(delta);
    const gather = this.gatherAmount(delta);
    this.light(gather);
    this.act(delta);
    this.label(gather);

    this.backdrop.render(this.renderer);
    this.renderer.render(this.sky, this.camera);
    this.renderer.clearDepth();
    if (this.terrain.group.visible) {
      this.renderer.render(this.ground, this.camera);
      this.renderer.clearDepth();
    }
    this.stage.render(this.renderer);
  };

  private fly(delta: number) {
    const target = this.locate();
    if (Math.abs(target - this.position) > 1.7) {
      this.leap = { view: copyView(this.view), mood: copyMood(this.mood), start: this.time };
      this.stage.hide();
      this.position = target;
    }
    this.position += (target - this.position) * (1 - Math.exp(-delta * 8));
    const index = Math.min(Math.floor(this.position), this.stops.length - 1);
    const a = this.stops[index];
    const b = this.stops[Math.min(index + 1, this.stops.length - 1)];
    const t = this.position - index;
    between(a.view, b.view, t, this.view);
    this.view.y += mix(this.lift(a), this.lift(b), t);
    mixMood(a.mood, b.mood, t, this.mood);

    if (this.leap) {
      const flown = smooth(0, 1.5, this.time - this.leap.start);
      between(this.leap.view, copyView(this.view), flown, this.view);
      mixMood(this.leap.mood, copyMood(this.mood), flown, this.mood);
      if (flown >= 1) this.leap = null;
    }
    this.pointer.lerp(this.pointerTarget, 1 - Math.exp(-delta * 3.5));
    this.view.x -= this.pointer.x * 10;
    this.view.y -= this.pointer.y * 6;
    applyView(this.camera, this.view, this.size.x, this.size.y);
  }

  /** 1 while the stars stand together as 光, 0 when they are in their real places. */
  private gatherAmount(delta: number) {
    const home = 1 - smooth(0, 0.35, this.position);
    if (this.intro < 9) {
      this.intro += delta * (home < 0.9 ? 6 : 1);
      return smooth(0.5, 2.5, this.intro) * (1 - smooth(3.9, 6.1, this.intro)) * home;
    }
    const t = this.time - this.gathered.from;
    const { hold } = this.gathered;
    return smooth(0, 1.6, t) * (1 - smooth(1.6 + hold, 3.6 + hold, t)) * home;
  }

  private light(gather: number) {
    const { uniforms: back } = this.backdrop;
    const p = this.camera.projectionMatrix.elements;
    back.uCamera.value.copy(this.camera.matrixWorld);
    back.uLens.value.set(p[0], p[5], p[8], p[9]);
    back.uTime.value = this.time;
    back.uAurora.value = this.mood.aurora * (1 - gather * 0.35);
    back.uGlow.value.copy(this.mood.glow);
    back.uGlowAt.value.set((this.view.x * 2) / this.size.x, (this.view.y * 2) / this.size.y, 0.37);

    const turn = this.mood.trails * (0.25 + this.time * 0.004);
    const { uniforms: stars } = this.stars;
    stars.uTime.value = this.time;
    stars.uGather.value = gather;
    stars.uLimit.value = this.mood.limit;
    stars.uTurn.value = -turn;
    this.trails.uniforms.uTurn.value = turn;
    this.trails.uniforms.uLength.value = this.mood.trails ** 2 * 0.62;
    this.trails.uniforms.uOpacity.value = smooth(0.15, 1, this.mood.trails);
    this.trails.mesh.visible = this.mood.trails > 0.02;

    const { uniforms: land } = this.terrain;
    land.uTime.value = this.time;
    land.uAurora.value = this.mood.aurora;
    land.uAwake.value = this.mood.land;
    const lowest = -this.camera.matrixWorld.elements[9] - (this.size.y / 2 + this.view.y) / this.view.focal;
    this.terrain.group.visible = lowest < 0.16;

    // Lines and stars of each figure.
    const drawn = this.intro < 9 ? (this.intro < 2 ? 1 - smooth(0.2, 0.9, this.intro) : smooth(5.6, 7.4, this.intro)) : 1 - smooth(0, 0.6, gather);
    this.lines.dipper.uniforms.uReveal.value = drawn;
    this.lines.dipper.uniforms.uOpacity.value = this.mood.dipper * 0.85;
    for (const figure of ['cassiopeia', 'draco'] as const) {
      this.lines[figure].uniforms.uReveal.value = smooth(0.25, 1, this.mood[figure]);
      this.lines[figure].uniforms.uOpacity.value = this.mood[figure] * 0.8;
    }
    Object.values(this.lines).forEach(({ mesh, uniforms }) => (mesh.visible = uniforms.uOpacity.value > 0.01 && uniforms.uReveal.value > 0));

    const small = this.size.x < 700;
    const shine = (items: Beacon[], amount: number, size: number) =>
      items.forEach((item) => {
        const lit = item.star === this.highlight ? 1.75 : 1;
        item.light += (amount * Math.min(lit, 1.3) - item.light) * 0.2;
        item.size += (size * lit - item.size) * 0.2;
      });
    shine(this.groups.dipper, this.mood.dipper * (1 - gather), small ? 34 : 46);
    shine(this.groups.cassiopeia, this.mood.cassiopeia, small ? 34 : 44);
    shine(this.groups.draco, this.mood.draco, small ? 24 : 34);
    shine(this.groups.polaris, this.mood.trails, small ? 40 : 56);
    this.beacons.uniforms.uTime.value = this.time;
  }

  /** Unfolds the object of the star we are at. */
  private act(delta: number) {
    this.stops.forEach((stop, i) => {
      if (!this.stage.has(stop.id)) return;
      const away = this.position - i;
      if (Math.abs(away) > 1.2) {
        if (Math.abs(away) < 2.3 && this.time > 1) this.stage.prepare(stop.id);
      }
      const leaping = this.leap ? smooth(0.5, 1.5, this.time - this.leap.start) : 1;
      const near = (1 - smooth(0.05, 0.66, Math.abs(away))) * leaping;
      if (near === 0 && Math.abs(away) > 1.2) return;
      const star = this.project(stop.focus);
      // On phones the object stays in its slot, and only comes in from its star.
      const held = stop.scrolls ? (away > 0 ? 1 : near) : 0;
      const x = mix(star.x, stop.box.x, held);
      const y = mix(star.y, stop.box.y + scrollY - stop.from, held);
      const range = stop.to - stop.from;
      const progress = range > 0 && !stop.scrolls ? clamp((scrollY - stop.from) / range) : 1;
      const zoom = (this.view.focal / stop.view.focal) ** 0.7 * smooth(0, 0.75, near);
      this.stage.place(stop.id, stop.box, x, y, zoom, { time: this.time, delta, near, drift: clamp(away, -1, 1), progress, pointer: this.pointer });
      const beacon = this.groups.dipper.find(({ star }) => star === apps.find(({ id }) => id === stop.id)?.star);
      if (beacon) {
        // The star becomes the light behind the phone.
        beacon.size = mix(beacon.size, stop.box.height * 0.95, near);
        beacon.light = mix(beacon.light, 0.8, near);
      }
    });
    this.beacons.update();
  }

  /** Keeps the names of the stars next to the stars. */
  private label(gather: number) {
    this.stops.forEach(({ labels, strings, pin, id }, i) => {
      if (!labels.length && !strings.length) return;
      const near = 1 - smooth(0.04, 0.42, Math.abs(this.position - i));
      const shown = near * (id === 'hero' ? 1 - smooth(0, 0.3, gather) : 1) * (id === 'hero' && this.intro < 9 ? smooth(6.4, 7.6, this.intro) : 1);
      pin.style.setProperty('--near', shown.toFixed(3));
      pin.toggleAttribute('data-shown', shown > 0.05);
      if (shown <= 0) return;
      const { left, top } = pin.getBoundingClientRect();
      for (const { element, direction, width } of labels) {
        const { x, y } = this.project(direction);
        element.toggleAttribute('data-flip', x + this.size.x / 2 + width > this.size.x);
        element.style.transform = `translate3d(${(x + this.size.x / 2 - left).toFixed(1)}px, ${(this.size.y / 2 - y - top).toFixed(1)}px, 0)`;
      }
      for (const { path, direction, x: endX, y: endY } of strings) {
        const star = this.project(direction);
        const x = star.x + this.size.x / 2 - left;
        const y = this.size.y / 2 - star.y - top + 14;
        const middle = (y + endY) / 2;
        path.setAttribute('d', `M${x.toFixed(1)} ${y.toFixed(1)}C${x.toFixed(1)} ${middle.toFixed(1)} ${endX.toFixed(1)} ${middle.toFixed(1)} ${endX.toFixed(1)} ${endY.toFixed(1)}`);
      }
    });
  }

  /** Lowers the resolution when the device cannot keep up. */
  private watchSpeed(delta: number) {
    if (this.time < 1.5 || this.slow.level === 2) return;
    this.slow.frames++;
    this.slow.sum += delta;
    if (this.slow.frames < 80) return;
    if (this.slow.sum / this.slow.frames > 1 / 42) {
      this.slow.level++;
      this.setRatio();
    }
    this.slow.frames = this.slow.sum = 0;
  }
}
