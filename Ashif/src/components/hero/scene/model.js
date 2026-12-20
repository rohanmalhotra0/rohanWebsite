import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  CylinderGeometry,
  Euler,
  ExtrudeGeometry,
  Group,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  Object3D,
  PlaneGeometry,
  Quaternion,
  Shape,
  SphereGeometry,
  SRGBColorSpace,
  Vector3,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

// Metres, body frame: x left, y up, z forward, origin at the body centre.
// Proportions follow Spot: ~1.1 m long, legs 0.32 + 0.335 m, arm 0.375 + 0.4 m.
export const DIMS = {
  height: 0.53,
  hipX: 0.091,
  hipY: -0.027,
  hipZ: 0.29,
  legOffset: 0.093,
  upper: 0.32,
  lower: 0.335,
  foot: 0.034,
  armBase: new Vector3(0, 0.09, 0.224),
  shoulder: 0.09,
  arm1: 0.375,
  arm2: 0.4,
  grasp: 0.19,
};

/** Downward tilt of the palm camera relative to the jaw axis. */
export const EYE_TILT = 0.21;

const LEGS = [
  { side: 1, end: 1, pair: 0 },
  { side: -1, end: 1, pair: 1 },
  { side: 1, end: -1, pair: 1 },
  { side: -1, end: -1, pair: 0 },
];

const _m = new Matrix4();
const _q = new Quaternion();
const _e = new Euler();
const _p = new Vector3();
const _s = new Vector3();
const ZERO = [0, 0, 0];
const ONE = [1, 1, 1];
const X90 = [Math.PI / 2, 0, 0];
const Z90 = [0, 0, Math.PI / 2];

const frame = (p, r = ZERO) =>
  new Matrix4().compose(_p.fromArray(p), _q.setFromEuler(_e.fromArray(r)), _s.set(1, 1, 1));

/** Bake a primitive into link space (non-indexed so links can be merged). */
export function place(geometry, p = ZERO, r = ZERO, s = ONE, parent) {
  _m.compose(_p.fromArray(p), _q.setFromEuler(_e.fromArray(r)), _s.fromArray(s));
  if (parent) _m.premultiply(parent);
  const g = geometry.index ? geometry.toNonIndexed() : geometry;
  if (g !== geometry) geometry.dispose();
  return g.applyMatrix4(_m);
}

const box = (w, h, d, r, seg = 3) => new RoundedBoxGeometry(w, h, d, seg, r);
export const cyl = (r, h, seg = 28, r2 = r) => new CylinderGeometry(r, r2, h, seg);
export const ball = (r) => new SphereGeometry(r, 18, 12);

/** Extrude a side profile (z forward, y up) across x with rounded edges. */
function slab(shape, width, bevel, curveSegments = 9) {
  const depth = width - bevel * 2;
  const g = new ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 3,
    curveSegments,
  });
  g.translate(0, 0, -depth / 2);
  g.rotateY(-Math.PI / 2);
  return g;
}

/**
 * A tapered link: circles r1 at z = 0 and r2 at z = len joined by tangents,
 * `thick` wide across x. Reads like a machined aluminium link.
 */
function taper(r1, r2, len, thick, bevel = 0.006) {
  const a = Math.asin((r1 - r2) / len);
  const shape = new Shape();
  shape.absarc(0, 0, r1 - bevel, Math.PI / 2 - a, Math.PI * 1.5 + a, false);
  shape.absarc(len, 0, r2 - bevel, -Math.PI / 2 + a, Math.PI / 2 - a, false);
  shape.closePath();
  return slab(shape, thick, bevel);
}

export function merge(list) {
  let count = 0;
  for (const g of list) count += g.attributes.position.array.length;
  const position = new Float32Array(count);
  const normal = new Float32Array(count);
  const colors = list[0].userData.tint && new Float32Array(count);
  let offset = 0;
  for (const g of list) {
    position.set(g.attributes.position.array, offset);
    normal.set(g.attributes.normal.array, offset);
    const end = offset + g.attributes.position.array.length;
    if (colors) {
      for (let i = offset; i < end; i += 3) g.userData.tint.toArray(colors, i);
    }
    offset = end;
    g.dispose();
  }
  const out = new BufferGeometry();
  out.setAttribute('position', new BufferAttribute(position, 3));
  out.setAttribute('normal', new BufferAttribute(normal, 3));
  if (colors) out.setAttribute('color', new BufferAttribute(colors, 3));
  out.computeBoundingSphere();
  return out;
}

// Group by finish, not paint colour. Rigid assemblies with a dozen different
// colours still cost at most three opaque draws plus one for their LEDs.
const FINISHES = {
  yellow: ['ceramic', 0xffa600],
  red: ['ceramic', 0xda2413],
  graphite: ['satin', 0x2a3038],
  dark: ['satin', 0x0c1015],
  rubber: ['satin', 0x141619],
  metal: ['polished', 0xdae1ef],
  anodized: ['polished', 0x545e68],
  glass: ['polished', 0x091126],
  light: ['led', 0x54ff98],
  core: ['led', 0xe2fbff],
};
const newParts = () => Object.fromEntries(Object.keys(FINISHES).map((key) => [key, []]));

function bake(parts) {
  const groups = {};
  for (const [key, list] of Object.entries(parts)) {
    if (!list.length) continue;
    const [finish, color] = FINISHES[key];
    const tint = new Color(color);
    for (const g of list) {
      g.userData.tint = tint;
      (groups[finish] ??= []).push(g);
    }
  }
  for (const key of Object.keys(groups)) groups[key] = merge(groups[key]);
  return groups;
}

function attach(parent, geometries, materials) {
  for (const [key, geometry] of Object.entries(geometries)) {
    const mesh = new Mesh(geometry, materials[key]);
    mesh.castShadow = key !== 'led';
    mesh.receiveShadow = mesh.castShadow;
    parent.add(mesh);
  }
}

const assemble = (parent, parts, materials) => attach(parent, bake(parts), materials);

// The scanner uses the real articulated surfaces. Add a thin luminous
// cross-section and a fading trail to the existing material passes, with
// no duplicate meshes, render targets or shader changes when triggered.
function enableScanner(material, height) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uSweep = height;
    shader.vertexShader = 'varying float vHeight;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\n vHeight = (modelMatrix * vec4(position, 1.0)).y;'
    );
    shader.fragmentShader = 'varying float vHeight; uniform float uSweep;\n' + shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      /* glsl */ `
        if (uSweep > 0.0) {
          float d = uSweep - vHeight;
          float band = 1.0 - smoothstep(0.002, 0.014, abs(d));
          float trail = smoothstep(-0.008, 0.0, d) * (1.0 - smoothstep(0.02, 0.23, d));
          float rim = pow(max(0.0, 1.0 - abs(dot(normal, normalize(vViewPosition)))), 2.0);
          vec3 beam = vec3(0.04, 0.58, 2.2);
          outgoingLight = mix(outgoingLight, beam * (0.24 + rim), trail * 0.78) + beam * band * 2.8;
        }
        #include <opaque_fragment>
      `
    );
  };
}

export function createMaterials(scanHeight) {
  const materials = {
    ceramic: new MeshPhysicalMaterial({
      vertexColors: true,
      roughness: 0.42,
      metalness: 0.14,
      clearcoat: 0.31,
      clearcoatRoughness: 0.25,
    }),
    satin: new MeshStandardMaterial({ vertexColors: true, roughness: 0.49, metalness: 0.28 }),
    polished: new MeshStandardMaterial({ vertexColors: true, roughness: 0.245, metalness: 0.84 }),
    led: new MeshBasicMaterial({ vertexColors: true, toneMapped: false }),
  };
  if (scanHeight) {
    for (const material of [materials.ceramic, materials.satin, materials.polished]) {
      enableScanner(material, scanHeight);
    }
  }
  return materials;
}

/** Screen-printed lettering on the side panels, drawn into a single small atlas. */
function lettering(body, materials) {
  const label = document.createElement('canvas');
  label.width = 512;
  label.height = 84;
  const ctx = label.getContext('2d');
  if (!ctx) return;
  ctx.fillStyle = '#151515';
  ctx.font = '500 68px Arial, sans-serif';
  ctx.fillText('BostonDynamics', 3, 65, 505);
  const map = new CanvasTexture(label);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 4;
  const material = new MeshBasicMaterial({ map, transparent: true, depthWrite: false });
  material.addEventListener('dispose', () => map.dispose());
  materials.serial = material;
  const plate = new PlaneGeometry(0.199, 0.033);
  for (const side of [1, -1]) {
    const mesh = new Mesh(plate, material);
    mesh.position.set(side * 0.1115, 0.048, 0.095);
    mesh.rotation.y = side * Math.PI / 2;
    body.add(mesh);
  }
}

const block = (w, h, d) => new BoxGeometry(w, h, d);

// Recessed optical glass with a narrow machined bezel.
function lens(parts, parent, radius) {
  parts.anodized.push(place(cyl(radius, 0.003, 14), ZERO, X90, ONE, parent));
  parts.glass.push(place(cyl(radius * 0.76, 0.004, 14), ZERO, X90, ONE, parent));
  parts.metal.push(place(cyl(radius * 0.21, 0.005, 6), [-radius * 0.23, radius * 0.24, 0], X90, ONE, parent));
}

function buildBody(materials) {
  const body = new Group();
  const parts = newParts();
  const { dark, graphite, yellow, anodized } = parts;

  // The central battery enclosure sits lower than the two hip drives.
  yellow.push(place(box(0.219, 0.124, 0.464, 0.033), [0, -0.022, -0.007]));
  dark.push(place(box(0.167, 0.031, 0.429, 0.014, 2), [0, -0.081, 0]));
  dark.push(place(box(0.221, 0.028, 0.44, 0.008, 2), [0, 0.012, 0]));
  graphite.push(place(box(0.148, 0.107, 0.727, 0.024), [0, -0.002, 0]));
  yellow.push(place(box(0.222, 0.062, 0.727, 0.013), [0, 0.05, 0]));
  graphite.push(place(box(0.177, 0.031, 0.649, 0.009, 2), [0, 0.073, 0.001]));
  for (const s of [1, -1]) {
    // Extruded payload rails, side stereo pod and the swept black gasket.
    anodized.push(place(box(0.013, 0.009, 0.572, 0.004, 1), [s * 0.077, 0.089, 0]));
    dark.push(place(block(0.005, 0.004, 0.561), [s * 0.077, 0.094, 0]));
    yellow.push(place(box(0.015, 0.054, 0.172, 0.006, 1), [s * 0.105, 0.01, -0.133]));
    dark.push(place(box(0.012, 0.03, 0.123, 0.005, 1), [s * 0.113, 0.026, -0.119]));
    yellow.push(place(box(0.011, 0.026, 0.118, 0.005, 1), [s * 0.115, 0.026, -0.119]));
    for (const z of [-0.161, -0.119, -0.077]) {
      dark.push(place(block(0.004, 0.017, z === -0.119 ? 0.045 : 0.019), [s * 0.12, 0.026, z]));
      lens(parts, frame([s * 0.122, 0.026, z], [0, s * Math.PI / 2, 0]), 0.006);
    }
    dark.push(place(block(0.003, 0.012, 0.062), [s * 0.111, 0.012, -0.021], [-0.22, 0, 0]));
    for (const z of [0.296, -0.296]) {
      dark.push(place(cyl(0.062, 0.127), [s * 0.083, -0.028, z], X90));
      anodized.push(place(cyl(0.048, 0.136), [s * 0.083, -0.028, z], X90));
      dark.push(place(cyl(0.039, 0.14), [s * 0.083, -0.028, z], X90));
    }
  }

  // The sloping nose houses two vertical stacks of cameras.
  const face = frame([0, -0.014, 0.379], [0.32, 0, 0]);
  yellow.push(place(box(0.216, 0.196, 0.073, 0.023), ZERO, ZERO, ONE, face));
  dark.push(place(box(0.158, 0.158, 0.032, 0.015), [0, 0, 0.0225], ZERO, ONE, face));
  for (let i = -9; i <= 9; i++) {
    graphite.push(place(block(0.054, 0.003, 0.002), [0, i * 0.0073, 0.0385], ZERO, ONE, face));
  }
  for (let i = -3; i <= 3; i++) {
    graphite.push(place(block(0.002, 0.136, 0.002), [i * 0.0073, 0, 0.039], ZERO, ONE, face));
  }
  for (const s of [1, -1]) {
    const pod = frame([s * 0.05, 0, 0.037], [0, s * 0.04, 0]).premultiply(face);
    yellow.push(place(box(0.043, 0.14, 0.014, 0.006, 2), ZERO, ZERO, ONE, pod));
    for (const [y, h] of [[0.046, 0.031], [0.009, 0.029], [-0.037, 0.052]]) {
      dark.push(place(box(0.03, h, 0.006, 0.0028, 1), [0, y, 0.006], ZERO, ONE, pod));
      lens(parts, frame([0, y, 0.009]).premultiply(pod), 0.009);
    }
    graphite.push(place(block(0.007, 0.073, 0.005), [s * 0.091, 0.012, 0.0345], ZERO, ONE, face));
    for (let i = -1; i <= 1; i++) {
      parts.light.push(place(block(0.0054, 0.02, 0.004), [s * 0.091, 0.012 + 0.024 * i, 0.0365], ZERO, ONE, face));
    }
  }
  const tail = frame([0, -0.011, -0.37], [-0.22, Math.PI, 0]);
  yellow.push(place(box(0.214, 0.173, 0.06, 0.022), ZERO, ZERO, ONE, tail));
  dark.push(place(box(0.171, 0.107, 0.034, 0.015), [0, 0, 0.016], ZERO, ONE, tail));
  for (const x of [-0.051, 0, 0.051]) lens(parts, frame([x, 0.015, 0.034]).premultiply(tail), 0.014);
  parts.red.push(place(cyl(0.021, 0.015, 20), [0, 0.082, -0.35]));
  assemble(body, parts, materials);
  lettering(body, materials);
  return body;
}

/** Coaxial reduction gear and recessed axle. */
function motor(parts, radius, width) {
  parts.graphite.push(place(cyl(radius, width, 24), ZERO, Z90));
  parts.dark.push(place(cyl(radius * 0.87, width + 0.005, 24), ZERO, Z90));
  parts.anodized.push(place(cyl(radius * 0.68, width + 0.006, 24), ZERO, Z90));
  parts.graphite.push(place(cyl(radius * 0.61, width + 0.008, 24), ZERO, Z90));
  parts.dark.push(place(cyl(radius * 0.2, width + 0.009, 6), ZERO, Z90));
}

function legGeometry() {
  const thigh = newParts();
  const knee = newParts();
  thigh.dark.push(place(taper(0.048, 0.024, DIMS.upper, 0.055), ZERO, X90));
  thigh.graphite.push(place(box(0.077, 0.136, 0.096, 0.025, 2), [0, -0.039, 0]));
  // Outboard fairing curves over the top of the hip and narrows at the knee.
  thigh.yellow.push(place(taper(0.056, 0.022, DIMS.upper - 0.005, 0.04, 0.018), [0.035, 0, 0], X90));
  thigh.yellow.push(place(box(0.091, 0.101, 0.115, 0.044, 3), [0.008, 0.008, 0]));
  for (let i = -2; i <= 2; i++) {
    thigh.dark.push(place(block(0.006, 0.051, 0.006), [i * 0.011 - 0.01, -0.058, 0.049]));
  }
  for (const s of [-1, 1]) {
    thigh.anodized.push(place(cyl(0.004, 0.006, 10), [s * 0.024 - 0.007, -0.015, 0.049], X90));
  }
  motor(knee, 0.027, 0.063);
  // A curved carbon spring with a flared foot and a short rubber tread.
  const blade = new Shape();
  blade.moveTo(0, -0.016);
  blade.bezierCurveTo(0.102, -0.038, 0.185, 0.011, 0.328, -0.017);
  blade.lineTo(0.328, 0.018);
  blade.bezierCurveTo(0.197, 0.028, 0.157, 0.002, 0, 0.02);
  blade.closePath();
  knee.graphite.push(place(slab(blade, 0.033, 0.006, 12), ZERO, X90));
  knee.graphite.push(place(taper(0.014, 0.026, 0.076, 0.041, 0.008), [0, -0.254, 0], X90));
  knee.rubber.push(place(box(0.05, 0.064, 0.063, 0.022, 2), [0, -DIMS.lower, 0], [0.76, 0, 0]));
  for (let i = -2; i <= 2; i++) {
    knee.dark.push(place(block(0.035, 0.005, 0.006), [0, -DIMS.lower - 0.022 + 0.006 * i, -0.021 - 0.0065 * i], [0.76, 0, 0]));
  }
  return {
    hip: bake({ graphite: [place(cyl(0.046, 0.145, 20), ZERO, Z90)] }),
    thigh: bake(thigh),
    knee: bake(knee),
  };
}

function buildLeg(def, geometry, materials) {
  const { side, end } = def;
  const root = new Group();
  root.position.set(side * DIMS.hipX, DIMS.hipY, end * DIMS.hipZ);
  attach(root, geometry.hip, materials);

  const thigh = new Group();
  thigh.position.x = side * DIMS.legOffset;
  root.add(thigh);
  attach(thigh, geometry.thigh, materials);
  for (const mesh of thigh.children) mesh.scale.x = side;

  const knee = new Group();
  knee.position.y = -DIMS.upper;
  thigh.add(knee);
  attach(knee, geometry.knee, materials);

  return { ...def, root, thigh, knee };
}

function buildArm(materials) {
  const base = new Group();
  base.position.copy(DIMS.armBase);
  assemble(base, {
    graphite: [
      place(cyl(0.061, 0.07, 32, 0.072), [0, 0.031, 0]),
      place(cyl(0.053, 0.029, 24), [0, 0.063, 0]),
    ],
    anodized: [place(cyl(0.068, 0.004, 32), [0, 0.024, 0])],
    dark: [place(cyl(0.069, 0.01, 32), [0, 0.017, 0])],
  }, materials);

  // Staggered links nest beside each other when folded on the deck.
  const shoulder = new Group();
  shoulder.position.y = DIMS.shoulder;
  base.add(shoulder);
  const boom = newParts();
  motor(boom, 0.053, 0.152);
  boom.graphite.push(place(taper(0.044, 0.035, DIMS.arm1, 0.069), [0.038, 0, 0]));
  boom.yellow.push(place(taper(0.042, 0.033, DIMS.arm1 - 0.132, 0.079, 0.02), [0.038, 0, 0.071]));
  for (let i = 0; i < 5; i++) {
    boom.dark.push(place(block(0.003, 0.024, 0.004), [0.078, 0, 0.281 + i * 0.009]));
  }
  for (const z of [0.061, 0.267]) {
    boom.dark.push(place(cyl(0.004, 0.004, 10), [0.078, 0, z], Z90));
  }
  assemble(shoulder, boom, materials);

  const elbow = new Group();
  elbow.position.z = DIMS.arm1;
  shoulder.add(elbow);
  const link = newParts();
  motor(link, 0.041, 0.142);
  link.graphite.push(place(taper(0.036, 0.029, DIMS.arm2, 0.065), [-0.034, 0, 0]));
  link.dark.push(place(taper(0.029, 0.026, DIMS.arm2 - 0.125, 0.07), [-0.034, 0, 0.062]));
  link.yellow.push(place(cyl(0.037, 0.144, 20, 0.036), [-0.034, 0, 0.257], X90));
  for (let i = 0; i < 3; i++) {
    link.anodized.push(place(cyl(0.037, 0.004, 20), [-0.034, 0, 0.161 + 0.008 * i], X90));
  }
  assemble(elbow, link, materials);

  const wrist = new Group();
  wrist.position.z = DIMS.arm2;
  elbow.add(wrist);
  const hinge = newParts();
  motor(hinge, 0.036, 0.1);
  assemble(wrist, hinge, materials);

  // Ribbed wrist ring and the protected palm optics between the two jaws.
  const roll = new Group();
  wrist.add(roll);
  const palm = newParts();
  palm.graphite.push(place(cyl(0.034, 0.081, 20), [0, 0, 0.05], X90));
  palm.yellow.push(place(cyl(0.036, 0.049, 22), [0, 0, 0.056], X90));
  for (let i = 0; i < 3; i++) {
    palm.dark.push(place(cyl(0.038, 0.005, 22), [0, 0, 0.078 + i * 0.008], X90));
  }
  palm.dark.push(place(box(0.071, 0.075, 0.048, 0.014, 2), [0, 0, 0.107]));
  lens(palm, frame([0, 0, 0.132]), 0.01);
  for (const s of [1, -1]) {
    palm.core.push(place(cyl(0.004, 0.004, 10), [s * 0.019, 0, 0.131], X90));
  }
  assemble(roll, palm, materials);

  // The bowed fingertip covers meet at the replaceable rubber pads.
  const fingers = [1, -1].map((sign) => {
    const group = new Group();
    group.position.set(0, sign * 0.02, 0.128);
    roll.add(group);
    const jaw = newParts();
    const profile = new Shape();
    profile.moveTo(-0.024, -0.003);
    profile.lineTo(0.08, -0.001);
    profile.lineTo(0.08, 0.006);
    profile.quadraticCurveTo(0.033, 0.031, -0.018, 0.025);
    profile.closePath();
    jaw.yellow.push(place(slab(profile, 0.06, 0.004), ZERO, [0, 0, sign === 1 ? 0 : Math.PI]));
    jaw.dark.push(place(taper(0.012, 0.005, 0.088, 0.046, 0.004)));
    jaw.graphite.push(place(cyl(0.009, 0.064, 16), [0, sign * 0.009, 0], Z90));
    jaw.anodized.push(place(cyl(0.004, 0.066, 10), [0, sign * 0.009, 0], Z90));
    jaw.rubber.push(place(block(0.05, 0.006, 0.043), [0, -sign * 0.007, 0.068]));
    assemble(group, jaw, materials);
    return { group, sign };
  });

  const grasp = new Object3D();
  grasp.position.z = DIMS.grasp;
  roll.add(grasp);

  // Palm camera mount, looking out between the jaws, tilted slightly down.
  const eye = new Object3D();
  eye.position.set(0, 0, 0.132);
  eye.rotation.set(EYE_TILT, Math.PI, 0);
  roll.add(eye);
  roll.traverse((o) => o.layers.set(1));

  return { base, shoulder, elbow, wrist, roll, fingers, grasp, eye };
}

/**
 * Builds the rig in three slices (body, legs, arm), yielding in between so
 * the caller can hand the main thread back to the page. Returns the rig.
 */
export function* buildRobot(materials) {
  const root = new Group();
  const body = buildBody(materials);
  body.position.y = DIMS.height;
  root.add(body);
  yield;

  const geometry = legGeometry();
  const legs = LEGS.map((def) => {
    const leg = buildLeg(def, geometry, materials);
    body.add(leg.root);
    return leg;
  });
  yield;

  const arm = buildArm(materials);
  body.add(arm.base);

  return { root, body, legs, arm };
}
