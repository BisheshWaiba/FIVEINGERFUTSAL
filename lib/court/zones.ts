import * as THREE from "three";
import { LIME } from "./hall";

const COLUMNS = 4;
const GAP = 0.5;
const RAISED = 1.5;

/** One hour painted on the court. `filled` is how much of it, from the start, has been chosen (0 to 1). */
export type Zone = { open: boolean; filled: number };

/** Splits the pitch into a timetable: one zone per hour, left to right, then top to bottom. */
export class ZoneGrid {
  readonly group = new THREE.Group();
  private cells: { x: number; z: number; pad: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>; block: THREE.Mesh; edge: THREE.LineSegments<THREE.EdgesGeometry, THREE.LineBasicMaterial>; zone: Zone; height: number }[] = [];
  private width = 40 / COLUMNS - GAP;
  private depth: number;

  constructor(count: number) {
    const rowDepth = 20 / Math.ceil(count / COLUMNS);
    this.depth = rowDepth - GAP;
    const plane = new THREE.PlaneGeometry(this.width, this.depth);
    const outline = new THREE.EdgesGeometry(plane);
    const solid = new THREE.BoxGeometry(this.width, 1, this.depth);
    const lime = new THREE.MeshStandardMaterial({ color: 0x2c4408, emissive: LIME, emissiveIntensity: 0.85, envMapIntensity: 0, roughness: 0.9 });

    for (let i = 0; i < count; i++) {
      const x = -20 + (40 / COLUMNS) * ((i % COLUMNS) + 0.5);
      const z = -10 + rowDepth * (Math.floor(i / COLUMNS) + 0.5);
      const pad = new THREE.Mesh(plane, new THREE.MeshBasicMaterial({ color: 0x0a0e0b, transparent: true, opacity: 0, depthWrite: false }));
      pad.rotation.x = -Math.PI / 2;
      pad.position.set(x, 0.03, z);
      const edge = new THREE.LineSegments(outline, new THREE.LineBasicMaterial({ color: LIME, transparent: true, opacity: 0 }));
      edge.rotation.x = -Math.PI / 2;
      edge.position.set(x, 0.05, z);
      const block = new THREE.Mesh(solid, lime);
      block.visible = false;
      this.group.add(pad, edge, block);
      this.cells.push({ x, z, pad, block, edge, zone: { open: true, filled: 0 }, height: 0 });
    }
  }

  set(zones: Zone[]) {
    zones.forEach((zone, i) => {
      if (this.cells[i]) this.cells[i].zone = zone;
    });
  }

  /** `ease` is 0 to 1: how far to move towards the target this frame. */
  update(visible: boolean, ease: number) {
    this.group.visible = visible;
    for (const cell of this.cells) {
      const { open, filled } = cell.zone;
      cell.height += ((visible && filled > 0 ? RAISED : 0) - cell.height) * ease;
      cell.block.visible = cell.height > 0.02;
      if (cell.block.visible) {
        const share = filled || cell.block.scale.x;
        cell.block.scale.set(share, cell.height, 1);
        cell.block.position.set(cell.x - ((1 - share) * this.width) / 2, cell.height / 2, cell.z);
      }
      const pad = visible ? (open ? 0.12 : 0.78) : 0;
      const edge = visible ? (open ? 0.95 : 0.12) : 0;
      cell.pad.material.opacity += (pad - cell.pad.material.opacity) * ease;
      cell.edge.material.opacity += (edge - cell.edge.material.opacity) * ease;
    }
  }

  /** Lays one HTML label over each zone. */
  placeLabels(labels: HTMLElement[], camera: THREE.Camera, width: number, height: number) {
    const a = new THREE.Vector3();
    const b = new THREE.Vector3();
    labels.forEach((label, i) => {
      const cell = this.cells[i];
      if (!cell) return;
      a.set(cell.x - this.width / 2, cell.height, cell.z - this.depth / 2).project(camera);
      b.set(cell.x + this.width / 2, cell.height, cell.z + this.depth / 2).project(camera);
      label.style.transform = `translate(${((a.x + 1) / 2) * width}px, ${((1 - a.y) / 2) * height}px)`;
      label.style.width = `${((b.x - a.x) / 2) * width}px`;
      label.style.height = `${((a.y - b.y) / 2) * height}px`;
    });
  }
}
