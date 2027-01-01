import * as THREE from "three";
import { BALL_RADIUS, createBall, dropHeight } from "./ball";
import { LIME, createDust, createGlowTexture, createGoal, createGrass, createHall, createPitch, createReflections } from "./hall";

/** Camera for the opening shot. `shift` slides the picture, as a share of the screen, to leave room for the text. */
const WIDE = { eye: [-0.7, 0.15, -0.175], look: [0.35, 0.2, -0.175], fov: 37, shift: [-0.085, 0] };
const PHONE = { eye: [-1.04, 0.138, -0.03], look: [0.35, 0.19, -0.03], fov: 37, shift: [0, 0.32] };
/** Keep in step with the phone layout in globals.css. */
const PHONE_LAYOUT = "(max-width: 819px), (max-aspect-ratio: 1/1)";
const MAX_PIXEL_RATIO = 1.6;
const MIN_PIXEL_RATIO = 0.8;
const INTRO_SECONDS = 3;

type Events = { onReady: () => void; onLost: () => void };

/** Starts the court on `canvas` and returns a function that stops it and frees the GPU. */
export function createCourt(canvas: HTMLCanvasElement, { onReady, onLost }: Events): () => void {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const phone = matchMedia(PHONE_LAYOUT);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0a0e0b);
  scene.fog = new THREE.FogExp2(0x0c120d, 0.014);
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
  scene.add(createPitch(), createGrass(smallScreen ? 30000 : 52000), createGoal(), createHall(glow), dust, ball, contactShadow);

  scene.add(new THREE.HemisphereLight(0xdfeedd, 0x14301a, 0.55));
  for (const [x, z] of [[0, 0], [13, -5], [13, 5]]) {
    const spot = new THREE.SpotLight(0xf2ffe2, 260, 32, 0.95, 0.7, 2);
    spot.position.set(x, 10, z);
    spot.target.position.set(x, 0, z);
    scene.add(spot, spot.target);
  }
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

  const camera = new THREE.PerspectiveCamera(37, 1, 0.02, 120);
  const pointer = { x: 0, y: 0, easedX: 0, easedY: 0 };
  let width = 0;
  let height = 0;
  let pixelRatio = Math.min(devicePixelRatio || 1, MAX_PIXEL_RATIO);
  let elapsed = 0;
  let last = performance.now();
  let slowFrames = 0;
  let onScreen = true;
  let frame = 0;
  let stopped = false;

  const draw = (dt: number) => {
    const still = reduced.matches;
    elapsed += dt;

    const shot = phone.matches ? PHONE : WIDE;
    const ease = 1 - Math.exp(-dt * 3);
    pointer.easedX += (pointer.x - pointer.easedX) * ease;
    pointer.easedY += (pointer.y - pointer.easedY) * ease;
    const swayX = still ? 0 : Math.sin(elapsed * 0.35) * 0.05 + pointer.easedX * 0.08;
    const swayY = still ? 0 : Math.sin(elapsed * 0.27) * 0.0125 - pointer.easedY * 0.035;
    camera.position.set(shot.eye[0], Math.max(0.07, shot.eye[1] + swayY), shot.eye[2] + swayX);
    camera.fov = shot.fov;
    camera.lookAt(shot.look[0], shot.look[1], shot.look[2]);
    camera.setViewOffset(width, height, shot.shift[0] * width, shot.shift[1] * height, width, height);

    const lift = still ? 0 : dropHeight(elapsed - 0.25);
    ball.position.y = BALL_RADIUS + lift;
    if (!still) ball.rotation.y += dt * (0.22 + 2.2 * Math.max(0, 1 - elapsed / INTRO_SECONDS));
    contactShadow.material.opacity = Math.max(0, 0.85 - lift * 1.6);
    dust.rotation.y = elapsed * 0.004;

    renderer.render(scene, camera);
  };

  const resize = () => {
    width = canvas.clientWidth || 1;
    height = canvas.clientHeight || 1;
    camera.aspect = width / height;
    renderer.setPixelRatio(pixelRatio);
    renderer.setSize(width, height, false);
    draw(0);
  };

  const loop = (now: number) => {
    frame = requestAnimationFrame(loop);
    const gap = now - last;
    last = Math.max(last, now);
    if (!onScreen || reduced.matches) return;
    draw(THREE.MathUtils.clamp(gap / 1000, 0, 0.1));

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
  const redraw = () => draw(0);
  const sizes = new ResizeObserver(resize);
  const visibility = new IntersectionObserver(([entry]) => (onScreen = entry.isIntersecting));
  visibility.observe(canvas);
  addEventListener("pointermove", onPointer, { passive: true });
  reduced.addEventListener("change", redraw);
  canvas.addEventListener("webglcontextlost", onLost);

  // Prepare the shaders in the background so the page stays responsive, then drop the ball.
  renderer
    .compileAsync(scene, camera)
    .then(() => {
      if (stopped) return;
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

  return () => {
    stopped = true;
    cancelAnimationFrame(frame);
    sizes.disconnect();
    visibility.disconnect();
    removeEventListener("pointermove", onPointer);
    reduced.removeEventListener("change", redraw);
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
  };
}
