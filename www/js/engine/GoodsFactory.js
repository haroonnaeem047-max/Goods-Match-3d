import * as THREE from '../lib/three.module.js';
import { CONFIG } from '../config.js';

// All goods are built from simple shared shapes (no downloads, loads instantly,
// works offline). Geometries are shared between every object to save memory.

const cache = {};
const geo = (key, make) => (cache[key] ||= make());
const sphere = () => geo('sphere', () => new THREE.SphereGeometry(1, 28, 20));
const cyl = () => geo('cyl', () => new THREE.CylinderGeometry(1, 1, 1, 28));
const cone = () => geo('cone', () => new THREE.ConeGeometry(1, 1, 28));
const box = () => geo('box', () => new THREE.BoxGeometry(1, 1, 1));
const torus = (R, r) => geo(`t${R}_${r}`, () => new THREE.TorusGeometry(R, r, 14, 36));
const frustum = (rt, rb, h) => geo(`f${rt}_${rb}_${h}`, () => new THREE.CylinderGeometry(rt, rb, h, 28));

const mat = (color, roughness = 0.45, metalness = 0) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness });

function part(geometry, material, { p = [0, 0, 0], s = [1, 1, 1], r = [0, 0, 0] } = {}) {
  const m = new THREE.Mesh(geometry, material);
  m.position.set(...p);
  m.scale.set(...s);
  m.rotation.set(...r);
  m.castShadow = true;
  m.receiveShadow = true;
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
];

const DARK = new THREE.Color(0x3f3a78);

// Creates a ready-to-use goods object, centered and scaled to a standard size.
export function createGood(typeIndex) {
  const inner = GOODS[typeIndex].build();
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
