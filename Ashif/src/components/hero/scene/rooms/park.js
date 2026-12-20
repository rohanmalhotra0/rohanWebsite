import { Color, ExtrudeGeometry, PlaneGeometry, Float32BufferAttribute, Shape } from 'three';
import { createKit } from './kit.js';

const TAU = Math.PI * 2;
const CENTER = -0.375;

// Generate the same tiny details on every visit, without loading textures.
function seedRandom(seed) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
}

function ground(k) {
  // A slice of a meadow, built up from layers of soil, roots and turf.
  function slice(w, d, h, top, radius, tint) {
    const x = w / 2;
    const z = d / 2;
    const r = radius;
    const s = new Shape();
    s.moveTo(-x + r, -z);
    s.lineTo(x - r, -z);
    s.quadraticCurveTo(x, -z, x, -z + r);
    s.lineTo(x, z - r);
    s.quadraticCurveTo(x, z, x - r, z);
    s.lineTo(-x + r, z);
    s.quadraticCurveTo(-x, z, -x, z - r);
    s.lineTo(-x, -z + r);
    s.quadraticCurveTo(-x, -z, -x + r, -z);
    const bevel = Math.min(h / 3, 0.02);
    const g = new ExtrudeGeometry(s, {
      depth: h - 2 * bevel, curveSegments: 6, bevelSegments: 2,
      bevelSize: bevel, bevelThickness: bevel,
    });
    k.add(g, 0, top - h + bevel, CENTER, tint, 0, 0, -Math.PI / 2);
  }
  slice(4.44, 3.99, 0.085, -0.204, 0.24, 0x47291c);
  slice(4.51, 4.06, 0.146, -0.088, 0.25, 0x8d4925);
  slice(4.54, 4.09, 0.06, -0.06, 0.26, 0x34572b);
  slice(4.56, 4.11, 0.085, -0.01, 0.27, 0x3c812a);

  // Vertex-coloured mowing stripes blend into the verge. This is a real
  // level surface so the feet and toy still sit on the robot's ground plane.
  const random = seedRandom(415);
  const grass = new PlaneGeometry(4.35, 3.9, 45, 28);
  const p = grass.attributes.position;
  const tint = new Color();
  const light = new Color(0x5a9d29);
  const rgb = [];
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const z = p.getY(i);
    const edge = Math.min(1, (2.175 - Math.abs(x)) * 4, (1.95 - Math.abs(z)) * 4);
    const stripe = Math.sin((x + z * 0.55) * 8.6);
    tint.setHex(0x3c812a).lerp(light, edge * (0.6 + stripe * 0.36 + random() * 0.04));
    rgb.push(tint.r, tint.g, tint.b);
  }
  grass.setAttribute('color', new Float32BufferAttribute(rgb, 3));
  k.add(grass, 0, -0.008, CENTER, 0xffffff, 0, 0, -Math.PI / 2);

  // Clipped grass blades on the lawn are flat and never enter the play area.
  const blade = new PlaneGeometry();
  for (let i = 0; i < 220; i++) {
    const x = (random() - 0.5) * 4.2;
    const z = CENTER + (random() - 0.5) * 3.76;
    const shade = random() > 0.5 ? 0x71a83e : 0x388328;
    const turn = random() * 0.6;
    k.add(blade, x, -0.006, z, shade, 0, turn, -Math.PI / 2, 0.01 + random() * 0.025, 0.009);
    if (i % 4 === 0) k.add(blade, x + 0.009, -0.006, z + 0.018, shade, 0, turn, -Math.PI / 2, 0.018, 0.009);
  }
  for (let i = 0; i < 25; i++) {
    // Exposed pebbles along the soil cutaway.
    const halfWidth = 0.014 + random() * 0.023;
    const depth = -0.13 - random() * 0.078;
    const stone = i % 3 ? 0x713923 : 0xbd7346;
    k.ball(random() * 3.98 - 1.99, depth, 1.668, halfWidth, 0.015, 0.011, stone);
    k.ball(2.269, depth, random() * 3.53 - 2.13, 0.011, 0.015, halfWidth, stone);
  }
}

function tree(k, x, z, s) {
  k.shadow(x, z, 0.50 * s, 0.43 * s, 0.5);
  k.cylinder(x, 0.39 * s, z, 0.052 * s, 0.092 * s, 0.8 * s, 0x925333, 8);
  for (const dir of [-1, 1]) {
    k.cylinder(x + dir * 0.13 * s, 0.68 * s, z, 0.03 * s, 0.06 * s, 0.52 * s, 0x955134, 7, -dir * 0.64);
  }
  // Flared roots and smaller boughs break up the silhouette.
  for (const sign of [-1, 1]) {
    k.cylinder(x + sign * 0.088, 0.065, z + 0.03, 0.026, 0.073, 0.26, 0x773e1f, 7, sign * 0.75, -0.22);
  }
  const crown = [
    [-0.19, 0.995, 0.06, 0.31, 0x10683c], [0.145, 0.98, 0.04, 0.3, 0x298118],
    [0.214, 1.13, -0.16, 0.23, 0x5c941b], [-0.32, 1.11, -0.096, 0.216, 0x287634],
    [-0.1, 1.2, -0.16, 0.43, 0x3a8822], [0.11, 1.25, 0.08, 0.33, 0x5f991b],
    [-0.12, 1.24, 0.21, 0.29, 0x429327], [0, 1.46, 0, 0.27, 0x7dad20],
  ];
  for (const [dx, y, dz, r, color] of crown) {
    k.ball(x + dx * s, y * s, z + dz * s, r * s, r * s, r * s, color);
  }
}

function pine(k, x, z, s) {
  k.shadow(x, z, 0.40 * s, 0.34 * s, 0.53);
  k.cylinder(x, 0.22 * s, z, 0.065 * s, 0.09 * s, 0.46 * s, 0x874329, 9);
  [0x0d4432, 0x106035, 0x2a7b39].forEach((tint, i) => {
    const w = (0.41 - i * 0.072) * s;
    const h = (0.63 - i * 0.035) * s;
    k.cylinder(x, h / 2 + (0.245 + i * 0.31) * s, z, 0.01, w, h, tint, 9, 0, 0, i * 0.25);
  });
}

function bench(k, x, z) {
  const iron = 0x253b40;
  k.shadow(x, z, 0.81, 0.33, 0.38);
  for (const sign of [-1, 1]) {
    const bx = x + sign * 0.44;
    for (const side of [-1, 1]) {
      k.box(bx, 0.115, z + side * 0.115, 0.048, 0.25, 0.045, iron, 0, 0, 0, side * 0.1);
    }
    k.box(bx, 0.218, z, 0.058, 0.038, 0.36, iron, 0.008);
    k.box(bx, 0.4, z - 0.155, 0.045, 0.38, 0.045, iron, 0, 0, 0, -0.145);
  }
  for (let i = 0; i < 3; i++) {
    const wood = i % 2 === 0 ? 0xb45a25 : 0xde712f;
    k.box(x, 0.25, z + (i - 1) * 0.112, 1.14, 0.04, 0.098, wood, 0.009);
    k.box(x, 0.363 + i * 0.099, z - 0.11 - 0.014 * i, 1.14, 0.086, 0.04, wood, 0.009, 0, 0, -0.145);
    for (const sign of [-1, 1]) {
      k.cylinder(x + sign * 0.44, 0.363 + i * 0.099, z - 0.089 - 0.014 * i, 0.008, 0.008, 0.006, iron, 6, 0, Math.PI / 2);
    }
  }
  // A tiny kingfisher perched on the far end of the backrest.
  const px = x + 0.35;
  const pz = z - 0.13;
  k.ball(px, 0.675, pz, 0.088, 0.081, 0.073, 0x287abb);
  k.ball(px - 0.046, 0.698, pz + 0.03, 0.053, 0.07, 0.052, 0xffb22f);
  k.ball(px - 0.056, 0.757, pz + 0.017, 0.064, 0.063, 0.068, 0x1f76b7);
  k.ball(px - 0.081, 0.77, pz + 0.075, 0.013, 0.013, 0.013, 0x112338);
  k.cylinder(px - 0.147, 0.744, pz + 0.02, 0.001, 0.023, 0.094, 0xf78a2a, 6, Math.PI / 2);
  k.cylinder(px + 0.099, 0.675, pz, 0.015, 0.05, 0.15, 0x155078, 5, -1.39);
}

function rail(k) {
  for (const x of [-1.4, -0.79, -0.18]) {
    k.box(x, 0.2, -2.18, 0.086, 0.42, 0.084, 0xbf8857, 0.012);
    k.box(x, 0.416, -2.18, 0.095, 0.036, 0.096, 0xf0bd7a, 0.012);
  }
  for (const y of [0.145, 0.31]) k.box(-0.79, y, -2.131, 1.29, 0.072, 0.046, 0xdfa36d, 0.006);
}

function border(k) {
  // Stable placement across room changes and loading states.
  const random = seedRandom(185);
  for (const [x, z, r] of [
    [-1.68, -1.92, 0.34], [-1.92, -1.2, 0.25], [-1.79, -0.94, 0.2],
    [-2.01, 0.48, 0.16], [-1.9, 0.72, 0.24], [-1.71, 0.81, 0.15],
    [1.69, -1.32, 0.28], [1.94, -1.23, 0.2], [1.96, 0.22, 0.23], [1.78, 0.3, 0.13],
    [-1.04, -2.01, 0.12], [1.88, 1.29, 0.16],
  ]) {
    k.shadow(x, z, 1.4 * r, 1.3 * r, 0.35);
    k.ball(x, r * 0.45, z, r, 1.15 * r, r, random() > 0.5 ? 0x187543 : 0x539614);
  }
  for (const [x, z, r] of [
    [-1.73, -0.65, 0.19], [-1.53, -0.58, 0.1], [1.81, -0.88, 0.14],
    [1.65, -0.81, 0.096], [1.64, 1.3, 0.19], [1.42, 1.42, 0.08], [-1.99, 1.29, 0.135],
  ]) {
    k.shadow(x, z, r * 1.48, r * 1.05, 0.5);
    k.ball(x, 0.31 * r, z, r * 1.1, r * 0.68, r * 0.78, 0x83867a);
  }
  for (const [x, z, h] of [[-1.54, -1.27, 0.125], [-1.45, -1.18, 0.08], [1.55, 0.425, 0.082]]) {
    k.cylinder(x, h * 0.39, z, h * 0.18, h * 0.25, h, 0xf4dfad, 7);
    k.ball(x, h, z, h * 0.69, h * 0.5, h * 0.69, 0xe33d21);
    for (let i = 0; i < 5; i++) {
      k.ball(x + h * 0.39 * Math.cos(i * TAU / 5), h * 1.32, z + h * 0.39 * Math.sin(i * TAU / 5), 0.012, 0.009, 0.012, 0xffe4b0);
    }
  }
  for (let i = 0; i < 115; i++) {
    const x = (random() - 0.5) * 4.16;
    const z = CENTER + (random() - 0.5) * 3.75;
    if (Math.abs(x) < 1.43 && z > -1.99 && z < 1.2) continue;
    for (let j = -1; j <= 1; j++) {
      const h = random() * 0.09 + 0.06;
      k.cylinder(x + j * 0.032, h * 0.43, z, 0, 0.022, h, j === 0 ? 0x247522 : 0x509421, 3, -j * 0.46, random() - 0.5);
    }
  }
  for (const [cx, cz] of [[-1.62, 1.11], [1.85, -0.23], [-1.88, -0.25], [1.86, 0.96], [-0.85, -1.99]]) {
    for (let n = 0; n < 5; n++) {
      const x = cx + (random() - 0.5) * 0.37;
      const z = cz + (random() - 0.5) * (cz < -1.9 ? 0.12 : 0.24);
      const h = 0.07 + random() * 0.11;
      const tint = n < 3 ? 0xfff6d9 : 0xffad18;
      k.cylinder(x, h / 2, z, 0.007, 0.009, h, 0x467635, 4);
      for (let j = 0; j < 5; j++) {
        const t = j * TAU / 5;
        k.cylinder(x + 0.029 * Math.cos(t), h, z + 0.029 * Math.sin(t), 0.022, 0.019, 0.018, tint, 5);
      }
      k.ball(x, h + 0.012, z, 0.02, 0.016, 0.02, 0xff8c13);
    }
  }
}

function butterfly(k) {
  // Two separately batched wings pivot at the insect's thorax. Reuse the
  // scene's own render loop, including its idle and reduced-motion behaviour.
  k.group('butterfly');
  k.ball(0, 0, 0, 0.012, 0.014, 0.053, 0x352633);
  for (const sign of [-1, 1]) {
    k.group(sign < 0 ? 'port' : 'starboard');
    for (const side of [-1, 1]) {
      const x = (side < 0 ? 0.035 : 0.05) * sign;
      const z = 0.025 * side;
      const r = side < 0 ? 0.035 : 0.05;
      k.ball(x, 0, z, r, 0.008, 0.042, 0x352633);
      k.ball(x * 0.9, 0, z, r * 0.82, 0.011, 0.034, 0xff750e);
    }
    k.ball(0.078 * sign, 0.007, 0.036, 0.007, 0.006, 0.008, 0xfff3b8);
  }

  const room = k.finish();
  const body = room.root.getObjectByName('butterfly');
  const left = room.root.getObjectByName('port');
  const right = room.root.getObjectByName('starboard');
  body.add(left, right);
  const reduce = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  const update = room.update;
  function pose(t) {
    const a = t * 1.24;
    body.position.set(-1.66 + 0.16 * Math.sin(2 * a), 0.32 + Math.sin(a * 2.8) * 0.069, 0.1 + 0.43 * Math.sin(a));
    body.rotation.y = Math.atan2(0.32 * Math.cos(2 * a), 0.43 * Math.cos(a));
    right.rotation.z = 0.46 + Math.sin(t * 26) * 0.72;
    left.rotation.z = -right.rotation.z;
  }
  pose(0);
  room.update = (camera) => {
    update(camera);
    pose(reduce?.matches ? 0 : performance.now() * 0.001);
  };
  return room;
}

export function createRoom() {
  const k = createKit();
  ground(k);
  k.group('verge');
  border(k);
  k.group('back');
  bench(k, 0.62, -2.11);
  rail(k);
  k.group('backLeft');
  tree(k, -1.77, -1.59, 1);
  k.group('backRight');
  pine(k, 1.79, -1.94, 1.06);
  pine(k, 1.98, -1.49, 0.66);
  return butterfly(k);
}
