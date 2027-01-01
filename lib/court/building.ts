import * as THREE from "three";
import type { FeatureId } from "../site";
import { canvasTexture, standard } from "./hall";

type Viewpoint = { eye: number[]; look: number[]; fov: number };

/** Where each feature's tag hangs, and the camera's view of it. Phones widen the view unless they have their own. */
export const FEATURE_SPOTS: Record<FeatureId, Viewpoint & { tag: number[]; phone?: Viewpoint }> = {
  turf: { tag: [3, 0, -3], eye: [7, 1.1, -5.5], look: [0, 0.1, -1], fov: 46 },
  lights: { tag: [-8, 8.5, -7], eye: [4, 2.2, 1], look: [-9, 8, -7], fov: 46 },
  changing: { tag: [-25.8, 4.5, -7.1], eye: [-15, 2.3, -4.5], look: [-26, 2, -7.1], fov: 46 },
  parking: { tag: [-19, 5.8, -17.2], eye: [-13, 2.3, -8], look: [-19, 2.1, -17.2], fov: 46 },
  seats: {
    tag: [-15, 4.4, 14.5],
    // Far enough back to read the whole name; phones frame its first word.
    eye: [0, 3.6, -16],
    look: [0, 2.3, 14],
    fov: 56,
    phone: { eye: [10.45, 3.2, -8], look: [10.45, 2.3, 14], fov: 66 },
  },
  refreshments: { tag: [-25.8, 5.1, 6.5], eye: [-17, 2.1, 4.2], look: [-26, 1.9, 6.5], fov: 46 },
};

const LIME = "#b8ff38";
const INK = "#101411";
const QUARTER = Math.PI / 2;

export type Building = {
  group: THREE.Group;
  /** Sends a wave along the stand, if there is one. `time` is in seconds; null sits everyone down. */
  wave: (time: number | null) => void;
};

/** The parts of the building around the court. Only the listed features are built; turf and lights belong to the hall. */
export function createBuilding(features: FeatureId[]): Building {
  const building = new THREE.Group();
  const box = (w: number, h: number, d: number, material: THREE.Material, x: number, y: number, z: number) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    mesh.position.set(x, y, z);
    building.add(mesh);
  };
  const picture = (w: number, h: number, map: THREE.Texture, x: number, y: number, z: number, turn = 0) => {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map }));
    mesh.position.set(x, y, z);
    mesh.rotation.y = turn;
    building.add(mesh);
  };
  const sign = (text: string, w: number, paint: string, x: number, y: number, z: number, turn = 0) =>
    picture(w, 0.8, signTexture(text, w / 0.8, paint), x, y, z, turn);

  const pale = standard(0x93a294, 0.5);
  const has = (id: FeatureId) => features.includes(id);

  if (has("changing")) {
    const handle = new THREE.MeshBasicMaterial({ color: LIME });
    for (const z of [-8.2, -6]) {
      box(0.1, 2.6, 1.5, pale, -25.9, 1.3, z);
      box(0.14, 0.05, 0.5, handle, -25.85, 1.2, z + 0.3);
    }
    sign("CHANGING ROOMS", 4.6, LIME, -25.9, 3.3, -7.1, QUARTER);
  }

  if (has("refreshments")) {
    box(1.6, 1.1, 5, standard(0x2a352c, 0.6), -24.6, 0.55, 6.5);
    box(1.7, 0.08, 5.2, standard(0xe8ece0, 0.3), -24.6, 1.12, 6.5);
    box(0.1, 1.9, 4.8, new THREE.MeshBasicMaterial({ color: new THREE.Color(1.1, 0.95, 0.62) }), -25.9, 2.25, 6.5);
    const shelves = [1.56, 2.31];
    for (const y of shelves) box(0.3, 0.05, 4.8, pale, -25.6, y, 6.5);
    const drinks = [0xb8ff38, 0xf5f6f2, 0xffb13d].map((color) => standard(color, 0.25));
    for (let i = 0; i < 22; i++) box(0.1, 0.32, 0.1, drinks[i % 3], -25.6, shelves[i % 2] + 0.19, 4.4 + i * 0.2);
    sign("REFRESHMENTS", 4.6, "#f5f6f2", -25.9, 3.9, 6.5, QUARTER);
  }

  if (has("parking")) {
    picture(6, 3.8, carParkTexture(), -19, 1.9, -17.3);
    box(6.5, 0.4, 0.3, pale, -19, 3.95, -17.2);
    for (const x of [-22.1, -15.9]) box(0.25, 4, 0.3, pale, x, 2, -17.2);
    sign("P  PARKING", 3.6, LIME, -19, 4.7, -17.25);
  }

  if (!has("seats")) return { group: building, wave: () => {} };
  const stand = createStand("FIVE FINGER");
  building.add(stand.group);
  return { group: building, wave: stand.wave };
}

function signTexture(text: string, aspect: number, paint: string) {
  const width = 1024;
  const height = Math.round(width / aspect);
  return canvasTexture(width, height, (ctx) => {
    ctx.fillStyle = paint;
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = INK;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const family = getComputedStyle(document.body).fontFamily;
    const setSize = (size: number) => (ctx.font = `900 ${size}px ${family}`);
    const size = height * 0.62;
    setSize(size);
    setSize(size * Math.min(1, (width * 0.86) / ctx.measureText(text).width));
    ctx.fillText(text, width / 2, height * 0.53);
  });
}

/** The view out through the gate: parking bays at night. */
const carParkTexture = () =>
  canvasTexture(512, 320, (ctx) => {
    const g = ctx.createLinearGradient(0, 0, 0, 320);
    g.addColorStop(0, "#0d1c33");
    g.addColorStop(0.62, "#3b5f86");
    g.addColorStop(0.63, "#1c242b");
    g.addColorStop(1, "#2b353d");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 320);
    ctx.strokeStyle = "#dfe8ee";
    ctx.lineWidth = 4;
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.moveTo(140 + i * 46, 215);
      ctx.lineTo(i * 102, 320);
      ctx.stroke();
    }
  });

/** Seven rows of pixels per letter, one seat each. Add a letter here before using it on the stand. */
const LETTERS: Record<string, string[]> = {
  F: ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
  I: ["111", "010", "010", "010", "010", "010", "111"],
  V: ["10001", "10001", "10001", "10001", "10001", "01010", "00100"],
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  N: ["10001", "11001", "11001", "10101", "10011", "10011", "10001"],
  G: ["01111", "10000", "10000", "10011", "10001", "10001", "01111"],
  R: ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
  " ": Array(7).fill("000"),
};

/** Speed and width are in seats, height in metres, and a new wave starts `every` so many seconds. */
const WAVE = { speed: 24, width: 3, height: 0.45, every: 5 };
/** Where an instance matrix keeps its height. */
const HEIGHT = 13;

/** A stand along the touchline whose lime seats spell `name`. */
function createStand(name: string): Building {
  const stand = new THREE.Group();
  const rows = Array.from({ length: 7 }, (_, row) => [...name].map((letter) => LETTERS[letter][row]).join("0"));
  const columns = rows[0].length;
  const seat = standard(0xffffff, 0.5);
  const backs = new THREE.InstancedMesh(new THREE.BoxGeometry(0.42, 0.5, 0.07), seat, columns * 7);
  const bases = new THREE.InstancedMesh(new THREE.BoxGeometry(0.42, 0.07, 0.4), seat, columns * 7);
  const concrete = standard(0x151b16, 0.9);
  const lit = new THREE.Color(0x9be01f);
  const dark = new THREE.Color(0x2b382e);
  const place = new THREE.Object3D();

  rows.forEach((pixels, row) => {
    const up = 6 - row;
    const y = 0.35 + up * 0.5;
    const z = 12.55 + up * 0.66;
    const step = new THREE.Mesh(new THREE.BoxGeometry(columns * 0.55 + 1, y, 0.66), concrete);
    step.position.set(0, y / 2, z + 0.1);
    stand.add(step);
    [...pixels].forEach((pixel, column) => {
      const i = row * columns + column;
      // Seen from the pitch, left to right runs towards -x.
      const x = (columns / 2 - column - 0.5) * 0.55;
      const color = pixel === "1" ? lit : dark;
      place.position.set(x, y + 0.5, z + 0.3);
      place.rotation.x = 0.12;
      place.updateMatrix();
      backs.setMatrixAt(i, place.matrix);
      backs.setColorAt(i, color);
      place.position.set(x, y + 0.26, z + 0.08);
      place.rotation.x = 0;
      place.updateMatrix();
      bases.setMatrixAt(i, place.matrix);
      bases.setColorAt(i, color);
    });
  });
  stand.add(backs, bases);

  const meshes = [backs, bases].map((mesh) => ({ mesh, rest: mesh.instanceMatrix.array.slice() }));
  let seated = true;
  return {
    group: stand,
    wave(time) {
      if (time === null && seated) return;
      seated = time === null;
      // Runs off the end of the stand, then rests before the next one.
      const front = time === null ? -Infinity : (time % WAVE.every) * WAVE.speed - WAVE.width * 3;
      for (const { mesh, rest } of meshes) {
        for (let i = 0; i < mesh.count; i++) {
          const away = ((i % columns) - front) / WAVE.width;
          mesh.instanceMatrix.array[i * 16 + HEIGHT] = rest[i * 16 + HEIGHT] + WAVE.height * Math.exp(-away * away);
        }
        mesh.instanceMatrix.needsUpdate = true;
      }
    },
  };
}
