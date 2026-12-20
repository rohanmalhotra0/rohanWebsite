import {
  ACESFilmicToneMapping,
  Box3,
  Matrix4,
  MeshStandardMaterial,
  PCFShadowMap,
  PerspectiveCamera,
  Plane,
  Ray,
  Raycaster,
  Scene,
  Vector2,
  Vector3,
  Vector4,
  WebGLRenderer,
} from 'three';
import { buildRobot, createMaterials } from './model';
import { createController } from './robot';
import { createBrain, STATUS } from './brain';
import { boneGeometry, createToy, DRAG_LIFT, TOY_REST } from './toy';
import { createStage } from './stage';
import { createFeed } from './feed';
import { approach, clamp, damp, lerp, smooth } from './math';
import { readPalette } from '../palette';

const LAB = { theme: 'dark', bg: '#0d1016', fg: '#e4eeff', accent: '#589bff' };
const ROOMS = {
  park: () => import('./rooms/park.js'),
  office: () => import('./rooms/office.js'),
};
const ROOM_TARGET = new Vector3(0, 0.55, -0.32);
const ROOM_DISTANCE = 8.5;
const SCAN_DURATION = 2.4;
const HOME = { x: 0, z: 0, yaw: -0.84 };
// The play field (metres): toys land, roll and are dragged inside it.
const FIELD = { minX: -0.9, maxX: 0.9, minZ: -1.5, maxZ: 0.75 };
const MARGIN = 0.1;
const TARGET = new Vector3(0, 0.36, 0.05);
// Camera framing: start in a 3/4 pose. Wide stages crop the square poster
// down to 72% of its height, matching the sizing in RobotStage.
export const VIEW = { az: 0.03, el: 0.325, dist: 4.53, fov: 20, crop: 0.72 };
// Where the gripper camera looks on frame one (and in the poster), and the
// toy lying on the floor before anyone throws one.
const FIRST_LOOK = new Vector3(-1.15, 0.5, 1.15);
const FIRST_TOY = { x: -0.48, z: 0.49, heading: 0.49 };
const ROBOT_BOX = new Box3(new Vector3(-0.26, 0, -0.52), new Vector3(0.26, 0.9, 0.66));
const UP = new Vector3(0, 1, 0);

// Quality steps for slower GPUs: render scale, shadow map size, camera rate.
// None of them recompile shaders.
const QUALITY = [
  { ratio: 1, min: 1, shadow: 1024, feed: 1 / 30 },
  { ratio: 0.75, min: 1, shadow: 768, feed: 1 / 20 },
  { ratio: 0.5, min: 0.75, shadow: 512, feed: 1 / 12 },
];

// Keep the inset on the toy only while the gripper is tracking it.
const WATCH = new Set(['track', 'approach', 'reach']);
const FEED_FADE = 0.3; // seconds; matches the frame's CSS opacity transition

const yieldToPage = () => new Promise((resolve) => setTimeout(resolve, 0));

/**
 * Mounts the robot stage into `host` and boots it in small steps so the page
 * stays responsive. Returns null when a WebGL 2 renderer can't be created.
 *
 * `overlay` holds React refs to the DOM over the canvas (camera inset frame,
 * detection box, HUD line, controls); the scene sets the frame's opacity.
 * Slow frames step quality down; a second or so of frames over 100 ms stops
 * the loop and calls `onSlow` (unless `forced`). In poster mode it renders
 * one still frame and exposes `capture()`.
 */
export function createRobotScene({
  host,
  overlay = {},
  palette: initialPalette,
  mobile = false,
  poster = false,
  forced = false,
  onReady,
  onAnnounce,
  onInteract,
  onStatus,
  onPhase,
  onLost,
  onSlow,
}) {
  const el = (key) => overlay[key]?.current;
  const canvas = document.createElement('canvas');
  canvas.style.cssText = 'display:block;width:100%;height:100%;touch-action:pan-y pinch-zoom;outline:none';
  let renderer;
  try {
    renderer = new WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: poster,
    });
  } catch {
    return null;
  }
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.setClearColor(0x000000, 0);
  host.appendChild(canvas);

  const scene = new Scene();
  const camera = new PerspectiveCamera(VIEW.fov, 1, 0.1, 40);
  // Layer 1 holds the gripper and a held toy: drawn in the main view and in
  // shadows, but invisible to the robot's own palm camera.
  camera.layers.enable(1);
  const scanHeight = { value: -1 };
  const materials = createMaterials(scanHeight);
  const toyMaterial = new MeshStandardMaterial({ color: 0xff5108, roughness: 0.48 });
  const toyGeometry = boneGeometry();
  const toys = [createToy(toyGeometry, toyMaterial), createToy(toyGeometry, toyMaterial)];
  for (const t of toys) scene.add(t.mesh);
  const feed = poster ? null : createFeed(renderer);
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  // Built during boot.
  let rig = null;
  let ctl = null;
  let brain = null;
  let stage = null;

  let palette = initialPalette;
  let immersive = false;
  let guide = 0;
  let roomRequest = 0;
  let environment = 'lab';
  let activeRoom = null;
  let roomHull = [];
  let closeUp = 0;
  let zoomRequested = false;
  let labTime = 0;
  let labBlend = 0;
  let scanProgress = 0;
  let pendingImpact = false;
  let status = 'idle';
  let ready = false;
  let running = false;
  let visible = true;
  let lost = false;
  let disposed = false;
  let first = true;
  let manual = false;
  let gaveUp = false;
  let lastEvent = 0;
  let raf = 0;
  let last = 0;

  // Camera rig ------------------------------------------------------------

  const orbit = { az: 0, el: 0, goalAz: 0, goalEl: 0, px: 0, py: 0, goalPx: 0, goalPy: 0 };

  function placeCamera() {
    const target = activeRoom ? ROOM_TARGET : TARGET;
    const distance = activeRoom ? ROOM_DISTANCE : VIEW.dist;
    const az = (activeRoom ? 0.31 : VIEW.az) + orbit.az + orbit.px * 0.045;
    const roomElevation = 0.52 + 0.13 * clamp((1.2 - camera.aspect) * 2.4, 0, 1) * (1 - closeUp);
    const el = (activeRoom ? roomElevation : VIEW.el - 0.115 * labBlend) + orbit.el + orbit.py * 0.02;
    camera.position.set(
      target.x + distance * Math.sin(az) * Math.cos(el),
      target.y + distance * Math.sin(el),
      target.z + distance * Math.cos(az) * Math.cos(el)
    );
    wallNormal.set(Math.sin(az), 0, Math.cos(az));
    wallPlane.constant = -wallNormal.dot(TARGET) - 1.3;
    camera.lookAt(target);
    camera.updateMatrixWorld();
  }

  // Project the extremities in the original poster's coordinate system.
  // A raised arm can use the empty space below the feet by re-centring the
  // frame; only widen the lens if the whole motion needs the extra room.
  const TAN = Math.tan((VIEW.fov * Math.PI) / 360);
  const corner = new Vector3();
  let baseZoom = 1;
  let zoom = 1;
  let centerX = 0;
  let centerY = 0;

  // Fit each side individually: empty air above the front of a cutaway
  // should not shift the room off-centre on narrow screens. Cache the
  // bounds once, including walls that disappear during an orbit.
  function measureRoom(root) {
    const points = [];
    root.updateMatrixWorld();
    root.traverse((object) => {
      if (!object.isMesh || object.material.transparent) return;
      const geometry = object.geometry;
      if (!geometry.boundingBox) geometry.computeBoundingBox();
      const { min, max } = geometry.boundingBox;
      for (let i = 0; i < 8; i++) {
        const point = new Vector3(i & 1 ? min.x : max.x, i & 2 ? min.y : max.y, i & 4 ? min.z : max.z);
        points.push(point.applyMatrix4(object.matrixWorld));
      }
    });
    return points;
  }

  function frameRoom(dt, bounds, aspect) {
    // Keep the floor under the finger when a running fetch is interrupted
    // by a drag. A resize (dt = 0) still needs a fresh projection.
    if (dragId !== null && dt > 0) return;
    let left = Infinity;
    let right = -Infinity;
    let top = -Infinity;
    let bottom = Infinity;
    for (const point of roomHull) {
      corner.copy(point).applyMatrix4(camera.matrixWorldInverse);
      const k = -1 / (corner.z * TAN);
      left = Math.min(left, corner.x * k);
      right = Math.max(right, corner.x * k);
      bottom = Math.min(bottom, corner.y * k);
      top = Math.max(top, corner.y * k);
    }
    // Leaf canopies and rounded turf leave extra air at the corners.
    const margin = environment === 'park' ? 1.91 : 1.84;
    const wide = Math.max((right - left) / aspect, top - bottom) / margin;
    const follow = brain.state !== 'idle' && dragId === null && !reducedMotion.matches;
    const target = guide || zoomRequested ? 1 : follow ? 0.64 : 0;
    closeUp = reducedMotion.matches ? target : damp(closeUp, target, target ? 4 : 2.6, dt);

    // Ease toward the moving rig rather than the centre of the platform.
    // Cap the zoom by its projected span, including the gripper and toy.
    const tight = Math.max(bounds.span / 1.48, 0.5);
    const x = lerp((left + right) / 2, bounds.x, closeUp);
    const y = lerp((top + bottom) / 2, bounds.y, closeUp);
    const desired = lerp(wide, tight, closeUp);
    const animate = dt > 0 && !reducedMotion.matches;
    zoom = animate ? Math.max(bounds.span / 1.8, damp(zoom, desired, 11, dt)) : desired;
    centerX = animate ? damp(centerX, x, 9, dt) : x;
    centerY = animate ? damp(centerY, y, 9, dt) : y;
  }

  function frameRobot(dt) {
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    const fit = (object, radius, vertical = radius) => {
      corner.setFromMatrixPosition(object.matrixWorld).applyMatrix4(camera.matrixWorldInverse);
      const scale = -1 / (corner.z * TAN);
      minX = Math.min(minX, (corner.x - radius) * scale);
      maxX = Math.max(maxX, (corner.x + radius) * scale);
      minY = Math.min(minY, (corner.y - vertical) * scale);
      maxY = Math.max(maxY, (corner.y + vertical) * scale);
    };
    for (const leg of rig.legs) {
      fit(leg.thigh, 0.118);
      fit(leg.knee, 0.05);
    }
    for (const foot of ctl.feet) {
      corner.copy(foot.pos).applyMatrix4(camera.matrixWorldInverse);
      const scale = -1 / (corner.z * TAN);
      minX = Math.min(minX, (corner.x - 0.04) * scale);
      maxX = Math.max(maxX, (corner.x + 0.04) * scale);
      minY = Math.min(minY, (corner.y - 0.04) * scale);
    }
    fit(rig.arm.shoulder, 0.078);
    fit(rig.arm.elbow, 0.064);
    fit(rig.arm.wrist, 0.05);
    fit(rig.arm.grasp, 0.075);
    const toy = brain.toy;
    if (toy?.onFloor) fit(toy.mesh, 0.075, 0.04);

    // Keep the camera still around home. Damping absorbs sway, with a
    // hard reserve at the edges for the fast part of a wave or a catch.
    const aspect = camera.aspect;
    // In the lab, reserve space for the title and bottom action bar on
    // wide screens. On phones, use the entire width for the model.
    const sideBar = width > height && height < 480;
    const room = guide || activeRoom ? 1 : lerp(1, sideBar ? 0.9 : clamp(1 - 182 / height, 0.59, 0.88), labBlend);
    const span = Math.max((maxY - minY) / room, (maxX - minX) / aspect);
    if (activeRoom) {
      frameRoom(dt, { span, x: (minX + maxX) / 2, y: (minY + maxY) / 2 }, aspect);
      camera.fov = (Math.atan(TAN * zoom) * 360) / Math.PI;
      camera.setViewOffset(aspect, 1, centerX / (2 * zoom), -centerY / (2 * zoom), aspect, 1);
      return;
    }
    const idle = brain.state === 'idle';
    const labZoom = Math.max(0.75 / aspect, 0.68 / room);
    const need = Math.max(lerp(baseZoom, labZoom, labBlend), span / (idle ? 1.84 : 1.72));
    zoom = dt > 0 ? Math.max(span / 1.9, damp(zoom, need, need > zoom ? 9 : 2.2, dt)) : need;
    function follow(value, low, high, half) {
      const zone = half * (idle ? 0.94 : 0.88);
      const target = clamp(0, high - zone, low + zone);
      const next = dt > 0 ? damp(value, target, 7, dt) : target;
      return clamp(next, high - half * 0.96, low + half * 0.96);
    }
    centerX = follow(centerX, minX, maxX, zoom * aspect);
    centerY = follow(centerY, minY, maxY, zoom * room);
    camera.fov = (Math.atan(TAN * zoom) * 360) / Math.PI;
    camera.setViewOffset(aspect, 1, centerX / (2 * zoom), -centerY / (2 * zoom), aspect, 1);
  }

  const baseRatio = Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 2);
  let quality = 0;
  let pixelRatio = baseRatio;
  let feedInterval = QUALITY[0].feed;
  let width = 0;
  let height = 0;

  // Keep the camera inset opposite the fetch target. The CSS frame and
  // renderer viewport share an origin, even after a resize mid-fetch.
  let insetLeft = false;
  let insetX = 0;
  function positionInset(left) {
    insetLeft = left;
    const frame = el('frame');
    if (!feed?.rect.w || !frame) return;
    const x = left ? width - insetX - feed.rect.w : insetX;
    feed.rect.x = x;
    frame.style.transform = left ? `translateX(${x - insetX}px)` : '';
  }

  function resize() {
    const w = host.clientWidth;
    const h = host.clientHeight;
    if (!w || !h) return;
    width = w;
    height = h;
    // Keep a tall Retina window from allocating a full desktop-sized 2x
    // multisample buffer when the same canvas expands into the lab.
    const q = QUALITY[quality];
    const limit = immersive ? Math.max(0.85, Math.sqrt((mobile ? 1150000 : 2800000) / (w * h))) : baseRatio;
    pixelRatio = Math.min(limit, Math.max(q.min, baseRatio * q.ratio));
    if (renderer.getPixelRatio() !== pixelRatio) renderer.setPixelRatio(pixelRatio);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    baseZoom = Math.max(1 / camera.aspect, VIEW.crop);
    if (ctl) frameRobot(0);
    else {
      zoom = baseZoom;
      camera.fov = (Math.atan(TAN * zoom) * 360) / Math.PI;
      camera.updateProjectionMatrix();
    }
    const inset = el('frame');
    if (feed && inset) {
      insetX = inset.offsetLeft;
      feed.setRect(insetX, inset.offsetTop, inset.offsetWidth, inset.offsetHeight, pixelRatio);
      positionInset(insetLeft);
    }
    if (ready && !running && !lost) frame(0);
  }

  function setQuality(level) {
    quality = level;
    const q = QUALITY[level];
    feedInterval = q.feed;
    stage.setShadowSize(Math.min(q.shadow, mobile ? 768 : 1024));
    resize();
  }

  // Floor targets ----------------------------------------------------------

  const ndc = new Vector2();
  const raycaster = new Raycaster();
  raycaster.layers.enable(1);
  const floorPlane = new Plane(UP, 0);
  // Idle gaze: pointer rays meet a camera-facing plane in front of the robot,
  // so screen left/right/up/down map to the robot looking that way at you.
  const wallNormal = new Vector3(Math.sin(VIEW.az), 0, Math.cos(VIEW.az));
  const wallPlane = new Plane(wallNormal, -wallNormal.dot(TARGET) - 1.3);
  const hit = new Vector3();
  const look = new Vector3();
  const probe = new Vector3();
  const homeVec = new Vector3(HOME.x, 0, HOME.z);
  const localRay = new Ray();
  const inverse = new Matrix4();
  const hover = new Vector4();
  const hoverGoal = new Vector3();
  let hoverAlpha = 0;

  const inField = (p, m = MARGIN) =>
    p.x > FIELD.minX + m && p.x < FIELD.maxX - m && p.z > FIELD.minZ + m && p.z < FIELD.maxZ - m;

  // Keep throws clear of the edges and the inset using cached geometry.
  // This also runs for the moving reticle, so avoid repeated layout reads.
  function onScreen(p, projected = probe) {
    if (!inField(p)) return false;
    projected.copy(p).project(camera);
    const x = (projected.x * 0.5 + 0.5) * width;
    const y = (0.5 - projected.y * 0.5) * height;
    if (x < width * 0.07 || x > width * 0.93 || y < height * 0.05 || y > height * 0.92) return false;
    const r = feed?.rect;
    return guide || !r?.w || x < r.x - 32 || x > r.x + r.w + 32 || y > r.y + r.h + 40;
  }

  // Cheap box test for the hover cursor; clicks confirm against the meshes.
  function nearRobot(ray) {
    inverse.copy(rig.root.matrixWorld).invert();
    return localRay.copy(ray).applyMatrix4(inverse).intersectsBox(ROBOT_BOX);
  }

  const hitsRobot = () => nearRobot(raycaster.ray) && raycaster.intersectObject(rig.root, true).length > 0;

  /** Keep a spot on the field and off the robot's footprint. */
  function clampToField(p) {
    const m = MARGIN + 0.02;
    p.set(clamp(p.x, FIELD.minX + m, FIELD.maxX - m), 0, clamp(p.z, FIELD.minZ + m, FIELD.maxZ - m));
    const s = ctl.state;
    const c = Math.cos(s.yaw);
    const sn = Math.sin(s.yaw);
    const dx = p.x - s.x;
    const dz = p.z - s.z;
    let lx = dx * c - dz * sn;
    let lz = dx * sn + dz * c;
    if (Math.abs(lx) < 0.38 && Math.abs(lz) < 0.72) {
      if (0.38 - Math.abs(lx) < 0.72 - Math.abs(lz)) lx = Math.sign(lx || 1) * 0.38;
      else lz = Math.sign(lz || 1) * 0.72;
      p.set(s.x + lx * c + lz * sn, 0, s.z - lx * sn + lz * c);
    }
    return p;
  }

  /** A throw also has to stay readable: pull it toward home until it is. */
  function clampTarget(p) {
    clampToField(p);
    for (let i = 0; i < 14 && !onScreen(p); i++) p.lerp(homeVec, 0.15);
    return p;
  }

  // Throws come from the viewer's side and out of frame, so the toy flies in.
  const launch = new Vector3();
  function launchFrom(p) {
    for (let k = 0.3; k < 0.95; k += 0.05) {
      launch.lerpVectors(p, camera.position, k);
      launch.y = 0.25 + k * 0.6;
      probe.copy(launch).project(camera);
      if (probe.y < -1.1 || Math.abs(probe.x) > 1.1) break;
    }
    return launch;
  }

  function throwTo(p) {
    if (!ready) return;
    endDrag(false);
    clampTarget(p);
    pendingImpact = true;
    positionInset(probe.copy(p).project(camera).x > 0);
    const from = launchFrom(p);
    brain.throwTo(p, from, clamp(0.45 + from.distanceTo(p) * 0.12, 0.7, 1.1));
    onInteract?.();
    if (!running && !lost) frame(0);
  }

  function perform(action) {
    if (!ready || !brain.perform(action)) return false;
    onInteract?.();
    if (!running && !lost) frame(0);
    return true;
  }

  function throwRandom() {
    if (!ready) return;
    const s = ctl.state;
    // Choose a visible side of the robot over a long throw behind its back.
    // This also keeps the action clear of the camera inset on small screens.
    const p = new Vector3();
    const best = new Vector3();
    const projected = new Vector3();
    let score = -Infinity;
    for (let i = 0; i < 24; i++) {
      p.set(lerp(FIELD.minX, FIELD.maxX, Math.random()), 0, lerp(-0.95, FIELD.maxZ, Math.random()));
      const distance = Math.hypot(p.x - s.x, p.z - s.z);
      if (distance < 0.72 || !onScreen(p, projected)) continue;
      const visibility = Math.abs(projected.x) - Math.abs(distance - 0.87) * 0.7;
      if (visibility > score) {
        score = visibility;
        best.copy(p);
        if (score > 0.76) break;
      }
    }
    throwTo(score === -Infinity ? p : best);
  }

  // Dragging the toy ---------------------------------------------------------
  // A small handle element follows the toy on screen. It alone has
  // touch-action: none, so a finger that lands on the toy drags it while a
  // swipe anywhere else still scrolls the page.

  const dragPlane = new Plane(UP, -(TOY_REST + DRAG_LIFT));
  let dragId = null;
  let handleShown = false;
  let handleX = -1;
  let handleY = -1;

  function onHandleDown(e) {
    if (e.button !== 0 || !e.isPrimary || !ready || dragId !== null || !brain.grab()) return;
    const handle = e.currentTarget;
    handle.setPointerCapture(e.pointerId);
    handle.style.cursor = 'grabbing';
    dragId = e.pointerId;
    onInteract?.();
    if (!running && !lost) frame(0);
  }

  function onHandleMove(e) {
    if (e.pointerId !== dragId) return;
    const toy = brain.toy;
    if (toy?.state !== 'dragged') {
      endDrag(false);
      return;
    }
    setNdc(e.clientX, e.clientY);
    if (raycaster.ray.intersectPlane(dragPlane, hit)) toy.goal.copy(clampToField(hit));
  }

  function onHandleUp(e) {
    if (e.pointerId === dragId) endDrag(true);
  }

  function endDrag(drop) {
    if (dragId === null) return;
    const handle = el('handle');
    if (handle) {
      if (handle.hasPointerCapture?.(dragId)) handle.releasePointerCapture(dragId);
      handle.style.cursor = '';
    }
    dragId = null;
    if (drop) {
      pendingImpact = true;
      if (brain.toy) positionInset(probe.copy(brain.toy.mesh.position).project(camera).x > 0);
      brain.drop();
    }
  }

  /** Keep the handle over the toy while it can be picked up. */
  function updateHandle() {
    const handle = el('handle');
    if (!handle) return;
    // A 64px drag handle would cover most of the small robot in a room.
    const size = activeRoom && closeUp < 0.5 ? '44px' : '';
    if (handle.style.width !== size) handle.style.width = handle.style.height = size;
    const toy = dragId !== null ? brain.toy : brain.draggable;
    let show = false;
    if (toy?.mesh.visible) {
      probe.copy(toy.mesh.position).project(camera);
      const x = (probe.x * 0.5 + 0.5) * width;
      const y = (0.5 - probe.y * 0.5) * height;
      show = x > 0 && x < width && y > 0 && y < height;
      if (show && (Math.abs(x - handleX) > 0.25 || Math.abs(y - handleY) > 0.25)) {
        handleX = x;
        handleY = y;
        handle.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -50%)`;
      }
    }
    if (show !== handleShown) {
      handleShown = show;
      handle.style.display = show ? 'block' : 'none';
    }
  }

  // Input ------------------------------------------------------------------

  const input = { x: 0, y: 0, mouse: false, moved: 0, down: null, dragging: false, released: 0 };

  function setNdc(clientX, clientY) {
    const r = canvas.getBoundingClientRect();
    ndc.set(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
    raycaster.setFromCamera(ndc, camera);
  }

  function onPointerDown(e) {
    if (e.button !== 0 || !e.isPrimary) return;
    input.down = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      t: performance.now(),
      type: e.pointerType,
      az: orbit.goalAz,
      el: orbit.goalEl,
    };
    if (immersive || e.pointerType === 'mouse') canvas.setPointerCapture(e.pointerId);
  }

  function onPointerMove(e) {
    input.x = e.clientX;
    input.y = e.clientY;
    input.mouse = e.pointerType === 'mouse';
    input.moved = performance.now();
    const d = input.down;
    if (!d || d.id !== e.pointerId) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    // The page keeps vertical scrolling. Inside the full-screen viewer,
    // touch and mouse can both tilt the camera as well as orbit it.
    const tilt = immersive || d.type === 'mouse';
    const drag = tilt ? Math.max(Math.abs(dx), Math.abs(dy)) > 8 : Math.abs(dx) > Math.max(8, Math.abs(dy));
    if (!input.dragging && drag) {
      input.dragging = true;
      onInteract?.();
      canvas.style.cursor = 'grabbing';
    }
    if (input.dragging) {
      // A half-width swipe inspects the opposite side, with no hard stop.
      orbit.goalAz = d.az - (dx * Math.PI * 2) / Math.max(300, width);
      if (tilt) orbit.goalEl = clamp(d.el + dy * 0.003, immersive ? -0.11 : -0.2, 0.3);
    }
  }

  function onPointerUp(e) {
    const d = input.down;
    if (!d || d.id !== e.pointerId) return;
    if (!input.dragging && performance.now() - d.t < 600 && Math.hypot(e.clientX - d.x, e.clientY - d.y) <= 8) {
      setNdc(e.clientX, e.clientY);
      if (hitsRobot()) perform('trick');
      else if (raycaster.ray.intersectPlane(floorPlane, hit)) throwTo(hit.clone());
    }
    if (input.dragging) input.released = performance.now();
    input.down = null;
    input.dragging = false;
    canvas.style.cursor = '';
  }

  function onPointerCancel(e) {
    if (e.pointerId !== input.down?.id) return;
    canvas.style.cursor = '';
    if (input.dragging) input.released = performance.now();
    input.down = null;
    input.dragging = false;
  }

  function onPointerLeave() {
    input.mouse = false;
  }

  /** Pointer-driven gaze, parallax and the floor reticle (once per frame). */
  function updatePointer(dt) {
    if (dragId !== null) {
      brain.setPointer(null);
      hover.z = hoverAlpha = 0;
      return;
    }
    const active = input.mouse && performance.now() - input.moved < 6000;
    const parallax = active && !reducedMotion.matches;
    orbit.goalPx = parallax ? clamp((input.x / window.innerWidth) * 2 - 1, -1, 1) : 0;
    orbit.goalPy = parallax ? clamp((input.y / window.innerHeight) * 2 - 1, -1, 1) : 0;
    // A few seconds after a drag, drift back to the composed view.
    if (!immersive && !input.down && input.released && performance.now() - input.released > 5000 && !reducedMotion.matches) {
      const turn = Math.PI * 2;
      const nearest = Math.round(orbit.goalAz / turn) * turn;
      orbit.goalAz = damp(orbit.goalAz, nearest, 0.8, dt);
      orbit.goalEl = damp(orbit.goalEl, 0, 0.8, dt);
    }
    orbit.px = damp(orbit.px, orbit.goalPx, 2.5, dt);
    orbit.py = damp(orbit.py, orbit.goalPy, 2.5, dt);
    orbit.az = damp(orbit.az, orbit.goalAz, 7, dt);
    orbit.el = damp(orbit.el, orbit.goalEl, 7, dt);

    let floorHover = false;
    if (active && !input.dragging) {
      setNdc(input.x, input.y);
      const ray = raycaster.ray;
      // Floor points count only if they are not behind the robot.
      const s = ctl.state;
      const floorHit = ray.intersectPlane(floorPlane, hit) !== null;
      if (floorHit && hit.distanceTo(homeVec) < 2.6 && (hit.x - s.x) * wallNormal.x + (hit.z - s.z) * wallNormal.z > -0.2) {
        look.copy(hit).setY(0.04);
      } else if (ray.intersectPlane(wallPlane, hit)) look.copy(hit).setY(clamp(hit.y, 0.05, 1.6));
      else look.copy(camera.position);
      brain.setPointer(look);

      const inside = Math.abs(ndc.x) <= 1 && Math.abs(ndc.y) <= 1;
      if (inside && !input.dragging && dragId === null) {
        const overRobot = nearRobot(ray);
        floorHover = !overRobot && ray.intersectPlane(floorPlane, hit) !== null && onScreen(hit);
        if (floorHover) hoverGoal.copy(hit);
        canvas.style.cursor = overRobot || floorHover ? 'pointer' : '';
      }
    } else {
      brain.setPointer(null);
    }
    hoverAlpha = damp(hoverAlpha, floorHover ? 0.85 : 0, 10, dt);
    hover.set(hoverGoal.x, hoverGoal.z, hoverAlpha, 0);
  }

  // Frame ------------------------------------------------------------------

  const detection = { x: 0, y: 0, w: 0, h: 0 };
  const toyWorld = new Vector3();
  let feedClock = Infinity;
  let hudText = '';
  let boxShown = false;
  let feedFade = 0;
  let feedShown = false;

  /** Fade the WebGL camera and its DOM frame together. */
  function updateInset(dt) {
    const want = !guide && Boolean(feed.rect.w) && WATCH.has(brain.state) && dragId === null && !input.dragging;
    feedFade = approach(feedFade, want ? 1 : 0, dt / FEED_FADE);
    if (want === feedShown) return;
    feedShown = want;
    if (want) feedClock = Infinity;
    const frameEl = el('frame');
    if (frameEl) frameEl.style.opacity = want ? '1' : '0';
  }

  function step(dt) {
    if (!poster) updatePointer(dt);
    labTime = approach(labTime, immersive ? 1 : 0, dt / 0.55);
    labBlend = smooth(labTime);
    if (brain.state === 'scan') {
      scanProgress += dt / SCAN_DURATION;
      if (scanProgress >= 1) brain.endScan();
    }
    scanHeight.value = brain.state === 'scan' ? 1.17 * scanProgress : -1;
    brain.update(dt);
    ctl.update(dt);
    for (const t of toys) t.update(dt, FIELD);
    placeCamera();

    const toy = brain.toy;
    let strength = 0;
    if (toy?.mesh.visible) {
      toy.mesh.getWorldPosition(toyWorld);
      strength = (1 - smooth((toyWorld.y - TOY_REST) / 0.7)) * 0.9 * (toy.state === 'fading' ? toy.fade : 1);
    }
    if (pendingImpact && toy?.landed) {
      pendingImpact = false;
      stage.impact(toyWorld.x, toyWorld.z);
    }
    stage.updateLab(dt, labBlend, scanHeight.value, scanProgress, ctl.state);
    stage.update(ctl, toyWorld, strength, hover);
    scene.updateMatrixWorld();
    frameRobot(dt);
    activeRoom?.update(camera);
    if (guide) updateMarker();
    if (feed) updateInset(dt);
    if (!poster) updateHandle();
  }

  // The "detection" is the toy's real projected bounds in the robot camera;
  // there is no model here, so the inset says so and shows no score.
  function updateOverlay() {
    const box = el('box');
    const hud = el('hud');
    const toy = brain.toy;
    let found = toy && toy.state !== 'held' ? feed.detect(toy.mesh, detection) : null;
    // At point-blank range the box would fill the inset; a detector loses it.
    if (found && found.w * found.h > feed.rect.w * feed.rect.h * 0.65) found = null;
    if (box) {
      if (found) {
        box.style.transform = `translate3d(${found.x.toFixed(1)}px, ${found.y.toFixed(1)}px, 0)`;
        box.style.width = `${found.w.toFixed(1)}px`;
        box.style.height = `${found.h.toFixed(1)}px`;
      }
      if (Boolean(found) !== boxShown) {
        boxShown = Boolean(found);
        box.style.opacity = boxShown ? '1' : '0';
      }
    }
    const text = `cam0 · simulated · ${status}`;
    if (hud && text !== hudText) {
      hudText = text;
      hud.textContent = text;
    }
  }

  function draw(dt) {
    renderer.shadowMap.needsUpdate = true;
    const inset = feed?.rect.w && feedFade > 0;
    if (inset) {
      feedClock += dt;
      if (feedClock >= feedInterval) {
        feedClock = feedClock === Infinity ? 0 : feedClock % feedInterval;
        stage.setView(width, height, false);
        feed.capture(scene);
        updateOverlay();
      }
    }
    stage.setView(width * pixelRatio, height * pixelRatio, true);
    renderer.render(scene, camera);
    if (inset) feed.draw(width, height, feedFade);
  }

  function frame(dt) {
    step(dt);
    draw(dt);
    if (first) {
      first = false;
      onReady?.();
    }
  }

  // Loop, visibility and adaptive quality ----------------------------------

  const perf = { skip: 3, samples: [], slow: 0, slowMs: 0 };

  // Frames over 100 ms several times in a row (about a second of real jank,
  // where one long task elsewhere counts once) mean no usable GPU: stop now
  // and hand back to the poster + "Run demo". Otherwise the median of 30
  // frames steps quality down above a ~30 fps budget.
  function measure(ms) {
    if (perf.skip > 0) {
      perf.skip--;
      return;
    }
    if (ms > 100) {
      perf.slow += 1;
      perf.slowMs += Math.min(ms, 400);
      if (!forced && perf.slow >= 4 && perf.slowMs >= 1000) {
        gaveUp = true;
        sync();
        onSlow?.();
        return;
      }
    } else {
      perf.slow = 0;
      perf.slowMs = 0;
    }
    perf.samples.push(ms);
    if (perf.samples.length < 30) return;
    perf.samples.sort((a, b) => a - b);
    const median = perf.samples[15];
    perf.samples.length = 0;
    perf.skip = 6;
    if (median > 34 && quality < QUALITY.length - 1) setQuality(quality + 1);
  }

  // Let Safari composite a scroll without competing for GPU time. Keep
  // the last complete frame on screen and resume without a physics jump.
  let scrolledAt = -Infinity;
  function onScroll() {
    if (running) scrolledAt = performance.now();
  }

  function tick(now) {
    raf = requestAnimationFrame(tick);
    if (now - scrolledAt < 90 && !input.down && dragId === null) {
      last = now;
      return;
    }
    // Breathing and sway need 20 fps. Run at full speed on interaction.
    const calm =
      brain.state === 'idle' && hoverAlpha < 0.01 && now - Math.max(input.moved, lastEvent) > 1800;
    if (calm && last && now - last < 46) return;
    const ms = last ? now - last : 0;
    last = now;
    frame(Math.min(ms / 1000, 1 / 20));
    // Calm frames are spaced out on purpose; only count them when slow.
    if (ms) measure(calm && ms < 65 ? 16 : ms);
  }

  function sync() {
    const should =
      ready &&
      visible &&
      !document.hidden &&
      !lost &&
      !disposed &&
      !gaveUp &&
      !(import.meta.env.DEV && manual);
    if (should && !running) {
      running = true;
      last = 0;
      perf.skip = Math.max(perf.skip, 3);
      raf = requestAnimationFrame(tick);
    } else if (!should && running) {
      running = false;
      cancelAnimationFrame(raf);
    }
  }

  function applyPalette(p) {
    const colors = immersive ? LAB : p;
    stage?.setPalette(colors, environment);
    feed?.setPalette(colors);
  }

  // Boot ------------------------------------------------------------------

  /**
   * Compile every shader the scene will use before the first visible frame.
   * With KHR_parallel_shader_compile that happens off the main thread;
   * otherwise draw the (still hidden) canvas one material at a time, for the
   * screen and for the camera's offscreen target, yielding in between.
   */
  async function warmUp() {
    const target = feed?.rect.w ? feed.target : null;
    if (renderer.extensions.has('KHR_parallel_shader_compile')) {
      const jobs = [renderer.compileAsync(scene, camera)];
      if (target) {
        renderer.setRenderTarget(target);
        jobs.push(renderer.compileAsync(scene, camera));
        renderer.setRenderTarget(null);
        jobs.push(feed.warm());
      }
      await Promise.all(jobs).catch(() => {});
      return;
    }
    const groups = new Map();
    scene.traverse((o) => {
      if (!o.isMesh) return;
      if (!groups.has(o.material)) groups.set(o.material, []);
      groups.get(o.material).push(o);
    });
    const meshes = [...groups.values()].flat();
    const shown = new Map(meshes.map((m) => [m, m.visible]));
    const placed = toys.map((t) => t.mesh.position.clone());
    for (const t of toys) t.mesh.position.set(HOME.x, TOY_REST, HOME.z + 0.8);
    for (const list of groups.values()) {
      for (const m of meshes) m.visible = false;
      for (const m of list) m.visible = true;
      renderer.shadowMap.needsUpdate = true;
      renderer.render(scene, camera);
      if (target) {
        renderer.setRenderTarget(target);
        renderer.render(scene, camera);
        renderer.setRenderTarget(null);
      }
      await yieldToPage();
      if (disposed) return;
    }
    for (const [m, v] of shown) m.visible = v;
    toys.forEach((t, i) => t.mesh.position.copy(placed[i]));
    if (target) feed.draw(width, height, 0);
  }

  async function boot() {
    await yieldToPage();
    if (disposed) return;
    const steps = buildRobot(materials);
    let next = steps.next();
    while (!next.done) {
      await yieldToPage();
      if (disposed) return;
      next = steps.next();
    }
    rig = next.value;
    scene.add(rig.root);
    ctl = createController(rig);
    if (feed) rig.arm.eye.add(feed.camera);
    brain = createBrain({
      ctl,
      rig,
      toys,
      scene,
      home: HOME,
      viewer: () => camera.position,
      canDance: () => !reducedMotion.matches,
      onChange(state, message) {
        lastEvent = performance.now();
        if (state === 'scan') scanProgress = 0;
        status = STATUS[state];
        onStatus?.(status);
        onPhase?.(state);
        if (message) onAnnounce?.(message);
      },
    });
    ctl.reset(HOME.x, HOME.z, HOME.yaw, FIRST_LOOK);
    brain.place(FIRST_TOY, FIRST_TOY.heading);

    await yieldToPage();
    if (disposed) return;
    stage = createStage(renderer, scene, { mobile, home: HOME, field: FIELD });
    applyPalette(palette);
    placeCamera();
    scene.updateMatrixWorld();
    resize();
    // The reflection bake compiles and renders on its own; give it a task.
    await yieldToPage();
    if (disposed) return;
    stage.bakeEnvironment();

    if (poster) {
      frame(0);
      return;
    }

    await yieldToPage();
    if (disposed) return;
    await warmUp();
    if (disposed) return;

    resizeObserver.observe(host);
    intersection.observe(host);
    canvas.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerCancel);
    document.documentElement.addEventListener('pointerleave', onPointerLeave);
    document.addEventListener('visibilitychange', sync);
    const handle = el('handle');
    if (handle) {
      handle.addEventListener('pointerdown', onHandleDown);
      handle.addEventListener('pointermove', onHandleMove);
      handle.addEventListener('pointerup', onHandleUp);
      handle.addEventListener('pointercancel', onHandleUp);
      handle.addEventListener('lostpointercapture', onHandleUp);
    }

    // Test hook for the Playwright checks (deterministic stepping); stripped
    // from production builds.
    if (import.meta.env.DEV) {
      canvas.robot = {
        ctl,
        brain,
        toys,
        camera,
        feed,
        renderer,
        throwTo,
        pause() {
          manual = true;
          sync();
        },
        advance(seconds, dt = 1 / 60) {
          for (let t = dt; t <= seconds + 1e-6; t += dt) step(dt);
        },
        render() {
          feedClock = Infinity;
          draw(1 / 60);
        },
      };
    }

    ready = true;
    sync();
    if (!running && !lost) frame(0);
  }

  const resizeObserver = new ResizeObserver(resize);
  const intersection = new IntersectionObserver(
    ([entry]) => {
      visible = entry.isIntersecting;
      sync();
    },
    { rootMargin: '120px' }
  );

  // A lost context ends this instance: the owner disposes it (GL calls on a
  // lost context are no-ops) and mounts a fresh one on a new canvas.
  function onContextLost() {
    lost = true;
    sync();
    onLost?.();
  }

  canvas.addEventListener('webglcontextlost', onContextLost);

  function clearRoom() {
    if (!activeRoom) return;
    scene.remove(activeRoom.root);
    activeRoom.dispose();
    activeRoom = null;
    roomHull = [];
    environment = 'lab';
    closeUp = 0;
  }

  /** Compile offstage and swap only if this is still the latest request.
   * Every stale instance owns its geometry and releases it before returning. */
  async function setEnvironment(name) {
    if (!ready || !immersive || disposed || lost) return false;
    const request = ++roomRequest;
    if (name === environment) {
      setCloseUp(false);
      return true;
    }
    let next = null;
    let hull = [];
    try {
      if (name !== 'lab') {
        if (name !== 'park' && name !== 'office') return false;
        const module = await ROOMS[name]();
        if (request !== roomRequest || disposed || lost) return false;
        next = module.createRoom();
        hull = measureRoom(next.root);
        if (!hull.length) throw new Error('Empty room');
        next.update(camera);
        await renderer.compileAsync(next.root, camera, scene);
        if (request !== roomRequest || disposed || lost) {
          next.dispose();
          return false;
        }
      }
    } catch {
      next?.dispose();
      return false;
    }
    clearRoom();
    activeRoom = next;
    roomHull = hull;
    environment = name;
    if (next) scene.add(next.root);
    resetView(true);
    feedClock = Infinity;
    applyPalette(palette);
    frame(0);
    return true;
  }

  function setCloseUp(value) {
    zoomRequested = Boolean(activeRoom && value);
    lastEvent = performance.now();
  }

  function resetView(immediate = false) {
    setCloseUp(false);
    input.down = null;
    input.dragging = false;
    input.released = 0;
    input.mouse = false;
    canvas.style.cursor = '';
    const turn = Math.PI * 2;
    orbit.goalAz = Math.round(orbit.az / turn) * turn;
    orbit.goalEl = 0;
    if (immediate || reducedMotion.matches) {
      orbit.az = orbit.goalAz = orbit.el = orbit.px = orbit.py = 0;
    }
    lastEvent = performance.now();
  }

  function setGuide(step) {
    guide = immersive && step >= 1 && step <= 4 ? step : 0;
    lastEvent = performance.now();
    if (!guide && el('marker')) el('marker').style.visibility = 'hidden';
    if (guide) {
      feedFade = 0;
      feedShown = false;
      if (el('frame')) el('frame').style.opacity = '0';
    }
  }

  // Project the local bounds through the moving gripper as well as the toy
  // transform. The resulting dimensions are CSS pixels at any render scale.
  function updateToyBounds(style, mesh) {
    const { min, max } = mesh.geometry.boundingBox;
    let left = Infinity;
    let right = -Infinity;
    let top = -Infinity;
    let bottom = Infinity;
    for (let i = 0; i < 8; i++) {
      probe.set(i & 1 ? max.x : min.x, i & 2 ? max.y : min.y, i & 4 ? max.z : min.z)
        .applyMatrix4(mesh.matrixWorld).project(camera);
      left = Math.min(left, probe.x);
      right = Math.max(right, probe.x);
      top = Math.max(top, probe.y);
      bottom = Math.min(bottom, probe.y);
    }
    const w = `${Math.ceil((right - left) * width * 0.5) + 10}px`;
    const h = `${Math.ceil((top - bottom) * height * 0.5) + 10}px`;
    if (style.getPropertyValue('--box-w') !== w) style.setProperty('--box-w', w);
    if (style.getPropertyValue('--box-h') !== h) style.setProperty('--box-h', h);
  }

  function updateMarker() {
    if (!guide) return;
    const marker = el('marker');
    if (!marker) return;
    const toy = brain.toy;
    const anchor = guide === 3 ? rig.arm.eye : toy?.state === 'held' ? rig.arm.grasp : toy?.mesh;
    const { style, dataset } = marker;
    if (!anchor?.visible) {
      if (style.visibility !== 'hidden') style.visibility = 'hidden';
      return;
    }
    probe.setFromMatrixPosition(anchor.matrixWorld).project(camera);
    const x = (0.5 + 0.5 * probe.x) * width;
    const y = (0.5 - 0.5 * probe.y) * height;
    const show = x > 0 && x < width && y > 0 && y < height && Math.abs(probe.z) <= 1;
    const visibility = show ? 'visible' : 'hidden';
    if (style.visibility !== visibility) style.visibility = visibility;
    if (!show) return;
    const transform = `translate3d(${Math.round(x * 10) / 10}px, ${Math.round(y * 10) / 10}px, 0px)`;
    if (style.transform !== transform) style.transform = transform;
    const edge = x < 45 ? 'left' : x > width - 45 ? 'right' : undefined;
    if (dataset.edge !== edge) {
      if (edge) dataset.edge = edge;
      else delete dataset.edge;
    }
    if (y < 52 && !dataset.below) dataset.below = 'true';
    else if (y >= 52 && dataset.below) delete dataset.below;
    if (guide === 2) updateToyBounds(style, toy.mesh);
  }

  function setImmersive(value) {
    if (disposed || immersive === value) return;
    immersive = value;
    if (!immersive) {
      roomRequest++;
      clearRoom();
      setGuide(0);
      endDrag(false);
      resetView(true);
      pendingImpact = false;
      hoverAlpha = feedFade = 0;
      feedShown = false;
      if (el('frame')) el('frame').style.opacity = '';
      positionInset(false);
      if (stage) stage.uniforms.uImpact.value.z = -1;
      brain?.reset(FIRST_TOY, FIRST_TOY.heading);
      ctl?.reset(HOME.x, HOME.z, HOME.yaw, FIRST_LOOK);
      labTime = 0;
    }
    if (reducedMotion.matches) labTime = immersive ? 1 : 0;
    lastEvent = performance.now();
    setPalette(palette);
  }

  function setPalette(p) {
    palette = p;
    applyPalette(p);
    feedClock = Infinity;
    if (ready && !lost) frame(0);
  }

  // Follow the theme attribute directly, so the canvas recolours in the same
  // frame as the page (including inside the theme view transition).
  const themeObserver = new MutationObserver(() => setPalette(readPalette()));
  if (!poster) themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  return {
    canvas,
    ready: boot(),
    throwRandom,
    setImmersive,
    setEnvironment,
    setGuide,
    setCloseUp,
    resetView: () => resetView(),
    scan: () => immersive && perform('scan'),
    wave: () => perform('trick'),
    dance: () => perform('dance'),
    setPalette,
    capture: poster ? (type = 'image/webp', q = 0.9) => canvas.toDataURL(type, q) : undefined,

    dispose() {
      if (disposed) return;
      disposed = true;
      roomRequest++;
      clearRoom();
      sync();
      themeObserver.disconnect();
      resizeObserver.disconnect();
      intersection.disconnect();
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerCancel);
      document.documentElement.removeEventListener('pointerleave', onPointerLeave);
      document.removeEventListener('visibilitychange', sync);
      const frameEl = el('frame');
      if (frameEl) {
        frameEl.style.opacity = '';
        frameEl.style.transform = '';
      }
      const handle = el('handle');
      if (handle) {
        handle.removeEventListener('pointerdown', onHandleDown);
        handle.removeEventListener('pointermove', onHandleMove);
        handle.removeEventListener('pointerup', onHandleUp);
        handle.removeEventListener('pointercancel', onHandleUp);
        handle.removeEventListener('lostpointercapture', onHandleUp);
        handle.style.display = '';
        handle.style.width = handle.style.height = '';
        handle.style.cursor = '';
      }
      scene.traverse((o) => o.geometry?.dispose());
      for (const m of Object.values(materials)) m.dispose();
      toyMaterial.dispose();
      stage?.dispose();
      feed?.dispose();
      renderer.dispose();
      if (!renderer.getContext().isContextLost()) renderer.forceContextLoss();
      canvas.remove();
    },
  };
}
