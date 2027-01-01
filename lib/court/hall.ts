import * as THREE from "three";

/* Units are metres. The pitch runs 40 along x and 20 along z, with the centre spot at the origin. */

export const LIME = 0xb8ff38;
const LINE = 0.09;

export const standard = (color: number, roughness: number, extra: THREE.MeshStandardMaterialParameters = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness, envMapIntensity: 0.35, ...extra });

export function canvasTexture(width: number, height: number, draw: (ctx: CanvasRenderingContext2D) => void) {
  const canvas = Object.assign(document.createElement("canvas"), { width, height });
  draw(canvas.getContext("2d")!);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

export const createGlowTexture = () =>
  canvasTexture(128, 128, (ctx) => {
    const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(0.25, "rgba(240,255,215,.45)");
    g.addColorStop(1, "rgba(220,255,180,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
  });

/** Soft reflections for the ball: a dark room with light panels overhead. */
export function createReflections(renderer: THREE.WebGLRenderer): THREE.Texture {
  const room = new THREE.Scene();
  room.background = new THREE.Color(0x0c120d);
  const panel = new THREE.MeshBasicMaterial({ color: new THREE.Color(9, 10, 8) });
  for (let i = 0; i < 6; i++) {
    const light = new THREE.Mesh(new THREE.BoxGeometry(3, 0.1, 1.2), panel);
    light.position.set(((i % 3) - 1) * 6, 6, i < 3 ? -4 : 4);
    room.add(light);
  }
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshBasicMaterial({ color: 0x1d4a22 }));
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -1;
  room.add(ground);
  const generator = new THREE.PMREMGenerator(renderer);
  const { texture } = generator.fromScene(room, 0.03);
  generator.dispose();
  return texture;
}

export function createPitch(): THREE.Group {
  const pitch = new THREE.Group();
  const flat = (geometry: THREE.BufferGeometry, material: THREE.Material, x: number, y: number, z: number, turn = 0) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.rotation.set(-Math.PI / 2, 0, turn);
    mesh.position.set(x, y, z);
    mesh.receiveShadow = true;
    pitch.add(mesh);
  };

  const turf = canvasTexture(2048, 1152, (ctx) => {
    const k = 2048 / 46;
    ctx.fillStyle = "#142d1a";
    ctx.fillRect(0, 0, 2048, 1152);
    for (let i = 0; i < 10; i++) {
      ctx.fillStyle = i % 2 ? "#27592f" : "#1e4826";
      ctx.fillRect((3 + i * 4) * k, 2 * k, 4 * k + 1, 1152 - 4 * k);
    }
    for (let i = 0; i < 90000; i++) {
      ctx.fillStyle = i % 2 ? "rgba(150,210,110,.09)" : "rgba(0,15,0,.13)";
      ctx.fillRect(Math.random() * 2048, Math.random() * 1152, 2, 3);
    }
  });
  flat(new THREE.PlaneGeometry(46, 26), standard(0xffffff, 1, { map: turf, envMapIntensity: 0.15 }), 0, 0, 0);
  flat(new THREE.PlaneGeometry(52, 35), standard(0x161c17, 0.55), 0, -0.02, 0);

  const white = standard(0xf3f6ee, 0.9, { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const mark = (geometry: THREE.BufferGeometry, x: number, z: number, turn = 0) => flat(geometry, white, x, 0.006, z, turn);
  for (const s of [-1, 1]) {
    mark(new THREE.PlaneGeometry(40, LINE), 0, 10 * s);
    mark(new THREE.PlaneGeometry(LINE, 20), 20 * s, 0);
    mark(new THREE.PlaneGeometry(LINE, 3.16), 14 * s, 0);
    mark(new THREE.CircleGeometry(0.1, 24), 14 * s, 0);
    mark(new THREE.CircleGeometry(0.1, 24), 10 * s, 0);
    for (const q of [-1, 1]) {
      const turn = s > 0 ? (q > 0 ? Math.PI : Math.PI / 2) : q > 0 ? -Math.PI / 2 : 0;
      mark(new THREE.RingGeometry(6 - LINE, 6, 48, 1, 0, Math.PI / 2), 20 * s, 1.58 * q, turn);
    }
  }
  mark(new THREE.PlaneGeometry(LINE, 20), 0, 0);
  mark(new THREE.RingGeometry(3 - LINE, 3, 96), 0, 0);
  mark(new THREE.CircleGeometry(0.11, 32), 0, 0);
  return pitch;
}

/** Individual blades around the centre spot, where the camera is close enough to see them. */
export function createGrass(count: number): THREE.InstancedMesh {
  const blade = new THREE.BufferGeometry();
  // prettier-ignore
  blade.setAttribute("position", new THREE.Float32BufferAttribute([
    -.0024, 0, 0,        .0024, 0, 0,        .0016, .019, .002,
    -.0024, 0, 0,        .0016, .019, .002,  -.0016, .019, .002,
    -.0016, .019, .002,  .0016, .019, .002,  0, .034, .009,
  ], 3));
  blade.setAttribute("normal", new THREE.Float32BufferAttribute(Array(9).fill([0, 1, 0.2]).flat(), 3));

  const material = new THREE.MeshStandardMaterial({ roughness: 0.75, side: THREE.DoubleSide, envMapIntensity: 0.3 });
  // Light both sides of a blade from above; flipped normals would turn half the grass black.
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <normal_fragment_begin>",
      THREE.ShaderChunk.normal_fragment_begin.replace("gl_FrontFacing ? 1.0 : - 1.0", "1.0"),
    );
  };

  const onLine = (x: number, z: number) => {
    const r = Math.hypot(x, z);
    return Math.abs(x) < LINE / 2 || Math.abs(r - 3 + LINE / 2) < LINE / 2 || r < 0.11;
  };

  const grass = new THREE.InstancedMesh(blade, material, count);
  const place = new THREE.Object3D();
  const color = new THREE.Color();
  const jitter = (size: number) => (Math.random() - 0.5) * size;
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const r = Math.random() ** 0.62;
    const x = 0.5 + Math.cos(angle) * r * 2.3;
    const z = Math.sin(angle) * r * 1.7;
    place.position.set(x, 0, z);
    place.rotation.set(jitter(0.7), Math.random() * Math.PI * 2, jitter(0.7));
    place.scale.set(1.1, (0.7 + Math.random() * 0.6) * (1 - r * r * 0.75), 1);
    place.updateMatrix();
    grass.setMatrixAt(i, place.matrix);
    if (onLine(x, z)) color.setRGB(0.8, 0.84, 0.76);
    else color.setHSL(0.315 + Math.random() * 0.04, 0.5 + Math.random() * 0.14, 0.05 + Math.random() * 0.075);
    grass.setColorAt(i, color);
  }
  grass.receiveShadow = true;
  grass.frustumCulled = false;
  return grass;
}

/** `side` is 1 for the goal at the far end of the home view, -1 for the other. */
export function createGoal(side: 1 | -1): THREE.Group {
  const goal = new THREE.Group();
  goal.position.x = 20 * side;
  if (side < 0) goal.rotation.y = Math.PI;
  const postMaterial = standard(0xf5f6f2, 0.3);
  const post = (length: number, x: number, y: number, z: number, rx = 0, rz = 0) => {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, length, 16), postMaterial);
    mesh.position.set(x, y, z);
    mesh.rotation.set(rx, 0, rz);
    goal.add(mesh);
  };
  const quarter = Math.PI / 2;
  post(3.09, 0, 2.04, 0, quarter);
  post(3, 1, 0.03, 0, quarter);
  for (const z of [-1.5, 1.5]) {
    post(2.04, 0, 1.02, z);
    post(1, 0.5, 0.03, z, 0, quarter);
  }

  const netMaterial = new THREE.LineBasicMaterial({ color: 0xe8efe2, transparent: true, opacity: 0.42 });
  const net = (at: (u: number, v: number) => number[], across: number, up: number) => {
    const points: number[] = [];
    for (let i = 0; i <= across; i++) points.push(...at(i / across, 0), ...at(i / across, 1));
    for (let j = 0; j <= up; j++) points.push(...at(0, j / up), ...at(1, j / up));
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(points, 3));
    goal.add(new THREE.LineSegments(geometry, netMaterial));
  };
  net((u, v) => [1 - v * 0.35, v * 2, (u - 0.5) * 3], 26, 18);
  net((u, v) => [u * 0.65, 2, (v - 0.5) * 3], 6, 26);
  for (const z of [-1.5, 1.5]) net((u, v) => [u * (1 - v * 0.35), v * 2, z], 8, 18);
  return goal;
}

/** Walls, perimeter boards, roof steel and floodlights. The roof is separate so it can be lifted off for views from above. */
export function createHall(glow: THREE.Texture): { walls: THREE.Group; roof: THREE.Group } {
  const walls = new THREE.Group();
  const roof = new THREE.Group();
  let target = walls;
  const box = (w: number, h: number, d: number, material: THREE.Material, x: number, y: number, z: number) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    mesh.position.set(x, y, z);
    target.add(mesh);
    return mesh;
  };
  const halo = (x: number, y: number, z: number, w: number, h: number, opacity: number) => {
    const sprite = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: glow, color: 0xe8ffc2, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }),
    );
    sprite.scale.set(w, h, 1);
    sprite.position.set(x, y, z);
    target.add(sprite);
  };

  box(52, 11, 35, standard(0x2b382e, 0.9, { side: THREE.BackSide }), 0, 5.4, 0).receiveShadow = true;

  const board = standard(0x1b241d, 0.5);
  const trim = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.55, 0.9, 0.12) });
  const sides = [[44, 0.08, 0, -11.6], [44, 0.08, 0, 11.6], [0.08, 23.2, 22.4, 0], [0.08, 23.2, -22.4, 0]];
  for (const [w, d, x, z] of sides) {
    box(w, 1, d, board, x, 0.5, z);
    box(w, 0.035, d + 0.02, trim, x, 1.02, z);
  }

  target = roof;
  const ribs = new THREE.InstancedMesh(new THREE.BoxGeometry(0.12, 11, 0.1), standard(0x263129, 0.7), 104);
  const at = new THREE.Matrix4();
  for (let i = 0; i < 104; i++) ribs.setMatrixAt(i, at.makeTranslation(-25.5 + (i >> 1), 5.5, i % 2 ? -17.4 : 17.4));
  roof.add(ribs);

  const steel = standard(0x39443b, 0.5, { metalness: 0.4 });
  for (let x = -24; x <= 24; x += 6) {
    box(0.14, 0.14, 35, steel, x, 9.9, 0);
    box(0.1, 0.1, 35, steel, x, 9.1, 0);
    for (let j = 0; j < 18; j++) box(0.06, 1.15, 0.06, steel, x, 9.5, -16.5 + j * 1.94).rotation.x = j % 2 ? 0.75 : -0.75;
  }

  const lamp = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 3.5, 2.7), fog: false });
  const beamFade = canvasTexture(8, 256, (ctx) => {
    const g = ctx.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, "rgba(235,255,205,.55)");
    g.addColorStop(1, "rgba(235,255,205,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 8, 256);
  });
  const beam = new THREE.MeshBasicMaterial({
    map: beamFade, transparent: true, opacity: 0.11, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
  });
  for (const x of [-16, -8, 0, 8, 16]) {
    for (const z of [-7, 7]) {
      box(1.9, 0.14, 0.8, steel, x, 8.72, z);
      box(1.7, 0.05, 0.62, lamp, x, 8.62, z);
      halo(x, 8.5, z, 5.5, 4, 0.5);
      const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 3.4, 8.4, 32, 1, true), beam);
      cone.position.set(x, 4.4, z);
      roof.add(cone);
    }
  }

  target = walls;
  // Floodlight banks on the far wall backlight the opening shot.
  for (const z of [-8.6, 8.6]) {
    box(0.2, 2.3, 4.2, steel, 25.7, 5.1, z);
    for (let i = 0; i < 8; i++) box(0.1, 0.8, 0.78, lamp, 25.55, 4.6 + (i >> 2) * 1.05, z - 1.5 + (i % 4));
    halo(25, 5.1, z, 19, 13, 0.75);
  }
  return { walls, roof };
}

export function createDust(glow: THREE.Texture): THREE.Points {
  const points = new Float32Array(700 * 3);
  for (let i = 0; i < points.length; i += 3) {
    points[i] = (Math.random() - 0.5) * 44;
    points[i + 1] = Math.random() * 8;
    points[i + 2] = (Math.random() - 0.5) * 24;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(points, 3));
  return new THREE.Points(
    geometry,
    new THREE.PointsMaterial({ map: glow, size: 0.07, color: 0xe9ffc4, transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending }),
  );
}
