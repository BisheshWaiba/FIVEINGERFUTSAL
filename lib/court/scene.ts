import * as THREE from "three";
import { BALL_RADIUS, createBall, dropHeight } from "./ball";
import { LIME, createDust, createGlowTexture, createGoal, createGrass, createHall, createPitch, createReflections } from "./hall";
import { ZoneGrid, type Zone } from "./zones";

export type View = "home" | "book";

export type Court = {
  /** Flies the camera to another stop. */
  goTo: (view: View) => void;
  setZones: (zones: Zone[]) => void;
  /** HTML labels to keep over the booking zones, one per hour. Pass an empty list to let go of them. */
  setLabels: (labels: HTMLElement[]) => void;
  destroy: () => void;
};

type Options = { view: View; hours: number; onReady: () => void; onLost: () => void };

/** `shift` slides the picture, as a share of the screen, to leave room for the text. `sway` is the idle drift in metres. */
type Shot = { eye: THREE.Vector3; look: THREE.Vector3; fov: number; shiftX: number; shiftY: number; sway: number };

const shot = (eye: number[], look: number[], fov: number, shiftX: number, shiftY: number, sway: number): Shot => ({
  eye: new THREE.Vector3(...eye),
  look: new THREE.Vector3(...look),
  fov,
  shiftX,
  shiftY,
  sway,
});

const SHOTS: Record<View, { wide: Shot; phone: Shot }> = {
  home: {
    wide: shot([-0.7, 0.15, -0.175], [0.35, 0.2, -0.175], 37, -0.085, 0, 0.05),
    phone: shot([-1.04, 0.138, -0.03], [0.35, 0.19, -0.03], 37, 0, 0.32, 0.05),
  },
  book: {
    wide: shot([0, 54, 27], [0, 0, 0.8], 40, 0, 0, 0.3),
    phone: shot([0, 124, 61], [0, 0, 0.8], 40, 0, 0.29, 0.3),
  },
};
/** Wide screens: pixels kept clear for the booking form (gutter, form and gap in globals.css) and at the right edge. */
const FORM_WIDTH = 64 + 400 + 16;
const EDGE = 16;
/** How wide the court and its goals look from the booking camera, in screen heights. */
const COURT_SPAN = 1.1;
const PHONE_ASPECT = 390 / 844;

/** Ceiling lights, spread out when seen from above so the whole court is lit. */
const SPOTS = [
  { home: [0, 0], book: [0, 0] },
  { home: [13, -5], book: [13, 0] },
  { home: [13, 5], book: [-13, 0] },
];

/** Keep in step with the phone layout in globals.css. */
const PHONE_LAYOUT = "(max-width: 819px), (max-aspect-ratio: 1/1)";
const MAX_PIXEL_RATIO = 1.6;
const MIN_PIXEL_RATIO = 0.8;
const INTRO_SECONDS = 3;
const ROOF_HEIGHT = 8.6;

const { lerp, clamp } = THREE.MathUtils;
const smooth = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);

/** Starts the court on `canvas`. */
export function createCourt(canvas: HTMLCanvasElement, { view: firstView, hours, onReady, onLost }: Options): Court {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const phone = matchMedia(PHONE_LAYOUT);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0a0e0b);
  const fog = new THREE.FogExp2(0x0c120d, 0.014);
  scene.fog = fog;
  scene.environment = createReflections(renderer);

  const glow = createGlowTexture();
  const ball = createBall();
  const contactShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(0.5, 0.5),
    new THREE.MeshBasicMaterial({ map: glow, color: 0x000000, transparent: true, depthWrite: false }),
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.012;
  const dust = createDust(glow);
  const smallScreen = Math.min(innerWidth, innerHeight) < 600;
  const grass = createGrass(smallScreen ? 30000 : 52000);
  const { walls, roof } = createHall(glow);
  const zones = new ZoneGrid(hours);
  scene.add(createPitch(), grass, createGoal(1), createGoal(-1), walls, roof, dust, ball, contactShadow, zones.group);

  scene.add(new THREE.HemisphereLight(0xdfeedd, 0x14301a, 0.55));
  const spots = SPOTS.map(() => new THREE.SpotLight(0xf2ffe2, 260, 32, 0.95, 0.7, 2));
  for (const spot of spots) scene.add(spot, spot.target);
  const key = new THREE.DirectionalLight(0xfbffe9, 1.5);
  key.position.set(-0.6, 4, -2.2);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.bias = -0.0004;
  key.shadow.radius = 5;
  Object.assign(key.shadow.camera, { left: -1.2, right: 1.2, top: 1.2, bottom: -1.2, near: 0.1, far: 12 });
  scene.add(key);
  const rim = new THREE.PointLight(LIME, 0.9, 3, 2);
  rim.position.set(0.5, 0.35, 0.4);
  scene.add(rim);

  const camera = new THREE.PerspectiveCamera(37, 1, 0.02, 260);
  const pointer = { x: 0, y: 0, easedX: 0, easedY: 0 };
  let width = 1;
  let height = 1;
  let pixelRatio = Math.min(devicePixelRatio || 1, MAX_PIXEL_RATIO);
  let elapsed = 0;
  let last = performance.now();
  let slowFrames = 0;
  let onScreen = true;
  let frame = 0;
  let running = false;
  let stopped = false;
  let labels: HTMLElement[] = [];
  let view = firstView;

  /** Where the camera should rest at the current stop and screen shape. */
  const restingShot = (): Shot => {
    const base = SHOTS[view][phone.matches ? "phone" : "wide"];
    if (view === "home") return base;
    const room = Math.max(200, width - FORM_WIDTH - EDGE);
    const back = phone.matches ? clamp((PHONE_ASPECT * height) / width, 0.45, 1.3) : Math.max(1, (COURT_SPAN * height) / room);
    const shiftX = phone.matches ? 0 : 0.5 - (FORM_WIDTH + room / 2) / width;
    return { ...base, shiftX, eye: base.eye.clone().sub(base.look).multiplyScalar(back).add(base.look) };
  };

  let from = restingShot();
  let to = from;
  let current = from;
  /** 0 at the home stop, 1 at the booking stop. */
  let above = { from: view === "book" ? 1 : 0, to: view === "book" ? 1 : 0, now: view === "book" ? 1 : 0 };
  let progress = 1;
  let flightSeconds = 1;
  let flightLift = 0;

  const draw = (dt: number) => {
    const still = reduced.matches;
    elapsed += dt;

    if (progress < 1) {
      progress = Math.min(1, progress + dt / flightSeconds);
      const k = smooth(progress);
      current = {
        eye: from.eye.clone().lerp(to.eye, k),
        look: from.look.clone().lerp(to.look, k),
        fov: lerp(from.fov, to.fov, k),
        shiftX: lerp(from.shiftX, to.shiftX, k),
        shiftY: lerp(from.shiftY, to.shiftY, k),
        sway: lerp(from.sway, to.sway, k),
      };
      current.eye.y += Math.sin(k * Math.PI) * flightLift;
      above.now = lerp(above.from, above.to, k);
    }

    const ease = 1 - Math.exp(-dt * 3);
    pointer.easedX += (pointer.x - pointer.easedX) * ease;
    pointer.easedY += (pointer.y - pointer.easedY) * ease;
    const sway = still ? 0 : current.sway;
    const right = new THREE.Vector3().subVectors(current.look, current.eye).cross(camera.up).normalize();
    camera.position.copy(current.eye).addScaledVector(right, sway * (Math.sin(elapsed * 0.35) + pointer.easedX * 1.6));
    camera.position.y = Math.max(0.07, camera.position.y + sway * (Math.sin(elapsed * 0.27) * 0.25 - pointer.easedY * 0.7));
    const overRoof = camera.position.y > ROOF_HEIGHT;
    camera.fov = current.fov;
    camera.near = overRoof ? 2 : 0.02;
    camera.lookAt(current.look);
    camera.setViewOffset(width, height, current.shiftX * width, current.shiftY * height, width, height);
    camera.updateMatrixWorld();

    roof.visible = !overRoof;
    dust.visible = !overRoof;
    fog.density = overRoof ? 0.002 : 0.014;
    grass.visible = camera.position.y < 1.6;
    spots.forEach((spot, i) => {
      const { home, book } = SPOTS[i];
      const x = lerp(home[0], book[0], above.now);
      const z = lerp(home[1], book[1], above.now);
      spot.position.set(x, 10, z);
      spot.target.position.set(x, 0, z);
    });

    const lift = still ? 0 : dropHeight(elapsed - 0.25);
    ball.position.y = BALL_RADIUS + lift;
    if (!still) ball.rotation.y += dt * (0.22 + 2.2 * Math.max(0, 1 - elapsed / INTRO_SECONDS));
    contactShadow.material.opacity = Math.max(0, 0.85 - lift * 1.6);
    contactShadow.visible = !overRoof;
    dust.rotation.y = elapsed * 0.004;

    const arrived = view === "book" && progress > 0.55;
    zones.update(arrived, still ? 1 : Math.min(1, dt * 7));
    if (labels.length) {
      zones.placeLabels(labels, camera, width, height);
      const opacity = view === "book" && progress > 0.8 ? "1" : "0";
      for (const label of labels) label.style.opacity = opacity;
    }

    renderer.render(scene, camera);
  };

  /** Redraws right away when nothing is animating. */
  const refresh = () => {
    if (running && reduced.matches) draw(0);
  };

  const resize = () => {
    width = canvas.clientWidth || 1;
    height = canvas.clientHeight || 1;
    camera.aspect = width / height;
    renderer.setPixelRatio(pixelRatio);
    renderer.setSize(width, height, false);
    to = restingShot();
    if (progress >= 1) current = to;
    draw(0);
  };

  const loop = (now: number) => {
    frame = requestAnimationFrame(loop);
    const gap = now - last;
    last = Math.max(last, now);
    if (!onScreen || reduced.matches) return;
    draw(clamp(gap / 1000, 0, 0.1));

    // Drop the resolution a step on devices that can't keep up.
    slowFrames = gap > 26 && gap < 500 ? slowFrames + 1 : Math.max(0, slowFrames - 0.5);
    if (slowFrames > 45 && pixelRatio > MIN_PIXEL_RATIO) {
      pixelRatio = Math.max(MIN_PIXEL_RATIO, pixelRatio - 0.25);
      slowFrames = 0;
      resize();
    }
  };

  const onPointer = (event: PointerEvent) => {
    if (event.pointerType === "touch") return;
    pointer.x = (event.clientX / innerWidth) * 2 - 1;
    pointer.y = (event.clientY / innerHeight) * 2 - 1;
  };
  const sizes = new ResizeObserver(resize);
  const visibility = new IntersectionObserver(([entry]) => (onScreen = entry.isIntersecting));
  visibility.observe(canvas);
  addEventListener("pointermove", onPointer, { passive: true });
  reduced.addEventListener("change", refresh);
  canvas.addEventListener("webglcontextlost", onLost);

  // Prepare the shaders in the background so the page stays responsive, then drop the ball.
  renderer
    .compileAsync(scene, camera)
    .then(() => {
      if (stopped) return;
      running = true;
      resize();
      sizes.observe(canvas);
      last = performance.now();
      frame = requestAnimationFrame(loop);
      onReady();
    })
    .catch((error) => {
      console.error("3D court could not start", error);
      if (!stopped) onLost();
    });

  return {
    goTo(next) {
      if (next === view) return;
      view = next;
      to = restingShot();
      const target = next === "book" ? 1 : 0;
      if (!running || reduced.matches) {
        current = to;
        progress = 1;
        above = { from: target, to: target, now: target };
        refresh();
        return;
      }
      from = current;
      above = { from: above.now, to: target, now: above.now };
      const distance = from.eye.distanceTo(to.eye);
      flightSeconds = Math.min(2.4, 1.3 + distance * 0.03);
      flightLift = Math.min(3, distance * 0.08);
      progress = 0;
    },
    setZones(next) {
      zones.set(next);
      refresh();
    },
    setLabels(next) {
      labels = next;
      refresh();
    },
    destroy() {
      stopped = true;
      running = false;
      cancelAnimationFrame(frame);
      sizes.disconnect();
      visibility.disconnect();
      removeEventListener("pointermove", onPointer);
      reduced.removeEventListener("change", refresh);
      canvas.removeEventListener("webglcontextlost", onLost);
      scene.traverse((object) => {
        if (!(object instanceof THREE.Mesh || object instanceof THREE.Points || object instanceof THREE.LineSegments || object instanceof THREE.Sprite)) return;
        object.geometry.dispose();
        for (const value of Object.values(object.material)) if (value instanceof THREE.Texture) value.dispose();
        object.material.dispose();
      });
      scene.environment?.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
