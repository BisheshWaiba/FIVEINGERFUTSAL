import * as THREE from "three";
import { standard } from "./hall";

const HIT = { y: 1.05, z: 0.62 };

export type Goal = {
  group: THREE.Group;
  /** Shakes the back net. `time` is seconds since the ball hit it; Infinity hangs it straight again. */
  ripple: (time: number) => void;
};

/** `side` is 1 for the goal at the far end of the home view, -1 for the other. */
export function createGoal(side: 1 | -1): Goal {
  const group = new THREE.Group();
  group.position.x = 20 * side;
  if (side < 0) group.rotation.y = Math.PI;
  const postMaterial = standard(0xf5f6f2, 0.3);
  const post = (length: number, x: number, y: number, z: number, rx = 0, rz = 0) => {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, length, 16), postMaterial);
    mesh.position.set(x, y, z);
    mesh.rotation.set(rx, 0, rz);
    group.add(mesh);
  };
  const quarter = Math.PI / 2;
  post(3.09, 0, 2.04, 0, quarter);
  post(3, 1, 0.03, 0, quarter);
  for (const z of [-1.5, 1.5]) {
    post(2.04, 0, 1.02, z);
    post(1, 0.5, 0.03, z, 0, quarter);
  }

  const netMaterial = new THREE.LineBasicMaterial({ color: 0xe8efe2, transparent: true, opacity: 0.42 });
  /** Cords are cut at every knot so the net can bend. */
  const net = (at: (u: number, v: number) => number[], across: number, up: number) => {
    const points: number[] = [];
    for (let i = 0; i <= across; i++) for (let j = 0; j < up; j++) points.push(...at(i / across, j / up), ...at(i / across, (j + 1) / up));
    for (let j = 0; j <= up; j++) for (let i = 0; i < across; i++) points.push(...at(i / across, j / up), ...at((i + 1) / across, j / up));
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(points, 3));
    group.add(new THREE.LineSegments(geometry, netMaterial));
    return geometry.getAttribute("position");
  };
  const back = net((u, v) => [1 - v * 0.35, v * 2, (u - 0.5) * 3], 26, 18);
  net((u, v) => [u * 0.65, 2, (v - 0.5) * 3], 6, 26);
  for (const z of [-1.5, 1.5]) net((u, v) => [u * (1 - v * 0.35), v * 2, z], 8, 18);

  const rest = back.array.slice();
  return {
    group,
    ripple(time) {
      const push = Number.isFinite(time) ? 0.55 * Math.exp(-time * 3.2) * Math.cos(time * 15) : 0;
      for (let i = 0; i < back.count; i++) {
        const dy = rest[i * 3 + 1] - HIT.y;
        const dz = rest[i * 3 + 2] - HIT.z;
        back.setX(i, rest[i * 3] + push * Math.exp(-(dy * dy + dz * dz) * 2.2));
      }
      back.needsUpdate = true;
    },
  };
}
