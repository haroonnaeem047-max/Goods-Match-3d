import * as THREE from '../lib/three.module.js';
import { CONFIG } from '../config.js';

// Builds the static environment: lights, wooden board, collection tray.
export function buildWorld(scene) {
  // ---- Lights ----
  const hemi = new THREE.HemisphereLight(0xffffff, 0x9fa8ff, 1.15);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight(0xfff4e0, 2.4);
  sun.position.set(-6, 14, 7);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  const sc = sun.shadow.camera;
  sc.left = -9; sc.right = 9; sc.top = 12; sc.bottom = -12; sc.near = 1; sc.far = 45;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.03;
  scene.add(sun);
  scene.add(sun.target);

  const fill = new THREE.DirectionalLight(0xbcd0ff, 0.7);
  fill.position.set(6, 6, -4);
  scene.add(fill);

  // ---- Board ----
  const board = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ color: 0xffe3b3, roughness: 0.75 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xff9f43, roughness: 0.5 });
  const W = CONFIG.BOARD_W, D = CONFIG.BOARD_D;

  const floor = new THREE.Mesh(new THREE.BoxGeometry(W, 0.4, D), wood);
  floor.position.y = -0.2;
  floor.receiveShadow = true;
  board.add(floor);

  const rimH = 0.5, rimT = 0.28;
  const rims = [
    [W + rimT * 2, rimH, rimT, 0, 0, -(D / 2 + rimT / 2)],
    [W + rimT * 2, rimH, rimT, 0, 0, D / 2 + rimT / 2],
    [rimT, rimH, D, -(W / 2 + rimT / 2), 0, 0],
    [rimT, rimH, D, W / 2 + rimT / 2, 0, 0],
  ];
  for (const [sx, sy, sz, x, , z] of rims) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), rimMat);
    m.position.set(x, sy / 2 - 0.4, z);
    m.castShadow = true;
    m.receiveShadow = true;
    board.add(m);
  }
  scene.add(board);

  // ---- Tray ----
  const tray = new THREE.Group();
  const trayW = CONFIG.TRAY_SLOTS * CONFIG.SLOT_GAP + 0.5;
  const trayBase = new THREE.Mesh(
    new THREE.BoxGeometry(trayW, 0.4, 1.5),
    new THREE.MeshStandardMaterial({ color: 0x4a3fa8, roughness: 0.55 })
  );
  trayBase.position.set(0, -0.2, CONFIG.TRAY_Z);
  trayBase.receiveShadow = true;
  trayBase.castShadow = true;
  tray.add(trayBase);

  const slotGeo = new THREE.CylinderGeometry(0.47, 0.47, 0.04, 32);
  const slotMat = new THREE.MeshStandardMaterial({ color: 0x6d62d8, roughness: 0.8 });
  for (let i = 0; i < CONFIG.TRAY_SLOTS; i++) {
    const s = new THREE.Mesh(slotGeo, slotMat);
    s.position.set((i - (CONFIG.TRAY_SLOTS - 1) / 2) * CONFIG.SLOT_GAP, 0.01, CONFIG.TRAY_Z);
    s.receiveShadow = true;
    tray.add(s);
  }
  scene.add(tray);

  return {
    board,
    tray,
    // World position where tray slot i holds an item
    slotPosition(i, out = new THREE.Vector3()) {
      return out.set((i - (CONFIG.TRAY_SLOTS - 1) / 2) * CONFIG.SLOT_GAP, 0.5, CONFIG.TRAY_Z);
    },
  };
}
