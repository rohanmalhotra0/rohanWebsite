import {
  Color,
  DirectionalLight,
  HemisphereLight,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  PMREMGenerator,
  RingGeometry,
  DoubleSide,
  Scene,
  ShaderMaterial,
  Vector2,
  Vector3,
  Vector4,
} from 'three';

// The floor is never painted: the canvas is transparent and this shader only
// adds ink (grid, registration marks, contact shadows), so the page background shows
// through exactly in both themes.
const FLOOR_VERTEX = /* glsl */ `
varying vec2 vXZ;
void main() {
  vec4 world = modelMatrix * vec4(position, 1.0);
  vXZ = world.xz;
  gl_Position = projectionMatrix * viewMatrix * world;
}`;

const FLOOR_FRAGMENT = /* glsl */ `
uniform float uLab;
uniform bool uRoom;
uniform vec3 uImpact;
uniform vec3 uInk;
uniform vec3 uShade;
uniform vec3 uAccent;
uniform vec4 uAlpha;   // grid, marks, shade, main view (edge fade + reticle)
uniform vec4 uHome;    // x, z, cos(yaw), sin(yaw)
uniform vec4 uField;   // centre x, z, half extents x, z
uniform vec4 uBody;    // x, z, yaw, strength
uniform vec4 uFeet[4]; // x, z, contact, -
uniform vec4 uToy;     // x, z, strength, radius
uniform vec4 uHover;   // x, z, alpha, -
uniform vec2 uView;    // canvas size in px
uniform float uFeedFloor; // floor tone in the robot camera
varying vec2 vXZ;

float grid(vec2 p, float spacing, float halfWidth) {
  vec2 d = abs(fract(p / spacing + 0.5) - 0.5) * spacing;
  vec2 fw = fwidth(p);
  vec2 hw = max(vec2(halfWidth), fw * 0.5);
  vec2 l = (1.0 - smoothstep(hw - fw * 0.5, hw + fw * 0.5, d)) * (halfWidth / hw);
  return max(l.x, l.y);
}

float box(vec2 p, vec2 c, vec2 h) {
  vec2 d = abs(p - c) - h;
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
}

float fill(float d) {
  float fw = fwidth(d);
  return 1.0 - smoothstep(-fw, fw, d);
}

vec4 over(vec4 dst, vec3 color, float a) {
  float outA = a + dst.a * (1.0 - a);
  vec3 rgb = (color * a + dst.rgb * dst.a * (1.0 - a)) / max(outA, 1e-4);
  return vec4(rgb, outA);
}

void main() {
  // Robot camera (main view off): solid floor, wider extent, bolder marks.
  float feed = 1.0 - uAlpha.w;
  float field = box(vXZ, uField.xy, uField.zw);
  // Fade into the page without a hard stage boundary. The gripper sees a
  // larger patch of ground, since it can move up to the edge of the field.
  float fade = mix(1.0 - smoothstep(-0.4, 0.48, field), 1.0 - smoothstep(2.2, 5.0, length(vXZ - uHome.xy)), feed);
  if (uAlpha.w > 0.5) {
    vec2 uv = gl_FragCoord.xy / uView;
    vec2 edge = min(uv, 1.0 - uv) * uView / min(uView.x, uView.y);
    fade *= smoothstep(0.0, 0.18, min(edge.x, edge.y));
    fade *= 1.0 - smoothstep(0.62, 1.55, length(vXZ));
  }

  // Registration crosses on every other ruling of the survey grid.
  vec2 p = mat2(0.966, 0.259, -0.259, 0.966) * vXZ;
  float lines = grid(p, 0.14, 0.00125);
  vec2 mark = mod(p + 0.14, 0.28) - 0.14;
  float crosshair = fill(min(box(mark, vec2(0.), vec2(.014, .002)), box(mark, vec2(0.), vec2(.002, .018))));

  // The wide key casts a very soft shadow, with tighter occlusion under
  // each foot. No blurred render target or screen-space pass is needed.
  float c = cos(uBody.z);
  float s = sin(uBody.z);
  vec2 b = vXZ - uBody.xy - vec2(0.045, -0.04);
  vec2 local = vec2(b.x * c - b.y * s, b.x * s + b.y * c);
  vec2 d = local / vec2(0.31, 0.48);
  float body = exp(-dot(d, d)) * uBody.w;
  float feet = 0.0;
  for (int i = 0; i < 4; i++) {
    vec2 offset = vXZ - uFeet[i].xy;
    float q = dot(offset, offset);
    float foot = exp(-q * 1020.0) + exp(-q * 125.0) * 0.29;
    feet = max(feet, foot * uFeet[i].z);
  }
  vec2 toyOffset = (vXZ - uToy.xy) / uToy.w;
  float toy = exp(-dot(toyOffset, toyOffset)) * uToy.z;
  float shade = clamp(body + feet + toy * 0.64, 0.0, 1.0);

  float ring = abs(length(vXZ - uHover.xy) - 0.085);
  float hover = fill(ring - 0.004) * uHover.z;

  vec4 col = vec4(uInk, uFeedFloor * fade * feed);
  fade *= 1.0 - uLab * uAlpha.w;
  col = over(col, uInk, lines * fade * uAlpha.x * (1.0 + feed * 2.5));
  col = over(col, uInk, crosshair * fade * min(uAlpha.y * (1.0 + feed * 3.5), 1.0));
  if (uRoom) {
    col = vec4(0.0);
  } else if (uLab > 0.0 && feed < 0.5) {
    // A physical scale grid runs past the play field and fades at the
    // horizon. Major divisions and a graduated datum around home.
    float range = length(vXZ - uHome.xy);
    float labFade = (1.0 - smoothstep(0.7, 4.8, range)) * uLab;
    labFade *= smoothstep(0.0, 0.20, gl_FragCoord.y / uView.y);
    float major = grid(p, 0.56, 0.0018);

    float circle = abs(range - 0.685);
    float rim = fill(circle - 0.0012);
    float halo = exp(-circle * 35.0);
    float marks = step(0.91, cos(atan(vXZ.y, vXZ.x) * 72.0)) * fill(abs(range - 0.665) - 0.009);
    vec3 blue = vec3(0.043, 0.255, 1.0);
    col = over(col, blue, exp(-range * 1.4) * 0.26 * uLab);
    col = over(col, blue, (lines * 0.20 + major * 0.28) * labFade);
    col = over(col, vec3(0.12, 0.54, 1.0), (rim * 0.47 + marks * 0.5 + halo * 0.095) * labFade);
  }

  // The expanding wave starts when the toy first touches down, regardless
  // of how far it travelled. No animation runs while the stage is idle.
  if (uImpact.z >= 0.0 && feed < 0.5) {
    float t = uImpact.z;
    float d = abs(length(vXZ - uImpact.xy) - (1.0 - (1.0 - t) * (1.0 - t)) * mix(0.32, 0.65, uLab));
    float wave = fill(d - 0.0035) + 0.33 * exp(-d * 46.0);
    float strength = wave * (1.0 - t) * mix(0.46, 0.8, uLab);
    col = over(col, mix(uAccent, vec3(0.1, 0.65, 1.), uLab), min(strength, 1.0));
  }
  col = over(col, uShade, shade * uAlpha.z);
  col = over(col, uAccent, hover * uAlpha.w);
  gl_FragColor = col;
  #include <colorspace_fragment>
}`;

// Per-theme lighting. Dark mode leans on the rim light to keep the graphite
// silhouette readable against the page.
const LIGHTING = {
  light: { hemi: 0.8, key: 2.1, rim: 1.2, env: 0.9, grid: 0.12, mark: 0.32, shade: 0.68, feed: 0.52 },
  dark: { hemi: 0.55, key: 1.6, rim: 2.1, env: 0.82, grid: 0.105, mark: 0.38, shade: 0.96, feed: 0.2 },
};

// A few large softboxes make continuous highlights across curved housings
// and brushed aluminium. Bake them once into a low-resolution reflection map.
function softboxes() {
  const studio = new Scene();
  studio.background = new Color(0x25314a);
  const card = new PlaneGeometry();
  function panel(position, w, h, intensity, tint = 0xffffff) {
    const material = new MeshBasicMaterial({ color: tint, toneMapped: false });
    material.color.multiplyScalar(intensity);
    const plane = new Mesh(card, material);
    plane.position.set(...position);
    plane.scale.set(w, h, 1);
    plane.lookAt(0, 0, 0);
    studio.add(plane);
  }
  panel([-3, 4, 2], 4.5, 3.4, 14);
  panel([3, 2, -2], 5.5, 0.8, 11, 0xdae5ff);
  panel([4, 1, 2], 1.4, 4, 5);
  panel([-1, 0.7, -4], 5, 1.6, 3.5, 0x809fff);
  panel([0, -4, 0], 10, 10, 0.6, 0xd0dfff);
  return studio;
}

export function createStage(renderer, scene, { mobile, home, field }) {
  let envTarget = null;

  const hemi = new HemisphereLight(0xffffff, 0x808080, 1);
  const key = new DirectionalLight(0xfffdf9, 2.6);
  key.position.set(-2.4, 4.6, 3.1);
  key.castShadow = true;
  const size = mobile ? 768 : 1024;
  key.shadow.mapSize.set(size, size);
  Object.assign(key.shadow.camera, { left: -2.4, right: 2.4, top: 2.4, bottom: -2.4, near: 1, far: 12 });
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.012;
  key.shadow.radius = mobile ? 2 : 2.8;
  key.shadow.camera.layers.enable(1);
  const rim = new DirectionalLight(0xcedfff, 1);
  rim.position.set(2.6, 2.4, -3.2);
  scene.add(hemi, key, key.target, rim);

  const plane = new PlaneGeometry(12, 12);
  plane.rotateX(-Math.PI / 2);

  const scan = new Mesh(
    new RingGeometry(0.573, 0.577, 96),
    new MeshBasicMaterial({ color: 0x65dcff, transparent: true, side: DoubleSide, toneMapped: false, depthWrite: false })
  );
  scan.rotation.x = -Math.PI / 2;
  scan.visible = false;
  scan.material.forceSinglePass = true;
  scan.renderOrder = 2;
  scan.layers.set(1);
  scene.add(scan);

  const uniforms = {
    uLab: { value: 0 },
    uRoom: { value: false },
    uImpact: { value: new Vector3(0, 0, -1) },
    uInk: { value: new Color() },
    uShade: { value: new Color() },
    uAccent: { value: new Color() },
    uAlpha: { value: new Vector4(0.6, 0.5, 0.25, 1) },
    uHome: { value: new Vector4(home.x, home.z, Math.cos(home.yaw), Math.sin(home.yaw)) },
    uField: {
      value: new Vector4(
        (field.minX + field.maxX) / 2,
        (field.minZ + field.maxZ) / 2,
        (field.maxX - field.minX) / 2,
        (field.maxZ - field.minZ) / 2
      ),
    },
    uBody: { value: new Vector4() },
    uFeet: { value: [new Vector4(), new Vector4(), new Vector4(), new Vector4()] },
    uToy: { value: new Vector4() },
    uHover: { value: new Vector4() },
    uView: { value: new Vector2(1, 1) },
    uFeedFloor: { value: 0.5 },
  };
  const floor = new Mesh(
    plane,
    new ShaderMaterial({
      uniforms,
      vertexShader: FLOOR_VERTEX,
      fragmentShader: FLOOR_FRAGMENT,
      transparent: true,
      depthWrite: false,
      toneMapped: false,
    })
  );
  floor.renderOrder = 1;
  scene.add(floor);

  return {
    uniforms,

    /** Soft studio reflections, baked once (a separate boot step: it compiles and renders). */
    bakeEnvironment() {
      if (envTarget) return;
      const pmrem = new PMREMGenerator(renderer);
      const studio = softboxes();
      envTarget = pmrem.fromScene(studio, 0, 0.1, 20, { size: mobile ? 64 : 128 });
      scene.environment = envTarget.texture;
      studio.children[0].geometry.dispose();
      for (const panel of studio.children) panel.material.dispose();
      pmrem.dispose();
    },

    /** Smaller shadow maps for slower devices (no shader recompiles). */
    setShadowSize(px) {
      if (key.shadow.mapSize.x === px) return;
      key.shadow.mapSize.set(px, px);
      key.shadow.map?.dispose();
      key.shadow.map = null;
    },

    setPalette(palette, environment) {
      const room = environment !== 'lab';
      const L = room ? LIGHTING.light : LIGHTING[palette.theme];
      uniforms.uRoom.value = room;
      const span = room ? 3.6 : 2.4;
      const shadow = key.shadow.camera;
      Object.assign(shadow, { left: -span, right: span, top: span, bottom: -span });
      shadow.updateProjectionMatrix();
      hemi.color.set(0xffffff);
      hemi.groundColor.set(room ? 0xd1dcff : palette.bg);
      hemi.intensity = L.hemi;
      key.intensity = L.key;
      rim.intensity = L.rim;
      scene.environmentIntensity = L.env;
      uniforms.uInk.value.set(palette.fg);
      uniforms.uShade.value.set(palette.theme === 'dark' ? 0x000000 : 0x06122b);
      uniforms.uAccent.value.set(palette.accent);
      uniforms.uAlpha.value.set(L.grid, L.mark, L.shade, uniforms.uAlpha.value.w);
      uniforms.uFeedFloor.value = L.feed;
    },

    impact(x, z) {
      uniforms.uImpact.value.set(x, z, 0);
    },

    updateLab(dt, blend, scanHeight, progress, robot) {
      uniforms.uLab.value = blend;
      const pulse = uniforms.uImpact.value;
      if (pulse.z >= 0) {
        pulse.z += dt / 0.85;
        if (pulse.z > 1) pulse.z = -1;
      }
      scan.visible = scanHeight > 0;
      if (scan.visible) {
        scan.position.set(robot.x, scanHeight, robot.z);
        scan.material.opacity = 0.72 * Math.min(1, progress * 10, (1 - progress) * 6);
      }
    },

    /** Feed the contact-shadow uniforms from the robot, feet and toy. */
    update(ctl, toyPos, toyStrength, hover) {
      const s = ctl.state;
      uniforms.uBody.value.set(s.x, s.z, s.yaw, 0.48 + 0.18 * s.crouch);
      ctl.feet.forEach((f, i) => uniforms.uFeet.value[i].set(f.pos.x, f.pos.z, Math.max(0, 1 - f.lift * 0.85 - f.tap * 14), 0));
      uniforms.uToy.value.set(toyPos.x, toyPos.z, toyStrength, 0.05 + (1 - toyStrength) * 0.05);
      uniforms.uHover.value.copy(hover);
    },

    /** Canvas size in px, and main view (edge fade, reticle) or robot camera. */
    setView(width, height, main) {
      uniforms.uView.value.set(width, height);
      uniforms.uAlpha.value.w = main ? 1 : 0;
    },

    dispose() {
      envTarget?.dispose();
      scan.geometry.dispose();
      scan.material.dispose();
      plane.dispose();
      floor.material.dispose();
    },
  };
}
