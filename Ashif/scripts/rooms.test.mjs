import test from 'node:test';
import assert from 'node:assert/strict';
import { PerspectiveCamera, Raycaster, Vector3 } from 'three';
import { createRoom as park } from '../src/components/hero/scene/rooms/park.js';
import { createRoom as office } from '../src/components/hero/scene/rooms/office.js';

// No WebGL context is needed to exercise the dioramas and their cutaway logic.
for (const [name, makeRoom] of Object.entries({ park, office })) {
  test(name + ' keeps the fetch field clear', (t) => {
    const room = makeRoom();
    t.after(() => room.dispose());
    const solids = [];
    room.root.updateMatrixWorld(true);
    room.root.traverse((obj) => {
      if (obj.isMesh && !obj.material.transparent) solids.push(obj);
    });
    const ray = new Raycaster(new Vector3(), new Vector3(0, -1, 0));
    // Sample the opening from above. A missing deck or a protruding prop
    // would let a grounded toy disappear or make it look suspended.
    for (let x = -9; x <= 9; x += 3) {
      for (let z = -15; z <= 7; z += 2) {
        ray.ray.origin.set(x / 10, 3, z / 10);
        const [hit] = ray.intersectObjects(solids, false);
        assert.ok(hit && Math.abs(hit.point.y) < 0.015, 'Floor at ' + x / 10 + ', ' + z / 10);
      }
    }
  });

  test(name + ' reveals the back wall again after a full turn', (t) => {
    const room = makeRoom();
    t.after(() => room.dispose());
    const camera = new PerspectiveCamera();
    for (const z of [6, -6, 6]) {
      camera.position.set(0, 3, z);
      room.update(camera);
      assert.equal(room.root.getObjectByName('back').visible, z > 0);
      assert.equal(room.root.getObjectByName('base').visible, true);
    }
  });

  test(name + ' frees shared materials and geometry on exit', () => {
    const room = makeRoom();
    const resources = new Set();
    room.root.traverse((obj) => {
      if (!obj.isMesh) return;
      resources.add(obj.geometry);
      resources.add(obj.material);
    });
    assert.ok(resources.size > 0);
    for (const resource of resources) {
      resource.addEventListener('dispose', () => assert.ok(resources.delete(resource)));
    }
    room.dispose();
    assert.equal(resources.size, 0);
  });
}
