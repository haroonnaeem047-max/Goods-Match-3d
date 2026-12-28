import * as THREE from '../lib/three.module.js';
import { CONFIG } from '../config.js';

// All goods are built from simple shared shapes (no downloads, loads instantly,
// works offline). Geometries are shared between every object to save memory.

const cache = {};
const geo = (key, make) => (cache[key] ||= make());
const sphere = () => geo('sphere', () => new THREE.SphereGeometry(1, 18, 12));
const cyl = () => geo('cyl', () => new THREE.CylinderGeometry(1, 1, 1, 18));
const cone = () => geo('cone', () => new THREE.ConeGeometry(1, 1, 18));
const box = () => geo('box', () => new THREE.BoxGeometry(1, 1, 1));
const torus = (R, r) => geo(`t${R}_${r}`, () => new THREE.TorusGeometry(R, r, 10, 24));
const frustum = (rt, rb, h) => geo(`f${rt}_${rb}_${h}`, () => new THREE.CylinderGeometry(rt, rb, h, 18));

const mat = (color, roughness = 0.45, metalness = 0) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness });

function part(geometry, material, { p = [0, 0, 0], s = [1, 1, 1], r = [0, 0, 0] } = {}) {
  const m = new THREE.Mesh(geometry, material);
  m.position.set(...p);
  m.scale.set(...s);
  m.rotation.set(...r);
  m.castShadow = false;   // goods don't cast/receive shadows (big speed-up with many goods on the belt)
  m.receiveShadow = false;
  return m;
}

// ---------- Item builders (each returns a THREE.Group) ----------

function apple() {
  const g = new THREE.Group();
  g.add(part(sphere(), mat(0xe53935, 0.3), { s: [0.5, 0.46, 0.5] }));
  g.add(part(sphere(), mat(0xd32f2f, 0.3), { p: [0.1, 0, 0.05], s: [0.42, 0.44, 0.42] }));
  g.add(part(cyl(), mat(0x6d4c41, 0.8), { p: [0, 0.3, 0], s: [0.04, 0.2, 0.04], r: [0, 0, 0.2] }));
  g.add(part(sphere(), mat(0x2e9e3a, 0.5), { p: [0.14, 0.4, 0], s: [0.2, 0.035, 0.1], r: [0, 0, 0.4] }));
  g.add(part(sphere(), mat(0xff8a80, 0.2), { p: [-0.16, 0.12, 0.3], s: [0.07, 0.05, 0.04] }));
  g.rotation.x = 0.95;
  return g;
}

function orange() {
  const g = new THREE.Group();
  g.add(part(sphere(), mat(0xff9800, 0.55), { s: [0.5, 0.48, 0.5] }));
  g.add(part(sphere(), mat(0x558b2f, 0.6), { p: [0, 0.47, 0], s: [0.06, 0.03, 0.06] }));
  g.add(part(sphere(), mat(0x66bb6a, 0.6), { p: [0.08, 0.46, 0], s: [0.12, 0.02, 0.06], r: [0, 0, 0.2] }));
  g.rotation.x = 0.5;
  return g;
}

function lemon() {
  const g = new THREE.Group();
  g.add(part(sphere(), mat(0xffee33, 0.45), { s: [0.55, 0.4, 0.4] }));
  g.add(part(sphere(), mat(0xffee33, 0.45), { p: [0.52, 0, 0], s: [0.1, 0.1, 0.1] }));
  g.add(part(sphere(), mat(0xffee33, 0.45), { p: [-0.52, 0, 0], s: [0.1, 0.1, 0.1] }));
  g.add(part(sphere(), mat(0x66bb6a, 0.6), { p: [0.2, 0.36, 0], s: [0.14, 0.02, 0.07], r: [0, 0, 0.1] }));
  return g;
}

function carrot() {
  const g = new THREE.Group();
  g.add(part(cone(), mat(0xff7a1a, 0.55), { s: [0.2, 0.9, 0.2], r: [0, 0, -Math.PI / 2] }));
  for (const [a, y] of [[0.5, 0.06], [0, 0], [-0.5, -0.06]]) {
    g.add(part(cone(), mat(0x43a047, 0.6), { p: [-0.55, y, 0], s: [0.06, 0.3, 0.06], r: [0, 0, Math.PI / 2 + a * 0.3] }));
  }
  g.add(part(torus(0.16, 0.012), mat(0xe65100, 0.6), { p: [-0.12, 0, 0], r: [0, Math.PI / 2, 0] }));
  g.rotation.z = 0.5;
  return g;
}

function can() {
  const g = new THREE.Group();
  g.add(part(cyl(), mat(0xe53935, 0.3, 0.35), { s: [0.3, 0.38, 0.3] }));
  g.add(part(cyl(), mat(0xffffff, 0.35, 0.1), { s: [0.305, 0.1, 0.305] }));
  g.add(part(cyl(), mat(0xcfd8dc, 0.25, 0.9), { p: [0, 0.4, 0], s: [0.27, 0.025, 0.27] }));
  g.add(part(cyl(), mat(0xcfd8dc, 0.25, 0.9), { p: [0, -0.4, 0], s: [0.27, 0.025, 0.27] }));
  g.add(part(torus(0.09, 0.015), mat(0xb0bec5, 0.3, 0.9), { p: [0, 0.42, 0.04], r: [Math.PI / 2, 0, 0] }));
  g.rotation.z = Math.PI / 2;
  g.rotation.x = 0.2;
  return g;
}

function carton() {
  const g = new THREE.Group();
  g.add(part(box(), mat(0xffffff, 0.5), { s: [0.5, 0.62, 0.5] }));
  g.add(part(box(), mat(0x42a5f5, 0.5), { s: [0.505, 0.22, 0.505], p: [0, -0.08, 0] }));
  g.add(part(box(), mat(0xffffff, 0.5), { p: [0, 0.4, 0], s: [0.5, 0.18, 0.3], r: [0.0, 0, 0] }));
  g.add(part(box(), mat(0xe3f2fd, 0.5), { p: [0, 0.54, 0], s: [0.5, 0.1, 0.1] }));
  g.rotation.x = 0.7;
  g.rotation.z = 0.2;
  return g;
}

function gift() {
  const g = new THREE.Group();
  const body = mat(0xab47bc, 0.4);
  const ribbon = mat(0xffd54f, 0.35);
  g.add(part(box(), body, { s: [0.8, 0.62, 0.8] }));
  g.add(part(box(), body, { p: [0, 0.34, 0], s: [0.86, 0.16, 0.86] }));
  g.add(part(box(), ribbon, { p: [0, 0.05, 0], s: [0.83, 0.66, 0.14] }));
  g.add(part(box(), ribbon, { p: [0, 0.05, 0], s: [0.14, 0.66, 0.83] }));
  g.add(part(box(), ribbon, { p: [0, 0.35, 0], s: [0.9, 0.17, 0.14] }));
  g.add(part(box(), ribbon, { p: [0, 0.35, 0], s: [0.14, 0.17, 0.9] }));
  g.add(part(torus(0.13, 0.05), ribbon, { p: [0.14, 0.5, 0], r: [0, 0, 1.2] }));
  g.add(part(torus(0.13, 0.05), ribbon, { p: [-0.14, 0.5, 0], r: [0, 0, -1.2] }));
  g.rotation.x = 0.4;
  return g;
}

function donut() {
  const g = new THREE.Group();
  g.add(part(torus(0.32, 0.16), mat(0xc68642, 0.7), { r: [Math.PI / 2, 0, 0] }));
  g.add(part(torus(0.32, 0.14), mat(0xf06292, 0.35), { p: [0, 0.05, 0], s: [1, 1, 0.8], r: [Math.PI / 2, 0, 0] }));
  const colors = [0xffffff, 0xffeb3b, 0x4dd0e1, 0x81c784];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + (i % 3) * 0.1;
    const rr = 0.32 + Math.sin(i * 2.1) * 0.06;
    g.add(part(box(), mat(colors[i % 4], 0.5), { p: [Math.cos(a) * rr, 0.17, Math.sin(a) * rr], s: [0.1, 0.03, 0.03], r: [0, -a + i, 0] }));
  }
  g.rotation.x = 0.6;
  return g;
}

function cupcake() {
  const g = new THREE.Group();
  g.add(part(frustum(0.32, 0.22, 0.34), mat(0xf06292, 0.6), { p: [0, -0.1, 0] }));
  g.add(part(sphere(), mat(0xfff3e0, 0.5), { p: [0, 0.14, 0], s: [0.35, 0.24, 0.35] }));
  g.add(part(sphere(), mat(0xffd1dc, 0.5), { p: [0, 0.3, 0], s: [0.24, 0.17, 0.24] }));
  g.add(part(sphere(), mat(0xe53935, 0.25), { p: [0, 0.46, 0], s: [0.08, 0.08, 0.08] }));
  g.rotation.x = 0.6;
  return g;
}

function duck() {
  const g = new THREE.Group();
  const y = mat(0xffd835, 0.4);
  g.add(part(sphere(), y, { s: [0.4, 0.3, 0.32] }));
  g.add(part(sphere(), y, { p: [0.24, 0.3, 0], s: [0.2, 0.2, 0.2] }));
  g.add(part(cone(), mat(0xff7043, 0.5), { p: [-0.38, 0.1, 0], s: [0.1, 0.18, 0.1], r: [0, 0, Math.PI / 2] }));
  g.add(part(cone(), mat(0xff7043, 0.5), { p: [0.46, 0.28, 0], s: [0.07, 0.16, 0.09], r: [0, 0, -Math.PI / 2] }));
  g.add(part(sphere(), mat(0x111111, 0.2), { p: [0.34, 0.38, 0.1], s: [0.035, 0.035, 0.035] }));
  g.add(part(sphere(), mat(0x111111, 0.2), { p: [0.34, 0.38, -0.1], s: [0.035, 0.035, 0.035] }));
  g.add(part(sphere(), mat(0xffc107, 0.4), { p: [-0.02, 0.05, 0.28], s: [0.18, 0.1, 0.05], r: [0, 0, 0.3] }));
  g.add(part(sphere(), mat(0xffc107, 0.4), { p: [-0.02, 0.05, -0.28], s: [0.18, 0.1, 0.05], r: [0, 0, 0.3] }));
  g.rotation.x = 0.3;
  return g;
}

function mug() {
  const g = new THREE.Group();
  g.add(part(frustum(0.3, 0.26, 0.5), mat(0x26a69a, 0.3), { }));
  g.add(part(cyl(), mat(0x5d3a1a, 0.3), { p: [0, 0.2, 0], s: [0.265, 0.03, 0.265] }));
  g.add(part(torus(0.15, 0.045), mat(0x26a69a, 0.3), { p: [0.35, 0, 0] }));
  g.rotation.x = 0.6;
  return g;
}

function sneaker() {
  const g = new THREE.Group();
  g.add(part(box(), mat(0xffffff, 0.6), { p: [0, -0.1, 0], s: [0.95, 0.12, 0.4] }));
  g.add(part(sphere(), mat(0xe53935, 0.5), { p: [-0.2, 0.02, 0], s: [0.3, 0.2, 0.19] }));
  g.add(part(sphere(), mat(0xffffff, 0.5), { p: [0.22, -0.02, 0], s: [0.28, 0.13, 0.19] }));
  g.add(part(sphere(), mat(0xe53935, 0.5), { p: [0.02, 0.04, 0], s: [0.25, 0.17, 0.17] }));
  g.add(part(box(), mat(0x263238, 0.5), { p: [-0.05, -0.02, 0.185], s: [0.5, 0.05, 0.02] }));
  g.add(part(box(), mat(0x263238, 0.5), { p: [-0.05, -0.02, -0.185], s: [0.5, 0.05, 0.02] }));
  for (let i = 0; i < 3; i++) {
    g.add(part(box(), mat(0xffffff, 0.5), { p: [0.04 + i * 0.1, 0.17 - i * 0.02, 0], s: [0.03, 0.025, 0.2] }));
  }
  g.rotation.x = 0.7;
  return g;
}

function bottle() {
  const g = new THREE.Group();
  g.add(part(cyl(), mat(0xff9800, 0.2), { s: [0.22, 0.32, 0.22] }));
  g.add(part(cyl(), mat(0xffffff, 0.4), { s: [0.225, 0.11, 0.225] }));
  g.add(part(frustum(0.1, 0.22, 0.2), mat(0xff9800, 0.2), { p: [0, 0.4, 0] }));
  g.add(part(cyl(), mat(0xd32f2f, 0.4), { p: [0, 0.54, 0], s: [0.11, 0.05, 0.11] }));
  g.rotation.z = Math.PI / 2;
  g.rotation.x = 0.25;
  return g;
}

function strawberry() {
  const g = new THREE.Group();
  g.add(part(sphere(), mat(0xe53935, 0.35), { s: [0.3, 0.38, 0.3] }));
  g.add(part(sphere(), mat(0xe53935, 0.35), { p: [0, -0.18, 0], s: [0.18, 0.2, 0.18] }));
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    g.add(part(sphere(), mat(0x43a047, 0.55), { p: [Math.cos(a) * 0.1, 0.36, Math.sin(a) * 0.1], s: [0.12, 0.03, 0.05], r: [0, -a, 0.3] }));
  }
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4;
    const yy = 0.25 - (i % 5) * 0.13;
    const rr = 0.29 * Math.sqrt(Math.max(0.1, 1 - (yy / 0.38) ** 2)) + 0.005;
    g.add(part(sphere(), mat(0xfff59d, 0.5), { p: [Math.cos(a) * rr, yy, Math.sin(a) * rr], s: [0.02, 0.03, 0.02] }));
  }
  g.rotation.x = 0.8;
  return g;
}

function iceCream() {
  const g = new THREE.Group();
  g.add(part(cone(), mat(0xe0a96d, 0.7), { p: [0, -0.1, 0], s: [0.26, 0.6, 0.26], r: [Math.PI, 0, 0] }));
  g.add(part(sphere(), mat(0xf8bbd0, 0.45), { p: [0, 0.28, 0], s: [0.3, 0.28, 0.3] }));
  g.add(part(sphere(), mat(0x8d6e63, 0.45), { p: [0, 0.55, 0], s: [0.24, 0.22, 0.24] }));
  g.add(part(sphere(), mat(0xe53935, 0.25), { p: [0, 0.78, 0], s: [0.06, 0.06, 0.06] }));
  g.rotation.z = 0.9;
  g.rotation.x = 0.3;
  return g;
}


// ================= Extra goods (sold in packs) =================
const hemi = () => geo('hemi', () => new THREE.SphereGeometry(1, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2));
const halfCyl = () => geo('halfcyl', () => new THREE.CylinderGeometry(1, 1, 1, 32, 1, false, -Math.PI / 2, Math.PI));
const prism3 = () => geo('prism3', () => new THREE.CylinderGeometry(1, 1, 1, 3));
const extra = (key, shape, depth) => geo(key, () => {
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 3, curveSegments: 20 });
  g.center();
  return g;
});
const add = (g, ...parts) => { for (const x of parts) g.add(x); return g; };
const P = (geometry, color, o, rough = 0.45, metal = 0) => part(geometry, mat(color, rough, metal), o);

function banana() {
  const g = new THREE.Group();
  for (let t = -3; t <= 3; t++) {
    const a = t * 0.26;
    g.add(P(sphere(), 0xffe135, { p: [Math.sin(a) * 0.62, 0.62 - Math.cos(a) * 0.62, 0], s: [0.2, 0.15, 0.15], r: [0, 0, -a] }, 0.4));
  }
  g.add(P(cyl(), 0x6d4c41, { p: [-0.5, 0.2, 0], s: [0.05, 0.1, 0.05], r: [0, 0, 0.9] }, 0.8));
  g.add(P(sphere(), 0x4e342e, { p: [0.51, 0.2, 0], s: [0.05, 0.05, 0.05] }, 0.8));
  g.rotation.z = -0.2;
  return g;
}
function watermelon() {
  const g = new THREE.Group();
  const r = [Math.PI / 2, 0, 0];
  g.add(P(halfCyl(), 0x2e7d32, { s: [0.62, 0.22, 0.62], r }));
  g.add(P(halfCyl(), 0xe8f5e9, { s: [0.55, 0.23, 0.55], r }, 0.6));
  g.add(P(halfCyl(), 0xf0394b, { s: [0.5, 0.24, 0.5], r }, 0.35));
  for (const [x, y] of [[-0.25, -0.15], [0, -0.3], [0.25, -0.15], [-0.1, -0.12], [0.12, -0.22]]) g.add(P(sphere(), 0x1b1b1b, { p: [x, y, 0.125], s: [0.03, 0.05, 0.015] }));
  g.rotation.x = 0.35;
  return g;
}
function grapes() {
  const g = new THREE.Group();
  const rows = [[0, 0.3, 0.14], [-0.14, 0.14, 0.14], [0.14, 0.14, 0.14], [-0.26, -0.02, 0.14], [0, -0.02, 0.14], [0.26, -0.02, 0.14], [-0.14, -0.18, 0.14], [0.14, -0.18, 0.14], [0, -0.34, 0.14]];
  rows.forEach(([x, y, z], i) => g.add(P(sphere(), i % 2 ? 0x7b3fb0 : 0x6a2c9e, { p: [x, y, z * (i % 3 - 1) * 0.6], s: [0.15, 0.15, 0.15] }, 0.25)));
  g.add(P(cyl(), 0x6d4c41, { p: [0, 0.5, 0], s: [0.035, 0.12, 0.035] }, 0.8));
  g.add(P(sphere(), 0x43a047, { p: [0.12, 0.5, 0], s: [0.16, 0.03, 0.09], r: [0, 0, 0.3] }, 0.6));
  return g;
}
function cherries() {
  const g = new THREE.Group();
  for (const sx of [-1, 1]) {
    g.add(P(sphere(), 0xc2185b, { p: [sx * 0.25, -0.2, 0], s: [0.24, 0.24, 0.24] }, 0.2));
    g.add(P(cyl(), 0x558b2f, { p: [sx * 0.14, 0.2, 0], s: [0.022, 0.42, 0.022], r: [0, 0, -sx * 0.3] }, 0.7));
  }
  g.add(P(sphere(), 0x43a047, { p: [0.12, 0.42, 0], s: [0.16, 0.03, 0.09], r: [0, 0, 0.3] }, 0.6));
  return g;
}
function pineapple() {
  const g = new THREE.Group();
  g.add(P(sphere(), 0xf5a623, { p: [0, -0.1, 0], s: [0.38, 0.5, 0.38] }, 0.55));
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    g.add(P(cone(), 0x2e9e3a, { p: [Math.cos(a) * 0.09, 0.55, Math.sin(a) * 0.09], s: [0.07, 0.4, 0.07], r: [Math.sin(a) * 0.3, 0, -Math.cos(a) * 0.3] }, 0.6));
  }
  for (let i = 0; i < 10; i++) {
    const a = i * 2.4;
    g.add(P(sphere(), 0xb36b00, { p: [Math.cos(a) * 0.37, -0.45 + (i % 5) * 0.2, Math.sin(a) * 0.37], s: [0.06, 0.06, 0.06] }, 0.7));
  }
  return g;
}
function tomato() {
  const g = new THREE.Group();
  g.add(P(sphere(), 0xe53a2e, { s: [0.5, 0.42, 0.5] }, 0.25));
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    g.add(P(sphere(), 0x43a047, { p: [Math.cos(a) * 0.12, 0.41, Math.sin(a) * 0.12], s: [0.14, 0.03, 0.05], r: [0, -a, 0] }, 0.6));
  }
  g.add(P(cyl(), 0x558b2f, { p: [0, 0.46, 0], s: [0.03, 0.06, 0.03] }, 0.7));
  g.rotation.x = 0.7;
  return g;
}
function eggplant() {
  const g = new THREE.Group();
  g.add(P(sphere(), 0x5b2a86, { p: [0, -0.18, 0], s: [0.34, 0.4, 0.34] }, 0.25));
  g.add(P(sphere(), 0x5b2a86, { p: [0, 0.22, 0], s: [0.24, 0.3, 0.24] }, 0.25));
  g.add(P(cone(), 0x43a047, { p: [0, 0.5, 0], s: [0.22, 0.12, 0.22], r: [Math.PI, 0, 0] }, 0.6));
  g.add(P(cyl(), 0x558b2f, { p: [0, 0.62, 0], s: [0.035, 0.12, 0.035] }, 0.7));
  g.rotation.z = 0.7;
  return g;
}
function corn() {
  const g = new THREE.Group();
  g.add(P(sphere(), 0xffd23a, { s: [0.26, 0.62, 0.26] }, 0.4));
  for (let r = 0; r < 6; r++) for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + (r % 2) * 0.5;
    g.add(P(sphere(), 0xf5b800, { p: [Math.cos(a) * 0.255 * Math.sqrt(1 - ((r - 2.5) * 0.22) ** 2), (r - 2.5) * 0.22, Math.sin(a) * 0.255], s: [0.05, 0.05, 0.05] }, 0.4));
  }
  for (const sx of [-1, 1]) g.add(P(sphere(), 0x66bb6a, { p: [sx * 0.12, -0.55, 0], s: [0.14, 0.45, 0.05], r: [0, 0, sx * 0.25] }, 0.6));
  g.rotation.z = 0.8;
  return g;
}
function pizza() {
  const g = new THREE.Group();
  g.add(P(prism3(), 0xffc233, { s: [0.7, 0.1, 0.7] }, 0.5));
  g.add(P(cyl(), 0xd9893a, { p: [0, 0.01, -0.35], s: [0.07, 0.62, 0.07], r: [0, 0, Math.PI / 2] }, 0.6));
  for (const [x, z] of [[0, 0.15], [-0.14, -0.12], [0.16, -0.1]]) g.add(P(cyl(), 0xc62828, { p: [x, 0.07, z], s: [0.09, 0.03, 0.09] }, 0.5));
  g.add(P(sphere(), 0x388e3c, { p: [0.04, 0.07, -0.2], s: [0.04, 0.02, 0.04] }));
  g.rotation.x = 0.8;
  return g;
}
function burger() {
  const g = new THREE.Group();
  g.add(P(frustum(0.5, 0.45, 0.16), 0xe0a050, { p: [0, -0.3, 0] }, 0.6));
  g.add(P(cyl(), 0x5d3a1a, { p: [0, -0.15, 0], s: [0.5, 0.11, 0.5] }, 0.7));
  g.add(P(cyl(), 0x66bb6a, { p: [0, -0.04, 0], s: [0.56, 0.05, 0.56] }, 0.6));
  g.add(P(box(), 0xffc107, { p: [0, 0.03, 0], s: [0.6, 0.04, 0.6], r: [0, 0.78, 0] }, 0.5));
  g.add(P(hemi(), 0xe0a050, { p: [0, 0.05, 0], s: [0.52, 0.4, 0.52] }, 0.5));
  for (const [x, z] of [[0, 0.25], [-0.2, 0.1], [0.2, 0.1], [0, 0.05]]) g.add(P(sphere(), 0xfff3d6, { p: [x, 0.35 - Math.abs(x) * 0.5, z], s: [0.04, 0.02, 0.025] }));
  g.rotation.x = 0.5;
  return g;
}
function fries() {
  const g = new THREE.Group();
  for (const [x, z, h, r] of [[-0.18, 0, 0.55, -0.1], [-0.06, 0.05, 0.62, 0.05], [0.06, -0.04, 0.58, -0.05], [0.18, 0.02, 0.5, 0.12], [0, 0.1, 0.52, 0], [-0.12, -0.08, 0.5, 0.08]]) {
    g.add(P(box(), 0xffd54a, { p: [x, 0.16 + h / 2 - 0.1, z], s: [0.09, h, 0.09], r: [r, 0, r] }, 0.5));
  }
  g.add(P(frustum(0.3, 0.22, 0.5), 0xd32f2f, { p: [0, -0.05, 0] }, 0.5));
  g.add(P(frustum(0.31, 0.29, 0.12), 0xffffff, { p: [0, 0.0, 0] }, 0.5));
  g.rotation.x = 0.3;
  return g;
}
function hotdog() {
  const g = new THREE.Group();
  g.add(P(sphere(), 0xe0a050, { p: [0, -0.04, 0], s: [0.75, 0.2, 0.3] }, 0.6));
  g.add(P(sphere(), 0xb5503a, { p: [0, 0.07, 0], s: [0.8, 0.12, 0.12] }, 0.4));
  g.add(P(sphere(), 0xb5503a, { p: [0.72, 0.07, 0], s: [0.1, 0.1, 0.1] }, 0.4));
  g.add(P(sphere(), 0xb5503a, { p: [-0.72, 0.07, 0], s: [0.1, 0.1, 0.1] }, 0.4));
  for (let i = -3; i <= 3; i++) g.add(P(sphere(), 0xffd600, { p: [i * 0.18, 0.2, 0], s: [0.07, 0.04, 0.07] }, 0.4));
  g.add(P(sphere(), 0xe0a050, { p: [0, 0.12, 0.16], s: [0.75, 0.12, 0.1], r: [0.3, 0, 0] }, 0.6));
  g.rotation.x = 0.7;
  return g;
}
function cookie() {
  const g = new THREE.Group();
  g.add(P(cyl(), 0xd9a05b, { s: [0.55, 0.1, 0.55] }, 0.7));
  g.add(P(torus(0.55, 0.05), 0xc58a45, { p: [0, 0.0, 0], r: [Math.PI / 2, 0, 0] }, 0.7));
  for (const [x, z] of [[0.15, 0.1], [-0.2, 0.2], [0.05, -0.25], [-0.25, -0.1], [0.3, -0.12], [0, 0.35], [-0.05, 0]]) g.add(P(sphere(), 0x4e2a14, { p: [x, 0.07, z], s: [0.07, 0.04, 0.07] }, 0.5));
  g.rotation.x = 0.9;
  return g;
}
function chocolate() {
  const g = new THREE.Group();
  g.add(P(box(), 0x5d3022, { s: [0.5, 0.08, 0.75] }, 0.4));
  for (let x = -1; x <= 1; x += 1) for (let z = -2; z <= 2; z += 1) g.add(P(box(), 0x74402e, { p: [x * 0.15, 0.05, z * 0.14], s: [0.12, 0.03, 0.11] }, 0.35));
  g.add(P(box(), 0xe53935, { p: [0, 0.0, 0.3], s: [0.52, 0.1, 0.22] }, 0.5));
  g.add(P(box(), 0xffd54a, { p: [0, 0.055, 0.3], s: [0.2, 0.01, 0.1] }, 0.5));
  g.rotation.x = 0.8;
  return g;
}
function lollipop() {
  const g = new THREE.Group();
  g.add(P(cyl(), 0xffffff, { p: [0, -0.35, 0], s: [0.03, 0.6, 0.03] }, 0.6));
  g.add(P(cyl(), 0xff4f9a, { p: [0, 0.2, 0], s: [0.42, 0.09, 0.42], r: [Math.PI / 2, 0, 0] }, 0.3));
  for (const R of [0.12, 0.24, 0.35]) g.add(P(torus(R, 0.035), 0xffffff, { p: [0, 0.2, 0.05], r: [0, 0, 0] }, 0.3));
  g.add(P(sphere(), 0xffffff, { p: [0, 0.2, 0.06], s: [0.05, 0.05, 0.03] }, 0.3));
  g.rotation.z = 0.4;
  return g;
}
function popcorn() {
  const g = new THREE.Group();
  const body = frustum(0.4, 0.28, 0.6);
  g.add(P(body, 0xe53935, { p: [0, -0.2, 0] }, 0.5));
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.78; g.add(P(box(), 0xffffff, { p: [Math.cos(a) * 0.31, -0.2, Math.sin(a) * 0.31], s: [0.14, 0.58, 0.02], r: [0, -a, 0] }, 0.5)); }
  for (const [x, y, z, s] of [[0, 0.2, 0, 0.17], [-0.2, 0.18, 0.05, 0.14], [0.2, 0.19, -0.04, 0.15], [0.08, 0.32, 0.12, 0.13], [-0.1, 0.3, -0.1, 0.14], [0.22, 0.28, 0.14, 0.12], [-0.25, 0.3, 0.1, 0.11]]) g.add(P(sphere(), 0xfff2c4, { p: [x, y, z], s: [s, s, s] }, 0.8));
  return g;
}
function sodacup() {
  const g = new THREE.Group();
  g.add(P(frustum(0.34, 0.26, 0.75), 0xe53935, { p: [0, -0.1, 0] }, 0.4));
  g.add(P(frustum(0.35, 0.345, 0.2), 0xffffff, { p: [0, -0.1, 0] }, 0.4));
  g.add(P(cyl(), 0xffffff, { p: [0, 0.3, 0], s: [0.37, 0.06, 0.37] }, 0.4));
  g.add(P(cyl(), 0xffee58, { p: [0.08, 0.6, 0], s: [0.04, 0.55, 0.04], r: [0, 0, -0.25] }, 0.4));
  return g;
}
function soap() {
  const g = new THREE.Group();
  g.add(P(box(), 0x4fb3e8, { s: [0.75, 0.3, 0.5] }, 0.25));
  g.add(P(box(), 0x8fd3f4, { p: [0, 0.16, 0], s: [0.6, 0.04, 0.38] }, 0.2));
  const bub = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.05, transparent: true, opacity: 0.55 });
  for (const [x, y, s] of [[0.3, 0.4, 0.13], [0.45, 0.58, 0.09], [-0.25, 0.45, 0.11], [0.1, 0.62, 0.07]]) g.add(part(sphere(), bub, { p: [x, y, 0], s: [s, s, s] }));
  g.rotation.x = 0.6;
  return g;
}
function candle() {
  const g = new THREE.Group();
  g.add(P(cyl(), 0xfff1d0, { p: [0, -0.1, 0], s: [0.24, 0.5, 0.24] }, 0.7));
  g.add(P(cyl(), 0xffd180, { p: [0, 0.4, 0], s: [0.24, 0.02, 0.24] }, 0.7));
  g.add(P(cyl(), 0x333333, { p: [0, 0.44, 0], s: [0.012, 0.1, 0.012] }, 0.9));
  const fl = new THREE.MeshStandardMaterial({ color: 0xffb300, emissive: 0xff8f00, emissiveIntensity: 1.2, roughness: 0.4 });
  g.add(part(sphere(), fl, { p: [0, 0.6, 0], s: [0.08, 0.15, 0.08] }));
  g.add(P(frustum(0.32, 0.3, 0.1), 0xc08457, { p: [0, -0.37, 0] }, 0.5));
  return g;
}
function plantpot() {
  const g = new THREE.Group();
  g.add(P(frustum(0.38, 0.27, 0.5), 0xd2693c, { p: [0, -0.2, 0] }, 0.7));
  g.add(P(cyl(), 0xe07b4a, { p: [0, 0.07, 0], s: [0.42, 0.08, 0.42] }, 0.7));
  g.add(P(cyl(), 0x5a3a22, { p: [0, 0.12, 0], s: [0.35, 0.02, 0.35] }, 0.9));
  for (const [x, a, h] of [[-0.18, 0.6, 0.5], [0, 0, 0.65], [0.18, -0.6, 0.5], [-0.05, 0.3, 0.45]]) g.add(P(sphere(), 0x43a047, { p: [x, 0.4 + h * 0.2, 0], s: [0.1, h * 0.35, 0.03], r: [0, 0, a] }, 0.55));
  return g;
}
function key() {
  const g = new THREE.Group();
  g.add(P(torus(0.22, 0.07), 0xffc933, { p: [-0.5, 0, 0] }, 0.25, 0.8));
  g.add(P(cyl(), 0xffc933, { p: [0.1, 0, 0], s: [0.06, 0.8, 0.06], r: [0, 0, Math.PI / 2] }, 0.25, 0.8));
  for (const [x, h] of [[0.35, 0.2], [0.5, 0.28], [0.2, 0.14]]) g.add(P(box(), 0xffc933, { p: [x, -h / 2 - 0.02, 0], s: [0.09, h, 0.07] }, 0.25, 0.8));
  g.rotation.z = 0.6;
  return g;
}
function bulb() {
  const g = new THREE.Group();
  const glass = new THREE.MeshStandardMaterial({ color: 0xfff3a8, emissive: 0xffe066, emissiveIntensity: 0.6, roughness: 0.1 });
  g.add(part(sphere(), glass, { p: [0, 0.12, 0], s: [0.42, 0.42, 0.42] }));
  g.add(P(frustum(0.2, 0.14, 0.2), 0xcfd8dc, { p: [0, -0.32, 0] }, 0.3, 0.8));
  for (const y of [-0.26, -0.33, -0.4]) g.add(P(torus(0.17, 0.018), 0x90a4ae, { p: [0, y, 0], r: [Math.PI / 2, 0, 0] }, 0.3, 0.8));
  g.add(P(sphere(), 0x455a64, { p: [0, -0.5, 0], s: [0.08, 0.05, 0.08] }, 0.4));
  g.rotation.z = 0.35;
  return g;
}
function cardboard() {
  const g = new THREE.Group();
  g.add(P(box(), 0xc99a62, { s: [0.8, 0.6, 0.65] }, 0.8));
  g.add(P(box(), 0xe8d0a0, { p: [0, 0.301, 0], s: [0.14, 0.01, 0.66] }, 0.6));
  g.add(P(box(), 0xe8d0a0, { p: [0, 0, 0.326], s: [0.14, 0.6, 0.01] }, 0.6));
  g.add(P(box(), 0xb4854f, { p: [-0.2, 0.31, 0], s: [0.38, 0.02, 0.65], r: [0, 0, 0.05] }, 0.8));
  g.add(P(box(), 0xb4854f, { p: [0.2, 0.31, 0], s: [0.38, 0.02, 0.65], r: [0, 0, -0.05] }, 0.8));
  g.rotation.set(0.5, 0.5, 0);
  return g;
}
function shopbag() {
  const g = new THREE.Group();
  g.add(P(frustum(0.4, 0.46, 0.8), 0xff5ca8, { p: [0, -0.05, 0] }, 0.45));
  g.add(P(frustum(0.405, 0.43, 0.2), 0xffffff, { p: [0, 0.2, 0] }, 0.45));
  for (const sz of [-0.12, 0.12]) g.add(P(torus(0.2, 0.025), 0x7b1fa2, { p: [0, 0.48, sz], s: [1, 1.2, 1] }, 0.5));
  g.scale.set(1, 1, 0.65);
  g.rotation.y = 0.5;
  return g;
}
function umbrella() {
  const g = new THREE.Group();
  g.add(P(hemi(), 0xe53935, { p: [0, 0.1, 0], s: [0.68, 0.45, 0.68] }, 0.45));
  for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI; g.add(P(box(), 0xffffff, { p: [0, 0.42, 0], s: [0.02, 0.02, 1.33], r: [0, a, 0] }, 0.4)); }
  g.add(P(cyl(), 0x6d4c41, { p: [0, -0.2, 0], s: [0.03, 0.75, 0.03] }, 0.6));
  g.add(P(torus(0.1, 0.03), 0x6d4c41, { p: [0.1, -0.58, 0], r: [0, 0, 0] }, 0.6));
  g.add(P(sphere(), 0x8d6e63, { p: [0, 0.54, 0], s: [0.04, 0.04, 0.04] }));
  g.rotation.z = 0.35;
  return g;
}
function backpack() {
  const g = new THREE.Group();
  g.add(P(box(), 0x2f7bf0, { s: [0.62, 0.78, 0.38] }, 0.5));
  g.add(P(hemi(), 0x2f7bf0, { p: [0, 0.39, 0], s: [0.31, 0.2, 0.19], r: [Math.PI / 2, 0, 0] }, 0.5));
  g.add(P(box(), 0x1d56b8, { p: [0, -0.18, 0.2], s: [0.46, 0.32, 0.08] }, 0.5));
  g.add(P(box(), 0xffd54a, { p: [0, -0.06, 0.25], s: [0.3, 0.035, 0.02] }, 0.4));
  g.add(P(torus(0.1, 0.03), 0x1d56b8, { p: [0, 0.55, 0] }, 0.5));
  for (const sx of [-1, 1]) g.add(P(box(), 0x1d56b8, { p: [sx * 0.34, 0, 0], s: [0.04, 0.7, 0.2] }, 0.5));
  g.rotation.y = 0.5;
  return g;
}
function teddy() {
  const g = new THREE.Group();
  const brown = 0xb5763a, light = 0xe6b985;
  g.add(P(sphere(), brown, { p: [0, -0.28, 0], s: [0.34, 0.36, 0.3] }, 0.8));
  g.add(P(sphere(), light, { p: [0, -0.26, 0.2], s: [0.2, 0.22, 0.12] }, 0.8));
  g.add(P(sphere(), brown, { p: [0, 0.22, 0], s: [0.3, 0.28, 0.27] }, 0.8));
  for (const sx of [-1, 1]) {
    g.add(P(sphere(), brown, { p: [sx * 0.26, 0.45, 0], s: [0.11, 0.11, 0.08] }, 0.8));
    g.add(P(sphere(), 0x1b1b1b, { p: [sx * 0.11, 0.3, 0.24], s: [0.04, 0.04, 0.03] }, 0.3));
    g.add(P(sphere(), brown, { p: [sx * 0.38, -0.2, 0], s: [0.12, 0.2, 0.12], r: [0, 0, sx * 0.5] }, 0.8));
    g.add(P(sphere(), brown, { p: [sx * 0.2, -0.55, 0.06], s: [0.14, 0.12, 0.14] }, 0.8));
  }
  g.add(P(sphere(), light, { p: [0, 0.16, 0.24], s: [0.13, 0.1, 0.08] }, 0.8));
  g.add(P(sphere(), 0x2b1b12, { p: [0, 0.2, 0.31], s: [0.04, 0.03, 0.03] }, 0.3));
  g.add(P(box(), 0xe53935, { p: [-0.06, -0.02, 0.2], s: [0.12, 0.08, 0.04], r: [0, 0, 0.5] }, 0.5));
  g.add(P(box(), 0xe53935, { p: [0.06, -0.02, 0.2], s: [0.12, 0.08, 0.04], r: [0, 0, -0.5] }, 0.5));
  return g;
}
function football() {
  const g = new THREE.Group();
  g.add(P(sphere(), 0xffffff, { s: [0.5, 0.5, 0.5] }, 0.35));
  const dirs = [[0, 1, 0], [0, -1, 0], [0.89, 0.45, 0], [-0.89, 0.45, 0], [0.55, -0.45, 0.7], [-0.55, -0.45, 0.7], [0.55, -0.45, -0.7], [-0.55, -0.45, -0.7], [0.3, 0.45, 0.85], [-0.3, 0.45, 0.85], [0.3, 0.45, -0.85], [-0.3, 0.45, -0.85]];
  for (const d of dirs) { const v = new THREE.Vector3(...d).normalize(); g.add(P(sphere(), 0x1b1b1b, { p: [v.x * 0.49, v.y * 0.49, v.z * 0.49], s: [0.15, 0.15, 0.04], r: [0, 0, 0] }, 0.4)); g.children[g.children.length - 1].lookAt(v.x * 2, v.y * 2, v.z * 2); }
  return g;
}
function basketball() {
  const g = new THREE.Group();
  g.add(P(sphere(), 0xf07a1c, { s: [0.5, 0.5, 0.5] }, 0.7));
  const line = (r) => g.add(P(torus(0.5, 0.012), 0x2b1a10, { r }, 0.6));
  line([0, 0, 0]); line([Math.PI / 2, 0, 0]); line([0, Math.PI / 2, 0]);
  g.add(P(torus(0.34, 0.012), 0x2b1a10, { p: [0.4, 0, 0], r: [0, Math.PI / 2, 0], s: [1, 1, 1] }, 0.6));
  g.add(P(torus(0.34, 0.012), 0x2b1a10, { p: [-0.4, 0, 0], r: [0, Math.PI / 2, 0] }, 0.6));
  return g;
}
function crown() {
  const g = new THREE.Group();
  g.add(P(frustum(0.45, 0.4, 0.3), 0xffc933, { p: [0, -0.2, 0] }, 0.25, 0.8));
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    g.add(P(cone(), 0xffc933, { p: [Math.cos(a) * 0.38, 0.12, Math.sin(a) * 0.38], s: [0.12, 0.4, 0.12] }, 0.25, 0.8));
    g.add(P(sphere(), 0xe53935, { p: [Math.cos(a) * 0.38, 0.36, Math.sin(a) * 0.38], s: [0.06, 0.06, 0.06] }, 0.15));
  }
  g.add(P(sphere(), 0x3d7bff, { p: [0, -0.2, 0.43], s: [0.07, 0.07, 0.04] }, 0.15));
  g.rotation.x = 0.4;
  return g;
}
function balloon() {
  const g = new THREE.Group();
  g.add(P(sphere(), 0xff3d57, { p: [0, 0.12, 0], s: [0.42, 0.5, 0.42] }, 0.15));
  g.add(P(sphere(), 0xffffff, { p: [-0.14, 0.3, 0.3], s: [0.06, 0.1, 0.03], r: [0, 0, 0.5] }, 0.2));
  g.add(P(cone(), 0xd81b3a, { p: [0, -0.4, 0], s: [0.08, 0.1, 0.08], r: [Math.PI, 0, 0] }, 0.3));
  g.add(P(cyl(), 0xeeeeee, { p: [0.04, -0.7, 0], s: [0.012, 0.5, 0.012], r: [0, 0, 0.12] }, 0.6));
  g.rotation.z = -0.2;
  return g;
}
function toycar() {
  const g = new THREE.Group();
  g.add(P(box(), 0x1e88e5, { p: [0, -0.05, 0], s: [0.9, 0.24, 0.45] }, 0.25));
  g.add(P(box(), 0x1565c0, { p: [-0.05, 0.14, 0], s: [0.5, 0.2, 0.4] }, 0.25));
  g.add(P(box(), 0xb3e5fc, { p: [-0.05, 0.15, 0.001], s: [0.42, 0.13, 0.41] }, 0.1));
  for (const [x, z] of [[-0.28, 0.24], [0.28, 0.24], [-0.28, -0.24], [0.28, -0.24]]) {
    g.add(P(cyl(), 0x222222, { p: [x, -0.18, z], s: [0.13, 0.08, 0.13], r: [Math.PI / 2, 0, 0] }, 0.7));
    g.add(P(cyl(), 0xcfd8dc, { p: [x, -0.18, z * 1.08], s: [0.07, 0.04, 0.07], r: [Math.PI / 2, 0, 0] }, 0.3, 0.8));
  }
  g.add(P(sphere(), 0xfff176, { p: [0.45, -0.02, 0.15], s: [0.05, 0.05, 0.05] }, 0.2));
  g.add(P(sphere(), 0xfff176, { p: [0.45, -0.02, -0.15], s: [0.05, 0.05, 0.05] }, 0.2));
  g.rotation.set(0.5, 0.6, 0);
  return g;
}
function dice() {
  const g = new THREE.Group();
  g.add(P(box(), 0xfafafa, { s: [0.7, 0.7, 0.7] }, 0.3));
  const dot = (x, y, z) => g.add(P(sphere(), 0xd32f2f, { p: [x, y, z], s: [0.055, 0.055, 0.02] }, 0.4));
  dot(0, 0, 0.355);
  for (const [x, y] of [[-0.18, 0.18], [0.18, -0.18]]) dot(x, 0.356, y), dot(x, y, 0.355) && 0;
  for (const [x, z] of [[-0.18, -0.18], [0.18, 0.18], [-0.18, 0.18], [0.18, -0.18]]) g.add(P(sphere(), 0x1b1b1b, { p: [x, 0.356, z], s: [0.055, 0.02, 0.055] }, 0.4));
  for (const [y, z] of [[-0.18, -0.18], [0.18, 0.18]]) g.add(P(sphere(), 0x1b1b1b, { p: [0.356, y, z], s: [0.02, 0.055, 0.055] }, 0.4));
  g.rotation.set(0.5, 0.6, 0.2);
  return g;
}
function star() {
  const sh = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? 0.26 : 0.6, a = Math.PI / 2 + (i * Math.PI) / 5;
    i ? sh.lineTo(Math.cos(a) * r, Math.sin(a) * r) : sh.moveTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  sh.closePath();
  const g = new THREE.Group();
  g.add(P(extra('star', sh, 0.22), 0xffc41a, { s: [1, 1, 1] }, 0.25, 0.2));
  g.add(P(sphere(), 0xfff0a0, { p: [-0.08, 0.1, 0.16], s: [0.07, 0.09, 0.03], r: [0, 0, 0.5] }, 0.2));
  g.rotation.y = 0.35;
  return g;
}
function heart() {
  const sh = new THREE.Shape();
  sh.moveTo(0, -0.55);
  sh.bezierCurveTo(-0.9, 0.05, -0.55, 0.65, 0, 0.28);
  sh.bezierCurveTo(0.55, 0.65, 0.9, 0.05, 0, -0.55);
  const g = new THREE.Group();
  g.add(P(extra('heart', sh, 0.3), 0xf0325a, { s: [1, 1, 1] }, 0.2));
  g.add(P(sphere(), 0xffa3b8, { p: [-0.3, 0.3, 0.2], s: [0.1, 0.07, 0.03], r: [0, 0, 0.6] }, 0.2));
  g.rotation.y = 0.35;
  return g;
}

export const GOODS = [
  { id: 'apple', build: apple },
  { id: 'orange', build: orange },
  { id: 'carrot', build: carrot },
  { id: 'can', build: can },
  { id: 'carton', build: carton },
  { id: 'gift', build: gift },
  { id: 'donut', build: donut },
  { id: 'cupcake', build: cupcake },
  { id: 'duck', build: duck },
  { id: 'mug', build: mug },
  { id: 'sneaker', build: sneaker },
  { id: 'bottle', build: bottle },
  { id: 'strawberry', build: strawberry },
  { id: 'icecream', build: iceCream },
  { id: 'lemon', build: lemon },
  // ---- Fruit and veg pack
  { id: 'banana', build: banana },
  { id: 'watermelon', build: watermelon },
  { id: 'grapes', build: grapes },
  { id: 'cherries', build: cherries },
  { id: 'pineapple', build: pineapple },
  { id: 'tomato', build: tomato },
  { id: 'eggplant', build: eggplant },
  { id: 'corn', build: corn },
  // ---- Food and drinks pack
  { id: 'pizza', build: pizza },
  { id: 'burger', build: burger },
  { id: 'fries', build: fries },
  { id: 'hotdog', build: hotdog },
  { id: 'cookie', build: cookie },
  { id: 'chocolate', build: chocolate },
  { id: 'lollipop', build: lollipop },
  { id: 'popcorn', build: popcorn },
  { id: 'sodacup', build: sodacup },
  // ---- Home and shop pack
  { id: 'soap', build: soap },
  { id: 'candle', build: candle },
  { id: 'plantpot', build: plantpot },
  { id: 'key', build: key },
  { id: 'bulb', build: bulb },
  { id: 'cardboard', build: cardboard },
  { id: 'shopbag', build: shopbag },
  { id: 'umbrella', build: umbrella },
  { id: 'backpack', build: backpack },
  // ---- Toys and cute pack
  { id: 'teddy', build: teddy },
  { id: 'football', build: football },
  { id: 'basketball', build: basketball },
  { id: 'crown', build: crown },
  { id: 'balloon', build: balloon },
  { id: 'toycar', build: toycar },
  { id: 'dice', build: dice },
  { id: 'star', build: star },
  { id: 'heart', build: heart },
];

const DARK = new THREE.Color(0x3f3a78);

// extra tilt so flat-built goods face the (high) camera
const TILT = {
  banana: 0.9, watermelon: 0.65, corn: 0.8, key: 1.0, star: 1.0, heart: 1.0,
  cherries: 0.3, grapes: 0.3, pineapple: 0.15, crown: 0.25, balloon: 0.45, teddy: 0.5, umbrella: 0.25, backpack: 0.15, lollipop: 0.25,
};

// Creates a ready-to-use goods object, centered and scaled to a standard size.
export function createGood(typeIndex) {
  const inner = GOODS[typeIndex].build();
  inner.rotation.x += TILT[GOODS[typeIndex].id] || 0;
  inner.updateMatrixWorld(true);
  const bb = new THREE.Box3().setFromObject(inner);
  const size = bb.getSize(new THREE.Vector3());
  const center = bb.getCenter(new THREE.Vector3());
  inner.position.sub(center);

  const root = new THREE.Group();
  root.add(inner);
  const s = CONFIG.ITEM_SIZE / Math.max(size.x, size.y, size.z);
  root.scale.setScalar(s);
  root.userData.baseScale = s;

  const mats = [];
  inner.traverse((o) => {
    if (o.isMesh) {
      o.material.userData.base = o.material.color.clone();
      mats.push(o.material);
    }
  });
  root.userData.mats = mats;
  return root;
}

// dim: 0 (normal) .. 1 (fully darkened). Used for goods covered by others.
export function setDim(root, dim) {
  for (const m of root.userData.mats) {
    m.color.copy(m.userData.base).lerp(DARK, dim * 0.55);
  }
}

export function disposeGood(root) {
  for (const m of root.userData.mats) m.dispose();
}
