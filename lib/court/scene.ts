import * as THREE from "three";
import type { FeatureId } from "../site";
import { BALL_RADIUS, createBall, dropHeight, SHOT_SECONDS, shotPath } from "./ball";
import { createBuilding, FEATURE_SPOTS } from "./building";
import { createGoal } from "./goal";
import { LIME, createDust, createGlowTexture, createGrass, createHall, createPitch, createReflections } from "./hall";
import { ZoneGrid, type Zone } from "./zones";

export type View = "home" | "about" | "facilities" | "pricing" | "book" | "gallery" | "why" | "contact";

export type Court = {
  /** Flies the camera to another stop. */
  goTo: (view: View) => void;
  /** At the facilities stop, walks over to one feature, or back to the whole hall. */
  focusOn: (feature: FeatureId | null) => void;
  /** HTML tags to keep over the features while the whole hall is in view. */
  setTags: (tags: Map<FeatureId, HTMLElement>) => void;
  /** At the pricing stop, shoots at the goal. Returns how long to watch in milliseconds, or 0 if there is nothing to see. */
  shoot: () => number;
  setZones: (zones: Zone[]) => void;
  /** HTML labels to keep over the booking zones, one per hour. Pass an empty list to let go of them. */
  setLabels: (labels: HTMLElement[]) => void;
  destroy: () => void;
};

type Options = { view: View; hours: number; features: FeatureId[]; onReady: () => void; onLost: () => void };

/** `shift` slides the picture, as a share of the screen, to leave room for the text. `sway` is the idle drift in metres. `lights` is where the ceiling lights hang. `atDoors` moves the accent light from the ball (0) to the far doors (1). `roofLift` is how many metres the roof hovers above its place. */
type Shot = { eye: THREE.Vector3; look: THREE.Vector3; fov: number; shiftX: number; shiftY: number; sway: number; lights: THREE.Vector3[]; atDoors: number; roofLift: number };

const shot = (eye: number[], look: number[], fov: number, shiftX: number, shiftY: number, sway: number, lights: THREE.Vector3[]): Shot => ({
  eye: new THREE.Vector3(...eye),
  look: new THREE.Vector3(...look),
  fov,
  shiftX,
  shiftY,
  sway,
  lights,
  atDoors: lights === LIGHTS.facilities ? 1 : 0,
  roofLift: lights === LIGHTS.about ? 11 : 0,
});

const hang = (...places: [x: number, z: number][]) => places.map(([x, z]) => new THREE.Vector3(x, 10, z));
/** Three lights each, so the shaders never have to be rebuilt between stops. */
const LIGHTS: Record<View, THREE.Vector3[]> = {
  home: hang([0, 0], [13, -5], [13, 5]),
  about: hang([0, 3], [14, 3], [-14, 3]),
  facilities: hang([-13, -3], [0, 5], [11, 0]),
  pricing: hang([0, 0], [13, -5], [13, 5]),
  book: hang([0, 0], [13, 0], [-13, 0]),
  gallery: hang([0, 0], [13, -5], [-10, 4]),
  why: hang([0, 5], [13, 6], [-13, 6]),
  contact: hang([0, 0], [14, -3], [-13, 0]),
};

/** Where the ball lies at each stop: on the centre spot, six metres out for the shot, or in the net where that shot ends. */
const CENTRE = new THREE.Vector3(0, 0, 0);
const SIX_METRES = new THREE.Vector3(14, 0, 0);
const IN_NET = new THREE.Vector3(20.62, 0, 0.22);
const ballSpot = (view: View) => (view === "pricing" ? SIX_METRES : view === "contact" ? IN_NET : CENTRE);

/** The ball's accent light is placed relative to the ball. */
const ACCENT = {
  ball: { position: new THREE.Vector3(0.5, 0.35, 0.4), color: new THREE.Color(LIME), intensity: 0.9, reach: 3, decay: 2 },
  doors: { position: new THREE.Vector3(-20.5, 5, -1), color: new THREE.Color(0xf2ffe2), intensity: 90, reach: 16, decay: 1.6 },
};

const SHOTS: Record<View, { wide: Shot; phone: Shot }> = {
  home: {
    wide: shot([-0.7, 0.15, -0.175], [0.35, 0.2, -0.175], 37, -0.085, 0, 0.05, LIGHTS.home),
    phone: shot([-1.04, 0.138, -0.03], [0.35, 0.19, -0.03], 37, 0, 0.32, 0.05, LIGHTS.home),
  },
  about: {
    wide: shot([-31, 29, -38], [1, 1, 1], 46, 0, 0.02, 1.2, LIGHTS.about),
    phone: shot([-31, 29, -38], [1, 1, 1], 46, 0, 0.25, 1.2, LIGHTS.about),
  },
  facilities: {
    wide: shot([20.5, 6.6, -2.5], [-9, 1.6, -2.5], 52, 0, 0, 0.25, LIGHTS.facilities),
    phone: shot([20.5, 6.6, -2.5], [-9, 1.6, 0.4], 74, 0, 0.26, 0.25, LIGHTS.facilities),
  },
  pricing: {
    wide: shot([11.7, 0.5, -0.5], [20, 0.95, -0.1], 38, 0, 0, 0.06, LIGHTS.pricing),
    phone: shot([10.9, 0.5, -0.5], [20, 0.95, -0.1], 58, 0, 0.295, 0.06, LIGHTS.pricing),
  },
  book: {
    wide: shot([0, 54, 27], [0, 0, 0.8], 40, 0, 0, 0.3, LIGHTS.book),
    phone: shot([0, 124, 61], [0, 0, 0.8], 40, 0, 0.29, 0.3, LIGHTS.book),
  },
  gallery: {
    wide: shot([-17, 2.2, 8.4], [10, 1.8, -5], 50, 0, 0, 0.3, LIGHTS.gallery),
    phone: shot([-17, 2.2, 8.4], [10, 1.8, -5], 70, 0, 0, 0.3, LIGHTS.gallery),
  },
  why: {
    wide: shot([0, 3.4, -15.5], [0, 2.3, 14], 52, 0, 0.2, 0.3, LIGHTS.why),
    phone: shot([10.45, 3.2, -8], [10.45, 2.3, 14], 66, 0, 0.29, 0.2, LIGHTS.why),
  },
  contact: {
    wide: shot([22.1, 0.5, 0.95], [20.1, 0.34, 0.05], 40, 0, 0, 0.05, LIGHTS.contact),
    phone: shot([22.1, 0.5, 0.95], [20.1, 0.34, 0.05], 50, 0, 0.47, 0.05, LIGHTS.contact),
  },
};
/** Wide screens: pixels kept clear for the panel (gutter, panel and gap in globals.css) and at the right edge. */
const FORM_WIDTH = 64 + 400 + 16;
const EDGE = 16;
/** How far to either side the hall view must reach, as a share of the distance ahead. */
const HALL_REACH = 0.42;
/** How wide the court and its goals look from the booking camera, in screen heights. */
const COURT_SPAN = 1.1;
/** The same for the whole hall seen from outside. */
const HALL_SPAN = 1.26;
/** From the ball to the light that casts its shadow. */
const KEY_OFFSET = new THREE.Vector3(-0.6, 4, -2.2);
const PHONE_ASPECT = 390 / 844;

/** Keep in step with the phone layout in globals.css. */
const PHONE_LAYOUT = "(max-width: 819px), (max-aspect-ratio: 1/1)";
const MAX_PIXEL_RATIO = 1.6;
const MIN_PIXEL_RATIO = 0.8;
const INTRO_SECONDS = 3;
const ROOF_HEIGHT = 8.6;

const { lerp, clamp } = THREE.MathUtils;

/** Where to look while turning round on the spot, `k` of the way from one shot to the other. */
function turn(from: Shot, to: Shot, k: number, eye: THREE.Vector3): THREE.Vector3 {
  const a = new THREE.Spherical().setFromVector3(from.look.clone().sub(from.eye));
  const b = new THREE.Spherical().setFromVector3(to.look.clone().sub(to.eye));
  const angle = THREE.MathUtils.euclideanModulo(b.theta - a.theta + Math.PI, Math.PI * 2) - Math.PI;
  return new THREE.Vector3().setFromSphericalCoords(lerp(a.radius, b.radius, k), lerp(a.phi, b.phi, k), a.theta + angle * k).add(eye);
}

const smooth = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);

/** Starts the court on `canvas`. */
export function createCourt(canvas: HTMLCanvasElement, { view: firstView, hours, features, onReady, onLost }: Options): Court {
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
  const dust = createDust(glow);
  const smallScreen = Math.min(innerWidth, innerHeight) < 600;
  const grass = createGrass(smallScreen ? 30000 : 52000);
  const { walls, ribs, roof } = createHall(glow);
  const building = createBuilding(features);
  const farGoal = createGoal(1);
  const zones = new ZoneGrid(hours);
  scene.add(createPitch(), grass, farGoal.group, createGoal(-1).group, walls, ribs, roof, building.group, dust, ball, contactShadow, zones.group);

  scene.add(new THREE.HemisphereLight(0xdfeedd, 0x14301a, 0.55));
  const spots = LIGHTS.home.map(() => new THREE.SpotLight(0xf2ffe2, 260, 32, 0.95, 0.7, 2));
  for (const spot of spots) scene.add(spot, spot.target);
  const key = new THREE.DirectionalLight(0xfbffe9, 1.5);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.bias = -0.0004;
  key.shadow.radius = 5;
  Object.assign(key.shadow.camera, { left: -1.2, right: 1.2, top: 1.2, bottom: -1.2, near: 0.1, far: 12 });
  scene.add(key, key.target);
  // One accent light does two jobs: a second one would slow every page down.
  const accent = new THREE.PointLight();
  scene.add(accent);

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
  let tags = new Map<FeatureId, HTMLElement>();
  let view = firstView;
  let ballHome = ballSpot(firstView);
  /** Set when the ball has to be put down somewhere new; it happens mid-flight, out of sight. */
  let moveBall = false;
  /** Seconds since the last shot was struck (below zero just before it), or null while the ball is at rest. */
  let shotTime: number | null = null;
  /** Seconds spent watching the stand. */
  let waveTime = 0;
  let focus: FeatureId | null = null;

  /** Where the camera should rest at the current stop and screen shape. */
  const restingShot = (): Shot => {
    const base = SHOTS[view][phone.matches ? "phone" : "wide"];
    if (view === "home" || view === "gallery" || view === "why") return base;
    const room = Math.max(200, width - FORM_WIDTH - EDGE);
    const back = phone.matches ? clamp((PHONE_ASPECT * height) / width, 0.45, 1.3) : Math.max(1, (COURT_SPAN * height) / room);
    const shiftX = phone.matches ? 0 : 0.5 - (FORM_WIDTH + room / 2) / width;
    if (view === "pricing" || view === "contact") return { ...base, shiftX };
    if (view === "about") {
      const away = Math.max(1, (HALL_SPAN * height) / (phone.matches ? width : room));
      return { ...base, shiftX, eye: base.eye.clone().sub(base.look).multiplyScalar(away).add(base.look) };
    }
    if (view === "facilities") {
      if (!focus) {
        if (phone.matches) return base;
        const needed = 2 * THREE.MathUtils.radToDeg(Math.atan((HALL_REACH * height) / room));
        return { ...base, shiftX, fov: Math.max(base.fov, needed) };
      }
      const spot = FEATURE_SPOTS[focus];
      const { eye, look, fov } = phone.matches ? (spot.phone ?? { ...spot, fov: 66 }) : spot;
      return shot(eye, look, fov, shiftX, base.shiftY, 0.12, base.lights);
    }
    return { ...base, shiftX, eye: base.eye.clone().sub(base.look).multiplyScalar(back).add(base.look) };
  };

  let from = restingShot();
  let to = from;
  let current = from;
  let progress = 1;
  let flightSeconds = 1;
  let flightLift = 0;
  /** The flight ends looking back the way it came, so the camera turns round instead of tipping over. */
  let turning = false;

  const draw = (dt: number) => {
    const still = reduced.matches;
    elapsed += dt;

    if (progress < 1) {
      progress = Math.min(1, progress + dt / flightSeconds);
      const k = smooth(progress);
      const eye = from.eye.clone().lerp(to.eye, k);
      current = {
        eye,
        look: turning ? turn(from, to, k, eye) : from.look.clone().lerp(to.look, k),
        fov: lerp(from.fov, to.fov, k),
        shiftX: lerp(from.shiftX, to.shiftX, k),
        shiftY: lerp(from.shiftY, to.shiftY, k),
        sway: lerp(from.sway, to.sway, k),
        atDoors: lerp(from.atDoors, to.atDoors, k),
        roofLift: lerp(from.roofLift, to.roofLift, k),
        lights: from.lights.map((light, i) => light.clone().lerp(to.lights[i], k)),
      };
      const lift = Math.sin(k * Math.PI) * flightLift;
      current.eye.y += lift;
      if (turning) current.look.y += lift;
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

    // Looking steeply down, as when booking, only the court itself is shown.
    const down = camera.position.y - current.look.y;
    const steep = overRoof && down > 1.3 * Math.hypot(camera.position.x - current.look.x, camera.position.z - current.look.z);
    ribs.visible = !overRoof;
    building.group.visible = !steep;
    roof.visible = !overRoof || (!steep && current.roofLift > 0.5);
    roof.position.y = current.roofLift;
    dust.visible = !overRoof;
    fog.density = overRoof ? 0.002 : 0.014;
    grass.visible = camera.position.y < 1.6;
    spots.forEach((spot, i) => {
      spot.position.copy(current.lights[i]);
      spot.target.position.copy(spot.position).setY(0);
    });

    if (moveBall && progress > 0.5) {
      moveBall = false;
      ballHome = ballSpot(view);
      // At the last stop a shot comes in just as the camera settles behind the net.
      shotTime = view === "contact" && !still ? -0.4 * flightSeconds : null;
      farGoal.ripple(Infinity);
    }
    // The close-up grass, shadow light and accent light go wherever the ball is put down.
    grass.position.copy(ballHome);
    key.target.position.copy(ballHome);
    key.position.copy(ballHome).add(KEY_OFFSET);
    accent.position.copy(ballHome).add(ACCENT.ball.position).lerp(ACCENT.doors.position, current.atDoors);
    accent.color.lerpColors(ACCENT.ball.color, ACCENT.doors.color, current.atDoors);
    accent.intensity = lerp(ACCENT.ball.intensity, ACCENT.doors.intensity, current.atDoors);
    accent.distance = lerp(ACCENT.ball.reach, ACCENT.doors.reach, current.atDoors);
    accent.decay = lerp(ACCENT.ball.decay, ACCENT.doors.decay, current.atDoors);

    const lift = still ? 0 : dropHeight(elapsed - 0.25);
    ball.position.copy(ballHome);
    ball.position.y = BALL_RADIUS + lift;
    if (shotTime !== null) {
      shotTime += dt;
      const { x, y, z, inNet } = shotPath(Math.max(0, shotTime));
      ball.position.set(SIX_METRES.x + x, BALL_RADIUS + y, SIX_METRES.z + z);
      if (inNet) farGoal.ripple(inNet);
      else ball.rotation.z -= dt * 22;
    }
    contactShadow.position.set(ball.position.x, 0.012, ball.position.z);
    if (!still) ball.rotation.y += dt * (0.22 + 2.2 * Math.max(0, 1 - elapsed / INTRO_SECONDS));
    contactShadow.material.opacity = Math.max(0, 0.85 - (ball.position.y - BALL_RADIUS) * 1.6);
    contactShadow.visible = !overRoof;
    dust.rotation.y = elapsed * 0.004;

    if (view === "why" && !still) waveTime += progress < 0.8 ? 0 : dt;
    else waveTime = 0;
    building.wave(waveTime || null);

    const arrived = view === "book" && progress > 0.55;
    zones.update(arrived, still ? 1 : Math.min(1, dt * 7));
    if (labels.length) {
      zones.placeLabels(labels, camera, width, height);
      const opacity = view === "book" && progress > 0.8 ? "1" : "0";
      for (const label of labels) label.style.opacity = opacity;
    }

    const showTags = view === "facilities" && !focus && progress > 0.8 && !phone.matches;
    for (const [id, tag] of tags) {
      const at = new THREE.Vector3(...FEATURE_SPOTS[id].tag).project(camera);
      const x = ((at.x + 1) / 2) * width;
      const y = ((1 - at.y) / 2) * height;
      tag.style.transform = `translate(${x}px, ${y}px)`;
      tag.style.visibility = showTags && at.z < 1 && x > FORM_WIDTH + 16 && x < width - 120 ? "visible" : "hidden";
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

  /** Flies to wherever the camera should now rest. */
  const fly = () => {
    to = restingShot();
    if (!running || reduced.matches) {
      current = to;
      progress = 1;
      refresh();
      return;
    }
    from = current;
    const distance = from.eye.distanceTo(to.eye);
    flightSeconds = Math.min(2.4, 1.3 + distance * 0.03);
    flightLift = Math.min(3, distance * 0.08);
    const before = from.look.clone().sub(from.eye).setY(0).normalize();
    const after = to.look.clone().sub(to.eye).setY(0).normalize();
    turning = before.dot(after) < -0.3 && Math.max(from.eye.y, to.eye.y) < ROOF_HEIGHT;
    progress = 0;
  };

  return {
    goTo(next) {
      if (next === view) return;
      view = next;
      moveBall = true;
      fly();
    },
    focusOn(next) {
      if (next === focus) return;
      focus = next;
      if (view === "facilities") fly();
    },
    setTags(next) {
      tags = next;
      refresh();
    },
    shoot() {
      if (view !== "pricing" || !running || reduced.matches || moveBall || shotTime !== null) return 0;
      shotTime = 0;
      return SHOT_SECONDS * 1000;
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
