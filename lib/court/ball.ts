import * as THREE from "three";

export const BALL_RADIUS = 0.11;

const PHI = (1 + Math.sqrt(5)) / 2;
const WIDTH = 1024;
const HEIGHT = 512;

type Panel = { x: number; y: number; z: number; dark: boolean };

/**
 * The 32-panel pattern is mirrored on all three axes, so a point can be folded into the positive
 * octant and compared with the 13 panels that touch it. Each normal is pre-divided by its
 * panel's distance from the centre, so the largest dot product is the panel the point is on.
 */
function panels(): Panel[] {
  const list: Panel[] = [];
  const add = (x: number, y: number, z: number, dark: boolean) => {
    const k = 1 / (Math.hypot(x, y, z) * (dark ? 2.327 : 2.267));
    list.push({ x: x * k, y: y * k, z: z * k, dark });
  };
  for (const s of [-1, 1]) {
    add(0, s, PHI, true);
    add(s, PHI, 0, true);
    add(PHI, 0, s, true);
    add(0, PHI, s / PHI, false);
    add(s / PHI, 0, PHI, false);
    add(PHI, s / PHI, 0, false);
  }
  add(1, 1, 1, false);
  return list;
}

function paint(): { color: HTMLCanvasElement; bump: HTMLCanvasElement } {
  const make = () => Object.assign(document.createElement("canvas"), { width: WIDTH, height: HEIGHT });
  const color = make();
  const bump = make();
  const colorCtx = color.getContext("2d")!;
  const bumpCtx = bump.getContext("2d")!;
  const colorData = colorCtx.createImageData(WIDTH, HEIGHT);
  const bumpData = bumpCtx.createImageData(WIDTH, HEIGHT);
  const list = panels();

  // Work out one mirrored eighth of the ball and reuse it for the rest.
  const across = WIDTH / 4;
  const down = HEIGHT / 2;
  const edges = new Float32Array((across + 1) * (down + 1));
  const darks = new Uint8Array(edges.length);
  for (let row = 0; row <= down; row++) {
    const theta = (row / HEIGHT) * Math.PI;
    const ring = Math.sin(theta);
    const y = Math.cos(theta);
    for (let column = 0; column <= across; column++) {
      const angle = (column / WIDTH) * Math.PI * 2;
      const x = Math.cos(angle) * ring;
      const z = Math.sin(angle) * ring;
      let best = -9;
      let second = -9;
      let dark = false;
      for (const p of list) {
        const d = x * p.x + y * p.y + z * p.z;
        if (d > best) {
          second = best;
          best = d;
          dark = p.dark;
        } else if (d > second) second = d;
      }
      const at = row * (across + 1) + column;
      edges[at] = (best - second) / 0.03;
      darks[at] = dark ? 1 : 0;
    }
  }

  for (let py = 0; py < HEIGHT; py++) {
    const row = Math.min(py, HEIGHT - py);
    for (let px = 0; px < WIDTH; px++) {
      const half = px % (WIDTH / 2);
      const at = row * (across + 1) + Math.min(half, WIDTH / 2 - half);
      const edge = edges[at];
      const dark = darks[at] === 1;
      const seam = Math.min(1, edge);
      const lime = dark && edge > 2.2 && edge < 2.9;
      const shade = seam < 0.35 ? 0.25 : 1;
      const grain = (Math.random() - 0.5) * 8;
      const i = (py * WIDTH + px) * 4;
      colorData.data[i] = (lime ? 184 : dark ? 22 : 238) * shade + grain;
      colorData.data[i + 1] = (lime ? 255 : dark ? 28 : 241) * shade + grain;
      colorData.data[i + 2] = (lime ? 56 : dark ? 23 : 232) * shade + grain;
      const height = 255 * Math.sqrt(seam) + grain;
      bumpData.data[i] = bumpData.data[i + 1] = bumpData.data[i + 2] = height;
      colorData.data[i + 3] = bumpData.data[i + 3] = 255;
    }
  }
  colorCtx.putImageData(colorData, 0, 0);
  bumpCtx.putImageData(bumpData, 0, 0);
  return { color, bump };
}

export function createBall(): THREE.Mesh {
  const { color, bump } = paint();
  const map = new THREE.CanvasTexture(color);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const ball = new THREE.Mesh(
    new THREE.SphereGeometry(BALL_RADIUS, 96, 64),
    new THREE.MeshPhysicalMaterial({
      map,
      bumpMap: new THREE.CanvasTexture(bump),
      bumpScale: 1.2,
      roughness: 0.42,
      clearcoat: 0.5,
      clearcoatRoughness: 0.3,
      envMapIntensity: 0.9,
    }),
  );
  ball.castShadow = true;
  ball.position.y = BALL_RADIUS;
  ball.rotation.set(0.5, 0.4, 0.2);
  return ball;
}

/** Height above the turf, in metres, `t` seconds after the resting ball hops up to open the show. */
export function hopHeight(t: number): number {
  if (t <= 0) return 0;
  let left = t;
  let peak = 0.14;
  let length = 0.46;
  while (left > length && peak > 0.004) {
    left -= length;
    peak *= 0.36;
    length *= 0.6;
  }
  return peak > 0.004 ? 4 * peak * (left / length) * (1 - left / length) : 0;
}

const SHOT_FLIGHT = 0.62;
/** How long to watch a shot before moving on. */
export const SHOT_SECONDS = 1.4;

/** Where a shot from six metres is, as an offset from where it was struck, and how long it has been in the net. */
export function shotPath(time: number): { x: number; y: number; z: number; inNet: number } {
  const k = Math.min(1, time / SHOT_FLIGHT);
  const inNet = Math.max(0, time - SHOT_FLIGHT);
  return {
    x: 6.72 * k - Math.min(0.1, inNet * 0.2),
    y: inNet ? Math.max(0, 0.93 - 3.5 * inNet * inNet) : Math.sin(k * 2.2) * 1.15,
    z: 0.62 * k * k - Math.min(0.4, inNet * 0.5),
    inNet,
  };
}
