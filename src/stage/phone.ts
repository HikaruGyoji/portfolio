import {
  BoxGeometry, ExtrudeGeometry, Group, Mesh, MeshStandardMaterial, ShaderMaterial, ShapeGeometry, Texture, Vector2,
} from 'three';
import { roundedRect, sheet } from './kit';

export const SCREEN = { width: 46, height: 100 };

const screenMaterial = (aspect: number) =>
  new ShaderMaterial({
    uniforms: {
      uMap: { value: new Texture() },
      uNext: { value: new Texture() },
      uMix: { value: 0 },
      uCover: { value: new Vector2(1, 1) },
      uOn: { value: 0 },
      uAspect: { value: aspect },
    },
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
      uniform sampler2D uMap, uNext;
      uniform vec2 uCover;
      uniform float uMix, uOn, uAspect;
      varying vec2 vUv;
      varying vec3 vNormal, vEye;
      void main() {
        vec2 at = (vUv - 0.5) * uCover + 0.5;
        vec3 color = mix(texture2D(uMap, at).rgb, texture2D(uNext, at).rgb, uMix) * uOn;
        // A soft window reflection slides over the glass as the phone turns.
        vec3 n = normalize(vNormal), e = normalize(vEye);
        float turn = reflect(-e, n).x * 2.6;
        float across = (vUv.x - 0.5) * uAspect + (vUv.y - 0.5) * 0.7 + turn;
        float shine = smoothstep(-0.10, 0.06, across) * (1.0 - smoothstep(0.30, 0.34, across)) * 0.055;
        shine += pow(1.0 - max(dot(n, e), 0.0), 4.0) * 0.5;
        gl_FragColor = vec4(color * 0.96 + shine * vec3(0.85, 0.93, 1.0), 1.0);
      }
    `,
  });

const metal = () => new MeshStandardMaterial({ color: '#5b5f6b', metalness: 1, roughness: 0.27 });

/** The phone all apps are shown on. 100 units tall (or wide, for the game). */
export class Phone {
  readonly group = new Group();
  private readonly material: ShaderMaterial;

  constructor(landscape = false) {
    const shell = new Group();
    const body = new Mesh(
      new ExtrudeGeometry(roundedRect(50.2, 104.2, 8.4), { depth: 3, bevelThickness: 1.3, bevelSize: 1.1, bevelSegments: 6, curveSegments: 18 }).translate(0, 0, -1.5),
      metal(),
    );
    const glass = new Mesh(new ShapeGeometry(roundedRect(49.4, 103.4, 8), 18), new MeshStandardMaterial({ color: '#05060a', metalness: 0.1, roughness: 0.2 }));
    glass.position.z = 2.84;
    shell.add(body, glass);
    const button = (x: number, y: number, length: number) => {
      const mesh = new Mesh(new BoxGeometry(1, length, 1.7), body.material);
      mesh.position.set(x, y, 0);
      shell.add(mesh);
    };
    button(26.2, 17, 11);
    button(-26.2, 30, 4);
    button(-26.2, 21, 7);
    button(-26.2, 12, 7);
    if (landscape) shell.rotation.z = Math.PI / 2;
    this.group.add(shell);

    const [w, h] = landscape ? [SCREEN.height, SCREEN.width] : [SCREEN.width, SCREEN.height];
    this.material = screenMaterial(w / h);
    const screen = new Mesh(sheet(w, h, 6.4), this.material);
    screen.position.z = 2.9;
    this.group.add(screen);

    if (!landscape) {
      const island = new Mesh(new ShapeGeometry(roundedRect(12.6, 3.7, 1.84), 10), new MeshStandardMaterial({ color: '#000000', roughness: 0.4 }));
      island.position.set(0, 46.6, 2.96);
      this.group.add(island);
    }
  }

  /** Shows a picture or a running clip, cropped to fill the screen. */
  show(texture: Texture, aspect?: number) {
    const { uniforms } = this.material;
    uniforms.uMap.value = texture;
    uniforms.uOn.value = 1;
    const cover = aspect ? uniforms.uAspect.value / aspect : 1;
    uniforms.uCover.value.set(Math.min(cover, 1), Math.min(1 / cover, 1));
  }

  next(texture: Texture) {
    this.material.uniforms.uNext.value = texture;
  }

  fade(amount: number) {
    this.material.uniforms.uMix.value = amount;
  }
}
