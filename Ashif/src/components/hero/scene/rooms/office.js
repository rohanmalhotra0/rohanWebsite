import { DodecahedronGeometry } from 'three';
import { createKit } from './kit.js';

const ink = 0x263247;
const metal = 0x536578;
const silver = 0xb5c6ce;
const shell = 0xf0e9d9;
const wood = 0xc18a56;
const blue = 0x285cd8;
const mint = 0x70eed9;
const orange = 0xff782a;
const halfPi = Math.PI / 2;

function floor(k) {
  k.box(0, -0.125, -0.375, 4.6, 0.21, 4.15, 0x77543d, 0.044);
  k.box(0, -0.21, -0.375, 4.47, 0.1, 4.02, ink, 0.035);
  const oak = [0xc68d59, 0xdd9f62, 0xc98b4b, 0xe5ab73, 0xd69961, 0xd99e62, 0xd79b5d];
  const width = 4.15 / 20;
  for (let row = 0; row < 20; row++) {
    const z = -2.45 + width * (row + 0.5);
    let left = -2.297;
    for (let plank = 0; left < 2.29; plank++) {
      const span = plank === 0 ? 0.52 + ((row * 0.63) % 1.4) : 1.87;
      const right = Math.min(2.297, left + span);
      const color = oak[(row * 5 + plank * 3) % oak.length];
      k.box((left + right) / 2, -0.03, z, right - left - 0.005, 0.048, width - 0.006, color);
      left = right;
    }
  }
}

// The skyline sits behind the glazing bars. Shallow layers keep the view
// convincing from an oblique camera angle without a texture or a second scene.
function windowView(k) {
  const x = 1.065;
  k.box(x, 1.1, -2.35, 2.08, 1.13, 0.055, 0x50bcff);
  k.cylinder(1.454, 1.238, -2.31, 0.125, 0.125, 0.012, 0xffda86, 32, 0, halfPi);
  for (let i = 0; i < 17; i++) {
    const xx = 0.09 + i * 0.122;
    const h = 0.19 + ((i * 0.167) % 0.29);
    k.box(xx, 0.56 + h / 2, -2.297, 0.135, h, 0.009, i % 3 === 1 ? 0x78a6c8 : 0x9dc3e0);
  }
  for (let i = 0; i < 11; i++) {
    const xx = 0.15 + i * 0.181;
    const h = i === 3 ? 0.66 : 0.16 + ((i * 0.144) % 0.32);
    k.box(xx, 0.56 + h / 2, -2.279, 0.168, h, 0.014, i % 2 === 1 ? 0x4f749a : 0x6587b4);
    if (i === 3) {
      k.box(xx, 1.25, -2.28, 0.115, 0.11, 0.013, 0x4f749a);
      k.box(xx, 1.31, -2.28, 0.06, 0.085, 0.012, 0x4f749a);
      k.box(xx, 1.39, -2.28, 0.013, 0.1, 0.012, 0x4f749a);
    }
    for (let j = 0; j < 2; j++) {
      k.box(xx - 0.035 + j * 0.07, 0.56 + h * 0.54, -2.265, 0.017, h * 0.67, 0.009, 0x98bad7);
    }
  }
  for (const xx of [0, 0.97, 2.1]) k.box(xx, 1.1, -2.24, 0.052, 1.13, 0.07, shell);
  for (const y of [0.54, 1.65]) k.box(x, y, -2.24, 2.17, 0.07, 0.09, shell);
  k.box(x, 0.5, -2.23, 2.26, 0.065, 0.23, wood, 0.012);
  for (let i = 0; i < 4; i++) k.box(x, 1.63 - i * 0.056, -2.185, 2.06, 0.018, 0.078, 0xfff1d6, 0, 0, 0, 0.41);
  for (const xx of [0.2, 1.88]) k.box(xx, 1.56, -2.16, 0.008, 0.22, 0.008, 0xb9a98e);
  k.box(2.125, 1.358, -2.19, 0.008, 0.6, 0.008, metal);
  k.ball(2.125, 1.065, -2.19, 0.021, 0.031, 0.021, ink);
}

function plant(k, x, y, z, scale = 1) {
  const s = scale;
  k.cylinder(x, y + 0.138 * s, z, 0.178 * s, 0.138 * s, 0.27 * s, shell, 10);
  k.cylinder(x, y + 0.264 * s, z, 0.189 * s, 0.189 * s, 0.044 * s, 0xf7ecdc, 10);
  k.cylinder(x, y + 0.286 * s, z, 0.165 * s, 0.165 * s, 0.009 * s, 0x4c3729, 10);
  const greens = [0x146747, 0x39813a, 0x4ca066, 0x166140, 0x72a736];
  const leaf = new DodecahedronGeometry(1);
  for (let i = 0; i < 12; i++) {
    const a = i * 2.4;
    const spread = (i % 4) / 3;
    const r = (0.062 + spread * 0.141) * s;
    const h = (0.53 - spread * 0.33 + (i % 2) * 0.092) * s;
    const dx = Math.cos(a) * r,
      dz = Math.sin(a) * r;
    const length = Math.hypot(dx, h, dz);
    const rz = -Math.asin(dx / length);
    const rx = Math.atan2(dz, h);
    const base = y + 0.254 * s;
    k.cylinder(x + dx / 2, base + h / 2, z + dz / 2, 0.007 * s, 0.012 * s, length, greens[i % 3], 5, rz, rx);
    k.add(
      leaf,
      x + dx,
      base + h,
      z + dz,
      greens[i % greens.length],
      0,
      rz * 1.38,
      rx * 1.38,
      0.077 * s,
      0.202 * s,
      0.069 * s
    );
  }
  if (y < 0.01) k.shadow(x, z, 0.33 * s, 0.31 * s, 0.54);
  else k.shadow(x, z, 0.267 * s, 0.259 * s, 0.36, y + 0.003);
}

function monitor(k, x, vision) {
  const y = 1.04;
  const z = -2.107;
  k.box(x, 0.687, -2.14, 0.34, 0.027, 0.2, metal, 0.01);
  k.box(x, 0.895, -2.175, 0.064, 0.42, 0.052, metal);
  k.box(x, y, -2.14, 0.84, 0.482, 0.053, ink, 0.021);
  k.box(x, y, z, 0.785, 0.422, 0.014, 0x09182e);
  k.box(x - 0.36, y - 0.225, z, 0.037, 0.006, 0.006, mint);
  const mark = (dx, dy, w, h, color, angle = 0, dz = 0.014) => {
    k.box(x + dx, y + dy, z + dz, w, h, 0.007, color, 0, 0, angle);
  };
  if (vision) {
    // A small wireframe pose, plus a separate object-detection box.
    mark(-0.105, 0.055, 0.3, 0.089, 0xffbe13);
    mark(-0.111, 0.111, 0.16, 0.034, silver);
    for (const leg of [-0.23, 0.015]) {
      mark(leg + 0.034, -0.018, 0.129, 0.028, 0xffbe13, -0.95);
      mark(leg + 0.03, -0.112, 0.119, 0.019, silver, 0.91);
    }
    for (const sx of [-1, 1]) {
      for (const sy of [-1, 1]) {
        mark(-0.098 + sx * 0.221, sy * 0.169, 0.066, 0.012, mint);
        mark(-0.098 + sx * 0.248, sy * 0.143, 0.012, 0.064, mint);
      }
    }
    mark(0.253, -0.109, 0.118, 0.031, orange, 0.25);
    for (const sign of [-1, 1]) {
      mark(0.253 + sign * 0.093, -0.109, 0.011, 0.135, 0xffaa55);
      mark(0.253, -0.109 + sign * 0.066, 0.193, 0.011, 0xffaa55);
    }
    mark(0.265, 0.145, 0.155, 0.016, blue);
    mark(0.232, 0.092, 0.089, 0.013, 0x78bbff);
  } else {
    const colors = [0x44adff, mint, 0xbb8bf7, 0xf7bf60, silver];
    mark(-0.297, 0, 0.144, 0.398, 0x18335b);
    for (let i = 0; i < 6; i++) mark(-0.314, i * 0.056 - 0.14, 0.085, 0.017, colors[i % 5]);
    for (let i = 0; i < 8; i++) {
      const offset = (i % 3) * 0.03;
      const length = 0.08 + ((i * 0.071) % 0.175);
      mark(-0.171 + offset + length / 2, 0.155 - i * 0.044, length, 0.015, colors[(i + 1) % 5]);
      mark(-0.076 + offset + length, 0.155 - i * 0.044, 0.143, 0.015, colors[(i + 2) % 5]);
    }
  }
}

function workbench(k) {
  k.shadow(-1.005, -1.984, 1.13, 0.455, 0.42);
  k.shadow(-0.242, -2.07, 0.403, 0.377, 0.44);
  k.shadow(-1.1, -1.984, 0.629, 0.152, 0.22, 0.681);
  k.box(-1.01, 0.64, -2.115, 2.22, 0.065, 0.516, wood, 0.015);
  k.box(-1.01, 0.553, -2.29, 2.04, 0.14, 0.052, metal);
  for (const x of [-2.015, -0.01]) {
    k.box(x, 0.32, -2.13, 0.075, 0.63, 0.078, metal);
    k.box(x, 0.028, -2.13, 0.107, 0.061, 0.44, ink, 0.013);
  }
  // Two leads tucked into the back cable rail.
  for (const x of [-1.48, -0.594]) {
    k.box(x + 0.077, 0.773, -2.175, 0.013, 0.205, 0.013, ink, 0, 0, 0.34);
    k.box(x + 0.077, 0.457, -2.23, 0.012, 0.316, 0.012, ink, 0, 0, -0.32);
  }
  k.box(-0.882, 0.304, -2.226, 1.17, 0.019, 0.018, ink);
  k.box(-1.063, 0.679, -1.997, 1.2, 0.013, 0.273, ink);
  k.box(-1.1, 0.693, -1.953, 0.555, 0.022, 0.129, silver, 0.008);
  for (let i = 0; i < 3; i++) k.box(-1.1, 0.706, -1.995 + i * 0.037, 0.52, 0.008, 0.024, metal);
  k.ball(-0.63, 0.703, -1.963, 0.053, 0.023, 0.065, 0xffffff);
  monitor(k, -1.48, false);
  monitor(k, -0.594, true);
  // Tower, fan vents and a mug.
  k.box(-0.25, 0.29, -2.115, 0.294, 0.554, 0.435, ink, 0.025);
  for (const y of [0.17, 0.397]) {
    k.cylinder(-0.25, y, -1.895, 0.097, 0.097, 0.02, metal, 14, 0, halfPi);
    k.cylinder(-0.25, y, -1.883, 0.072, 0.072, 0.017, 0x171d2c, 14, 0, halfPi);
    k.cylinder(-0.25, y, -1.87, 0.033, 0.033, 0.012, blue, 12, 0, halfPi);
  }
  k.cylinder(-1.9, 0.753, -1.985, 0.061, 0.054, 0.156, orange, 14);
  k.cylinder(-1.9, 0.832, -1.985, 0.052, 0.052, 0.004, 0x513425, 14);
  k.box(-1.97, 0.761, -1.985, 0.055, 0.078, 0.036, orange, 0.014);
}

function chair(k) {
  const x = -1.77,
    z = -1.405;
  k.shadow(x, z, 0.482, 0.46, 0.44);
  k.cylinder(x, 0.23, z, 0.048, 0.061, 0.38, metal);
  for (let i = 0; i < 5; i++) {
    const a = (2 * Math.PI * i) / 5;
    k.box(x + 0.143 * Math.sin(a), 0.088, z + 0.143 * Math.cos(a), 0.054, 0.047, 0.32, ink, 0, a);
    k.ball(x + 0.28 * Math.sin(a), 0.04, z + 0.28 * Math.cos(a), 0.046, 0.045, 0.046, ink);
  }
  k.box(x, 0.418, z, 0.517, 0.109, 0.477, blue, 0.05);
  k.box(x, 0.668, z + 0.196, 0.46, 0.505, 0.091, blue, 0.043, 0, 0, 0.153);
  k.box(x, 0.605, z + 0.249, 0.062, 0.398, 0.054, ink, 0.018, 0, 0, 0.16);
  k.box(x, 0.758, z + 0.263, 0.35, 0.044, 0.048, ink, 0.014);
  for (const side of [-1, 1]) {
    k.box(x + side * 0.251, 0.51, z, 0.034, 0.18, 0.043, metal);
    k.box(x + side * 0.251, 0.589, z - 0.017, 0.062, 0.041, 0.25, ink, 0.016);
  }
}

function cabinet(k) {
  const x = -1.963,
    z = -0.04;
  k.shadow(x + 0.061, z, 0.423, 0.891, 0.6);
  k.box(x + 0.026, 0.024, z, 0.445, 0.06, 1.252, 0x855932);
  k.box(x - 0.087, 0.376, z, 0.293, 0.696, 1.284, 0xa37044, 0.021);
  k.box(x + 0.063, 0.365, z, 0.025, 0.63, 1.252, 0x61442f);
  for (const sign of [-1, 1]) k.box(x + 0.013, 0.376, z + 0.645 * sign, 0.5, 0.698, 0.039, wood);
  k.box(x + 0.013, 0.52, z + 0.137, 0.5, 0.317, 0.037, wood);
  for (let i = 0; i < 3; i++)
    k.box(x + 0.134, 0.422 + i * 0.061, z + 0.382, 0.279, 0.061, 0.373, [orange, ink, shell][i]);
  for (const y of [0.061, 0.371, 0.697]) k.box(x + 0.03, y, z, 0.493, 0.05, 1.32, wood);
  const covers = [ink, blue, orange, shell, 0x3a976f, 0xedb44c, 0xb4cbea];
  for (let i = 0; i < 11; i++) {
    const height = 0.201 + ((i * 0.071) % 0.081);
    const zz = z - 0.58 + i * 0.066;
    k.box(x + 0.177, 0.396 + height / 2, zz, 0.195, height, 0.061, covers[i % 7]);
    k.box(x + 0.278, 0.45, zz, 0.008, 0.018, 0.05, shell);
  }
  for (const zz of [z - 0.298, z + 0.298]) {
    k.box(x + 0.155, 0.2, zz, 0.22, 0.217, 0.555, shell, 0.014);
    k.box(x + 0.267, 0.235, zz, 0.014, 0.031, 0.134, metal);
  }
  plant(k, x, 0.723, z + 0.411, 0.536);
  for (let i = 0; i < 3; i++)
    k.box(x, 0.744 + i * 0.043, z - 0.31, 0.275, 0.041, 0.381, covers[4 - i], 0, 0.06 * i);
}

function printer(k) {
  const x = 1.921,
    z = -1.65;
  k.shadow(x - 0.013, z + 0.02, 0.39, 0.724, 0.6);
  k.box(x, 0.02, z, 0.564, 0.052, 0.795, ink);
  k.box(x, 0.295, z, 0.616, 0.56, 0.91, 0x526985, 0.029);
  for (const y of [0.143, 0.372]) {
    k.box(x, y, z + 0.459, 0.553, 0.2, 0.024, 0x6c88a2, 0.011);
    k.box(x, y + 0.032, z + 0.48, 0.178, 0.038, 0.052, ink, 0.012);
  }
  k.box(x, 0.592, z, 0.692, 0.07, 0.995, shell, 0.016);
  k.box(x, 0.661, z, 0.55, 0.08, 0.64, ink, 0.018);
  k.box(x, 0.72, z, 0.474, 0.04, 0.46, silver);
  for (const side of [-1, 1]) {
    k.box(x + side * 0.247, 0.99, z - 0.078, 0.042, 0.58, 0.05, metal);
  }
  k.box(x, 1.276, z - 0.078, 0.534, 0.054, 0.055, ink);
  k.box(x, 1.045, z - 0.043, 0.529, 0.028, 0.038, silver);
  k.box(x + 0.03, 1.05, z + 0.019, 0.128, 0.12, 0.105, ink, 0.014);
  k.cylinder(x + 0.03, 0.968, z + 0.016, 0.034, 0.009, 0.065, orange, 8);
  k.cylinder(x, 0.817, z + 0.007, 0.078, 0.114, 0.155, orange, 8);
  k.cylinder(x, 0.907, z + 0.007, 0.075, 0.071, 0.039, orange, 8);
  k.cylinder(x, 1.421, z - 0.075, 0.12, 0.12, 0.138, orange, 18, halfPi);
  k.box(x, 1.143, z + 0.049, 0.009, 0.32, 0.009, orange);
  k.box(x, 1.421, z, 0.009, 0.009, 0.099, orange);
  k.box(x - 0.151, 0.664, z + 0.321, 0.111, 0.033, 0.006, 0x202738);
  k.box(x - 0.175, 0.664, z + 0.327, 0.051, 0.018, 0.009, mint);
  k.cylinder(x + 0.15, 0.664, z + 0.33, 0.021, 0.021, 0.026, metal, 10, 0, halfPi);
  for (const sign of [-1, 1])
    k.cylinder(x + sign * 0.073, 1.421, z - 0.075, 0.136, 0.136, 0.024, ink, 18, halfPi);
}

// Framed elevation of the two arm links, wrist and gripper.
function blueprint(k) {
  const y = 1.33,
    z = -0.217;
  k.box(-2.183, y, z, 0.056, 0.783, 1.16, ink, 0.015);
  k.box(-2.149, y, z, 0.018, 0.732, 1.107, shell);
  k.box(-2.133, y, z, 0.019, 0.646, 1.016, 0x104891);
  const line = (u, v, u2, v2, tint = shell, thickness = 0.014, depth = 0) => {
    const len = Math.hypot(u2 - u, v2 - v);
    k.box(
      -2.119 + depth,
      y + (v + v2) / 2,
      z - (u + u2) / 2,
      0.004,
      thickness,
      len,
      tint,
      0,
      0,
      0,
      Math.atan2(v2 - v, u2 - u)
    );
  };
  const dot = (u, v, r, color, x = 0) => k.cylinder(-2.111 + x, y + v, z - u, r, r, 0.005, color, 20, halfPi);
  const cyan = 0x4393cd;
  for (let i = -2; i <= 2; i++) line(-0.5, 0.112 * i, 0.5, 0.112 * i, cyan, 0.004, -0.002);
  for (let i = -4; i <= 4; i++) line(0.11 * i, -0.315, 0.11 * i, 0.315, cyan, 0.004, -0.002);
  line(-0.41, -0.227, -0.113, -0.227, shell, 0.039);
  line(-0.329, -0.18, -0.183, -0.18, shell, 0.048);
  const joints = [
    [-0.258, -0.12],
    [-0.066, 0.171],
    [0.23, 0.067],
    [0.298, -0.083],
  ];
  for (let i = 0; i < 3; i++) {
    const [u, v] = joints[i],
      [u2, v2] = joints[i + 1];
    line(u, v, u2, v2, shell, 0.068);
    line(u, v, u2, v2, 0x174a8f, 0.036, 0.004);
  }
  for (const [u, v] of joints) {
    dot(u, v, 0.051, shell, 0.002);
    dot(u, v, 0.031, 0x154890, 0.007);
    dot(u, v, 0.017, orange, 0.012);
  }
  line(0.287, -0.093, 0.246, -0.17);
  line(0.315, -0.093, 0.393, -0.132);
  line(0.393, -0.132, 0.378, -0.178);
  line(0.246, -0.17, 0.267, -0.203);
  line(-0.451, 0.265, -0.286, 0.265, orange, 0.031);
  line(-0.451, 0.21, -0.364, 0.21, shell, 0.013);
}

function shelf(k) {
  const y = 1.428;
  k.box(-1.213, y, -2.227, 1.706, 0.042, 0.279, wood, 0.009);
  for (const x of [-1.83, -0.521]) k.box(x, y - 0.056, -2.324, 0.052, 0.103, 0.135, ink);
  for (let i = 0; i < 6; i++) {
    const h = 0.172 + ((i * 0.061) % 0.104);
    const x = -1.911 + i * 0.068;
    k.box(x, y + 0.021 + h / 2, -2.237, 0.064, h, 0.182, [ink, orange, shell, blue, ink, 0x509672][i]);
    k.box(x, y + 0.064, -2.144, 0.051, 0.017, 0.008, shell);
  }
  k.box(-1.057, 1.548, -2.221, 0.416, 0.201, 0.209, silver, 0.014);
  k.box(-1.057, 1.645, -2.221, 0.428, 0.035, 0.223, ink, 0.009);
  k.box(-1.057, 1.574, -2.114, 0.126, 0.039, 0.009, shell);
  plant(k, -0.552, 1.449, -2.219, 0.396);
}

// The reverse angle reveals a wheeled whiteboard. Its three blocks sketch
// the actual sequence from the palm camera to localization and pickup.
function whiteboard(k) {
  const y = 1.06,
    z = 1.458;
  const face = z - 0.047;
  const marker = (u, v, w, h, tint, rz = 0, dz = 0) =>
    k.box(-u, y + v, face - dz, w, h, 0.006, tint, 0, 0, rz);
  for (const side of [-1, 1]) {
    const x = side * 0.79;
    k.shadow(x, z, 0.21, 0.216, 0.46);
    k.box(x, 0.775, z, 0.038, 1.413, 0.047, metal);
    k.box(x, 0.083, z, 0.082, 0.05, 0.383, metal);
    for (const sign of [-1, 1]) k.ball(x, 0.031, z + 0.153 * sign, 0.035, 0.04, 0.041, ink);
  }
  k.box(0, y, z, 1.798, 0.901, 0.063, metal, 0.024);
  k.box(0, y, z - 0.032, 1.737, 0.841, 0.021, shell, 0.009);
  k.box(0, y - 0.456, z - 0.063, 1.658, 0.032, 0.137, silver);
  for (let i = 0; i < 3; i++) {
    k.box(-0.681 + i * 0.159, y - 0.427, z - 0.065, 0.125, 0.021, 0.021, [blue, ink, orange][i]);
  }
  marker(-0.535, 0.306, 0.49, 0.038, ink);
  marker(-0.653, 0.239, 0.253, 0.016, blue);
  for (const side of [-1, 1]) {
    const x = 0.26 * side;
    marker(x, 0, 0.115, 0.012, metal);
    marker(x + 0.037, 0.018, 0.048, 0.012, metal, 0.65);
    marker(x + 0.037, -0.018, 0.048, 0.012, metal, -0.65);
  }
  // Input frame and lens.
  marker(-0.517, 0, 0.287, 0.188, ink);
  marker(-0.556, 0.102, 0.132, 0.064, ink);
  k.cylinder(0.517, y, face - 0.009, 0.084, 0.084, 0.008, shell, 16, 0, halfPi);
  k.cylinder(0.517, y, face - 0.018, 0.052, 0.052, 0.012, blue, 16, 0, halfPi);
  for (const sign of [-1, 1]) {
    // Object detection box and toy.
    marker(sign * 0.137, 0, 0.013, 0.189, blue);
    marker(0, sign * 0.093, 0.281, 0.013, blue);
    k.ball(sign * 0.063, y - sign * 0.018, face - 0.006, 0.037, 0.038, 0.011, orange);
    // Opposed jaws.
    marker(0.519 + sign * 0.085, 0.012, 0.039, 0.155, ink);
    marker(0.519 + sign * 0.056, -0.075, 0.1, 0.038, ink, 0.54 * sign);
  }
  marker(0, 0, 0.148, 0.032, orange, 0.264);
  marker(0.519, 0.1, 0.22, 0.036, ink);
  marker(0.519, 0.154, 0.038, 0.082, ink);
  for (const x of [-0.513, 0, 0.513]) {
    marker(x, -0.196, 0.261, 0.018, blue);
    marker(x, -0.251, 0.166, 0.011, metal);
  }
  for (let i = 0; i < 3; i++) {
    marker(0.382 + i * 0.162, 0.286, 0.137, 0.124, [0xffb426, 0xff865d, 0x74ccc4][i], 0.066 - i * 0.058);
    marker(0.36 + i * 0.162, 0.302, 0.058, 0.011, metal, 0, 0.009);
  }
}

export function createRoom() {
  const k = createKit();
  floor(k);
  k.group('back');
  k.box(0, 0.913, -2.407, 4.6, 1.84, 0.086, 0xe5e1d5, 0.014);
  k.box(0, 1.827, -2.394, 4.6, 0.026, 0.112, wood);
  k.box(0, 0.042, -2.34, 4.57, 0.097, 0.05, 0xa37950);
  windowView(k);
  workbench(k);
  shelf(k);
  k.group('left');
  k.box(-2.257, 0.91, -0.71, 0.086, 1.835, 3.31, 0x496781, 0.012);
  k.box(-2.245, 1.827, -0.71, 0.11, 0.026, 3.31, wood);
  k.box(-2.185, 0.045, -0.71, 0.062, 0.105, 3.31, 0x394f62);
  chair(k);
  cabinet(k);
  blueprint(k);
  k.group('right');
  printer(k);
  plant(k, 1.873, 0, 0.65, 1.21);
  k.group('front');
  whiteboard(k);
  const room = k.finish();
  const board = room.root.getObjectByName('front');
  const back = room.root.getObjectByName('back');
  const left = room.root.getObjectByName('left');
  return {
    ...room,
    update(camera) {
      room.update(camera);
      // The two full walls can also obscure the robot on a low, wide orbit.
      // Cut them away as soon as the camera crosses the furniture line.
      const { x, z } = camera.position;
      if (z < -1.85) back.visible = false;
      if (x < -1.75) left.visible = false;
      board.visible = z < -0.75;
    },
  };
}
