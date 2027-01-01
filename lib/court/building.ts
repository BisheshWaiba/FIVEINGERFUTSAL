import * as THREE from "three";
import type { FeatureId } from "../site";
import { canvasTexture, standard } from "./hall";

const LIME = "#b8ff38";
const INK = "#101411";
const QUARTER = Math.PI / 2;

export type Building = {
  group: THREE.Group;
  /** Lights the name on the wall letter by letter. `time` is seconds since it was switched on; null means fully lit. `ease` is how far to fade this frame, from 0 to 1. */
  lightName: (time: number | null, ease: number) => void;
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

  const name = createNameWall("FIVE FINGER");
  building.add(name.group);
  return { group: building, lightName: name.lightName };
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
  }, true);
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

/** Letter height and the gap between letters in metres, and seconds between one letter lighting up and the next. */
const NAME = { height: 3.2, gap: 0.3, step: 0.13 };
const UNLIT = 0.1;

/** The name in lit letters on the wall along the touchline, facing the court. */
function createNameWall(name: string): Building {
  const wall = new THREE.Group();
  const pixels = 256;
  const family = getComputedStyle(document.body).fontFamily;
  const letters: THREE.MeshBasicMaterial[] = [];
  let along = 0;
  for (const letter of name) {
    const font = `900 expanded ${pixels}px ${family}`;
    const ruler = document.createElement("canvas").getContext("2d")!;
    ruler.font = font;
    const width = Math.ceil(ruler.measureText(letter).width);
    const metres = (width / pixels) * NAME.height;
    if (letter !== " ") {
      const map = canvasTexture(width, pixels, (ctx) => {
        ctx.font = font;
        ctx.fillStyle = "#fff";
        ctx.textBaseline = "middle";
        ctx.fillText(letter, 0, pixels * 0.53);
      }, true);
      const material = new THREE.MeshBasicMaterial({ map, color: LIME, transparent: true, depthWrite: false, toneMapped: false, fog: false });
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(metres, NAME.height), material);
      // Seen from the pitch, left to right runs towards -x.
      mesh.position.x = -(along + metres / 2);
      mesh.rotation.y = Math.PI;
      wall.add(mesh);
      letters.push(material);
    }
    along += metres + NAME.gap;
  }
  wall.position.set((along - NAME.gap) / 2, 3.5, 17.1);
  return {
    group: wall,
    lightName(time, ease) {
      letters.forEach((material, i) => {
        const target = time === null || time > i * NAME.step ? 1 : UNLIT;
        material.opacity += (target - material.opacity) * ease;
      });
    },
  };
}
