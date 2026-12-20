import {
  BoxGeometry, BufferAttribute, BufferGeometry, Color, CylinderGeometry, DodecahedronGeometry,
  Euler, Group, Matrix3, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, Quaternion, Vector3,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

// Cutaway dollhouses. Merge all pieces on one wall so an orbit only needs
// to toggle a single opaque mesh and its batch of soft contact shadows.
const SIDES = {
  back: [0, -1], front: [0, 1], left: [-1, 0], right: [1, 0],
  backLeft: [-0.8, -0.6], backRight: [0.8, -0.6],
};

function batch() {
  return { positions: [], normals: [], colors: [], indices: [] };
}

function geometryOf({ positions, normals, colors, indices }) {
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3));
  if (normals.length) geometry.setAttribute('normal', new BufferAttribute(new Float32Array(normals), 3));
  geometry.setAttribute('color', new BufferAttribute(new Float32Array(colors), normals.length ? 3 : 4));
  geometry.setIndex(indices);
  geometry.computeBoundingSphere();
  return geometry;
}

export function createKit() {
  const batches = new Map();
  let current;
  function group(name = 'base') {
    if (!batches.has(name)) batches.set(name, { solid: batch(), shade: batch() });
    current = batches.get(name);
  }
  group();

  const cube = new BoxGeometry();
  const stones = new Map();
  const color = new Color();
  const matrix = new Matrix4();
  const normalMatrix = new Matrix3();
  const euler = new Euler();
  const quat = new Quaternion();
  const point = new Vector3();
  const scale = new Vector3();

  function add(g, x, y, z, tint, ry = 0, rz = 0, rx = 0, sx = 1, sy = 1, sz = 1) {
    const data = current.solid;
    const start = data.positions.length / 3;
    const { position, normal, color: sourceTint } = g.attributes;
    if (!normal) g.computeVertexNormals();
    matrix.compose(point.set(x, y, z), quat.setFromEuler(euler.set(rx, ry, rz)), scale.set(sx, sy, sz));
    normalMatrix.getNormalMatrix(matrix);
    color.set(tint);
    for (let i = 0; i < position.count; i++) {
      point.fromBufferAttribute(position, i).applyMatrix4(matrix);
      data.positions.push(point.x, point.y, point.z);
      point.fromBufferAttribute(g.attributes.normal, i).applyNormalMatrix(normalMatrix);
      data.normals.push(point.x, point.y, point.z);
      if (sourceTint) {
        data.colors.push(color.r * sourceTint.getX(i), color.g * sourceTint.getY(i), color.b * sourceTint.getZ(i));
      } else {
        data.colors.push(color.r, color.g, color.b);
      }
    }
    const count = g.index ? g.index.count : position.count;
    for (let i = 0; i < count; i++) data.indices.push(start + (g.index ? g.index.getX(i) : i));
    // Primitive geometries never reach the GPU. Only merged meshes need disposal.
  }

  function box(x, y, z, w, h, d, tint, radius = 0, ry = 0, rz = 0, rx = 0) {
    if (!radius) add(cube, x, y, z, tint, ry, rz, rx, w, h, d);
    else add(new RoundedBoxGeometry(w, h, d, 1, radius), x, y, z, tint, ry, rz, rx);
  }

  function cylinder(x, y, z, rt, rb, h, tint, segments = 12, rz = 0, rx = 0, ry = 0) {
    add(new CylinderGeometry(rt, rb, h, segments), x, y, z, tint, ry, rz, rx);
  }

  function ball(x, y, z, rx, ry, rz, tint, detail = 0) {
    if (!stones.has(detail)) stones.set(detail, new DodecahedronGeometry(1, detail));
    add(stones.get(detail), x, y, z, tint, 0, 0, 0, rx, ry, rz);
  }

  // A feathered ellipse, drawn as a triangle fan in one shared alpha pass.
  function shadow(x, z, rx, rz, opacity = 0.18, y = -0.003, ry = 0) {
    const { positions, colors, indices } = current.shade;
    const center = positions.length / 3;
    positions.push(x, y, z);
    colors.push(0.008, 0.014, 0.026, opacity);
    const cos = Math.cos(ry);
    const sin = Math.sin(ry);
    const segments = 16;
    for (let i = 0; i < segments; i++) {
      const dx = rx * Math.cos(i * Math.PI * 2 / segments);
      const dz = rz * Math.sin(i * Math.PI * 2 / segments);
      positions.push(x + cos * dx + sin * dz, y, z + cos * dz - sin * dx);
      colors.push(0.008, 0.014, 0.026, 0);
      indices.push(center, center + 1 + ((i + 1) % segments), center + 1 + i);
    }
  }

  function finish() {
    const root = new Group();
    const sides = [];
    const solids = new MeshStandardMaterial({ vertexColors: true, roughness: 0.82 });
    const shadows = new MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false });
    for (const [name, { solid, shade }] of batches) {
      const layer = new Group();
      layer.name = name;
      if (solid.indices.length) {
        const mesh = new Mesh(geometryOf(solid), solids);
        mesh.castShadow = name !== 'base';
        mesh.receiveShadow = true;
        layer.add(mesh);
      }
      if (shade.indices.length) layer.add(new Mesh(geometryOf(shade), shadows));
      root.add(layer);
      if (SIDES[name]) sides.push({ layer, axis: SIDES[name] });
    }
    batches.clear();

    return {
      root,
      update(camera) {
        const { x, y, z } = camera.position;
        const threshold = Math.hypot(x, y, z + 0.375) * 0.56;
        for (const { layer, axis } of sides) {
          layer.visible = x * axis[0] + (z + 0.375) * axis[1] < threshold;
        }
      },
      dispose() {
        root.traverse((object) => object.geometry?.dispose());
        solids.dispose();
        shadows.dispose();
      },
    };
  }

  return { group, add, box, cylinder, ball, shadow, finish };
}
