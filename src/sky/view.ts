import { Matrix4, Quaternion, Vector3, type Camera } from 'three';

/** Where the camera looks, how far it is zoomed in, and where on screen that direction lands. */
export interface View {
  facing: Quaternion;
  /** Focal length, in CSS pixels. */
  focal: number;
  /** Offset of the focus from the centre of the screen, in CSS pixels, y up. */
  x: number;
  y: number;
}

export interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

const UP = new Vector3(0, 1, 0);
const ORIGIN = new Vector3();

export const facing = (direction: Vector3, up = UP) =>
  new Quaternion().setFromRotationMatrix(new Matrix4().lookAt(ORIGIN, direction, up));

/** The tightest view that keeps every direction inside a box on screen (centre and size, y up). */
export function frame(directions: Vector3[], box: Box, up = UP): View {
  const centre = directions.reduce((sum, d) => sum.add(d), new Vector3()).normalize();
  const turn = facing(centre, up);
  const back = turn.clone().invert();
  const flat = directions.map((d) => {
    const p = d.clone().applyQuaternion(back);
    return [p.x / -p.z, p.y / -p.z];
  });
  const xs = flat.map(([x]) => x);
  const ys = flat.map(([, y]) => y);
  const [left, right, bottom, top] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const focal = Math.min(box.width / (right - left), box.height / (top - bottom));
  return { facing: turn, focal, x: box.x - (focal * (left + right)) / 2, y: box.y - (focal * (bottom + top)) / 2 };
}

/** Flies from one view to another. Long flights pull back on the way, so the sky stays readable. */
export function between(a: View, b: View, t: number, target: View): View {
  const distance = a.facing.angleTo(b.facing);
  const pull = Math.min(distance * 0.9, 0.85) * 4 * t * (1 - t);
  target.facing.slerpQuaternions(a.facing, b.facing, t);
  target.focal = Math.exp(Math.log(a.focal) * (1 - t) + Math.log(b.focal) * t - pull);
  target.x = a.x + (b.x - a.x) * t;
  target.y = a.y + (b.y - a.y) * t;
  return target;
}

/** A lens that keeps the focus undistorted wherever it sits on screen (a shift lens). */
export function applyView(camera: Camera, view: View, width: number, height: number) {
  const near = 0.5;
  const far = 900;
  camera.quaternion.copy(view.facing);
  camera.projectionMatrix.set(
    (2 * view.focal) / width, 0, (-2 * view.x) / width, 0,
    0, (2 * view.focal) / height, (-2 * view.y) / height, 0,
    0, 0, -(far + near) / (far - near), (-2 * far * near) / (far - near),
    0, 0, -1, 0,
  );
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  camera.updateMatrixWorld();
}
