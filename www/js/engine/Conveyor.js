import * as THREE from '../lib/three.module.js';

// The conveyor belt is a stadium-shaped loop. A position on it is a single
// number "s" (distance travelled from the entry gate at the top centre,
// moving clockwise as seen on screen).
export const BELT = { A: 2.3, H: 1.0, HALF: 0.68 };
const { A, H, HALF } = BELT;
export const PERIM = 2 * Math.PI * A + 4 * H;
const Q = (Math.PI * A) / 2;

export function pathAt(s, out = {}) {
  s = ((s % PERIM) + PERIM) % PERIM;
  let th;
  if (s < Q) {
    th = -Math.PI / 2 + s / A;
    out.x = A * Math.cos(th); out.z = -H + A * Math.sin(th);
    out.tx = -Math.sin(th); out.tz = Math.cos(th);
    return out;
  }
  s -= Q;
  if (s < 2 * H) { out.x = A; out.z = -H + s; out.tx = 0; out.tz = 1; return out; }
  s -= 2 * H;
  if (s < Math.PI * A) {
    th = s / A;
    out.x = A * Math.cos(th); out.z = H + A * Math.sin(th);
    out.tx = -Math.sin(th); out.tz = Math.cos(th);
    return out;
  }
  s -= Math.PI * A;
  if (s < 2 * H) { out.x = -A; out.z = H - s; out.tx = 0; out.tz = -1; return out; }
  s -= 2 * H;
  th = Math.PI + s / A;
  out.x = A * Math.cos(th); out.z = -H + A * Math.sin(th);
  out.tx = -Math.sin(th); out.tz = Math.cos(th);
  return out;
}

function stadium(R, hh) {
  const sh = new THREE.Shape();
  sh.moveTo(R, -hh);
  sh.lineTo(R, hh);
  sh.absarc(0, hh, R, 0, Math.PI, false);
  sh.lineTo(-R, -hh);
  sh.absarc(0, -hh, R, Math.PI, Math.PI * 2, false);
  return sh;
}
function ring(Ro, Ri, hh, depth, bevel = 0.02) {
  const sh = stadium(Ro, hh);
  sh.holes.push(stadium(Ri, hh));
  const g = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, curveSegments: 28 });
  g.rotateX(-Math.PI / 2);
  return g;
}
function disc(R, hh, depth) {
  const g = new THREE.ExtrudeGeometry(stadium(R, hh), { depth, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 2, curveSegments: 28 });
  g.rotateX(-Math.PI / 2);
  return g;
}

function signTexture() {
  const c = document.createElement('canvas');
  c.width = 280; c.height = 480;
  const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 480);
  gr.addColorStop(0, '#5a3fd8'); gr.addColorStop(1, '#2a1a86');
  g.fillStyle = gr; g.fillRect(0, 0, 280, 480);
  g.strokeStyle = 'rgba(255,255,255,0.07)'; g.lineWidth = 14;
  for (let i = -480; i < 480; i += 46) { g.beginPath(); g.moveTo(i, 480); g.lineTo(i + 480, 0); g.stroke(); }
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = '900 74px Arial Black, Arial, sans-serif';
  g.lineJoin = 'round';
  for (const [t, y, col] of [['GOODS', 170, '#ffd54a'], ['MATCH', 255, '#ffffff']]) {
    g.lineWidth = 12; g.strokeStyle = '#1b0f5c'; g.strokeText(t, 140, y);
    g.fillStyle = col; g.fillText(t, 140, y);
  }
  g.font = '56px serif';
  g.fillText('🍎  🧸  🎁', 140, 345);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function buildConveyor(parent) {
  const group = new THREE.Group();
  const steel = new THREE.MeshStandardMaterial({ color: 0x9aa4cc, roughness: 0.35, metalness: 0.85 });
  const rubber = new THREE.MeshStandardMaterial({ color: 0x232845, roughness: 0.8 });
  const yellow = new THREE.MeshStandardMaterial({ color: 0xffc83d, roughness: 0.4, metalness: 0.4 });

  // belt surface + side rails
  const surf = new THREE.Mesh(ring(A + HALF, A - HALF, H, 0.06, 0), rubber);
  surf.receiveShadow = true;
  group.add(surf);
  const railO = new THREE.Mesh(ring(A + HALF + 0.17, A + HALF, H, 0.26), steel);
  const railI = new THREE.Mesh(ring(A - HALF, A - HALF - 0.17, H, 0.26), steel);
  for (const r of [railO, railI]) { r.castShadow = true; r.receiveShadow = true; group.add(r); }

  // centre island with a sign
  const isl = new THREE.Mesh(disc(A - HALF - 0.22, H, 0.2), new THREE.MeshStandardMaterial({ color: 0x3b3f7a, roughness: 0.5, metalness: 0.2 }));
  isl.castShadow = true; isl.receiveShadow = true;
  group.add(isl);
  const iw = (A - HALF - 0.3) * 2, ih = iw + 2 * H;
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(iw * 0.92, ih * 0.92), new THREE.MeshStandardMaterial({ map: signTexture(), roughness: 0.55 }));
  sign.rotation.x = -Math.PI / 2; sign.position.y = 0.245;
  group.add(sign);

  // moving tread bars
  const N = Math.round(PERIM / 0.4);
  const step = PERIM / N;
  const bars = new THREE.InstancedMesh(new THREE.BoxGeometry(HALF * 2 - 0.05, 0.03, 0.1), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 }), N);
  const cA = new THREE.Color(0x3d4577), cB = new THREE.Color(0xffc83d);
  for (let i = 0; i < N; i++) bars.setColorAt(i, i % 5 === 0 ? cB : cA);
  bars.receiveShadow = true;
  group.add(bars);

  // entry gate arch
  const gx = HALF + 0.3, gz = -H - A;
  for (const sx of [-1, 1]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.3, 2.1, 0.5), yellow);
    post.position.set(sx * gx, 1.05, gz); post.castShadow = true;
    group.add(post);
  }
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(gx * 2 + 0.3, 0.42, 0.62), yellow);
  lintel.position.set(0, 2.05, gz); lintel.castShadow = true;
  group.add(lintel);
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), new THREE.MeshStandardMaterial({ color: 0xff5a4a, emissive: 0xff2a1a, emissiveIntensity: 1.4 }));
  lamp.position.set(0, 2.4, gz);
  group.add(lamp);

  parent.add(group);

  const dummy = new THREE.Object3D();
  const p = {};
  return {
    group,
    // move the tread bars (offset = how far the belt has travelled)
    update(offset) {
      for (let i = 0; i < N; i++) {
        pathAt(offset + i * step, p);
        dummy.position.set(p.x, 0.075, p.z);
        dummy.rotation.set(0, Math.atan2(p.tx, p.tz), 0);
        dummy.updateMatrix();
        bars.setMatrixAt(i, dummy.matrix);
      }
      bars.instanceMatrix.needsUpdate = true;
    },
  };
}
