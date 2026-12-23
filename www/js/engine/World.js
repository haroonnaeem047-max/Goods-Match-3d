import * as THREE from '../lib/three.module.js';
import { CONFIG } from '../config.js';

// Background themes: the look changes every 5 levels.
export const THEMES = [
  { name: 'Sky', bg: ['#56c8ff', '#7a6be0', '#2b1b6e'], floor: 0x6fc0f2 },
  { name: 'Sunset', bg: ['#ffb36b', '#ff5e8a', '#4a1f6e'], floor: 0xf4a085 },
  { name: 'Mint', bg: ['#86f0c4', '#2bb3b0', '#13405f'], floor: 0x5fd6ac },
  { name: 'Night', bg: ['#a79bff', '#5b4bd6', '#150f45'], floor: 0x9d8fee },
];
export const themeFor = (level) => THEMES[Math.floor((level - 1) / 5) % THEMES.length];

function canvasTex(w, h, draw, repeat) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (repeat) t.repeat.set(repeat[0], repeat[1]);
  t.anisotropy = 4;
  return t;
}

function woodTexture(base, dark, planks = 5) {
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    const ph = h / planks;
    for (let p = 0; p < planks; p++) {
      g.fillStyle = `rgba(255,255,255,${0.03 + (p % 2) * 0.05})`;
      g.fillRect(0, p * ph, w, ph);
      for (let i = 0; i < 26; i++) {
        g.strokeStyle = `rgba(${dark},${0.08 + Math.random() * 0.14})`;
        g.lineWidth = 1 + Math.random() * 2;
        const y = p * ph + Math.random() * ph;
        g.beginPath(); g.moveTo(0, y);
        g.bezierCurveTo(w * 0.3, y + (Math.random() - 0.5) * 8, w * 0.6, y + (Math.random() - 0.5) * 8, w, y);
        g.stroke();
      }
      g.fillStyle = `rgba(${dark},0.55)`;
      g.fillRect(0, p * ph, w, 3);
    }
  });
}

function checkerTexture() {
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#c9c9dc';
    g.fillRect(0, 0, w / 2, h / 2); g.fillRect(w / 2, h / 2, w / 2, h / 2);
  }, [10, 10]);
}

// Soft studio environment: gives goods shiny highlights and reflections.
function buildEnvironment(renderer) {
  const env = new THREE.Scene();
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(20, 24, 16),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      uniforms: {},
      vertexShader: 'varying vec3 p; void main(){ p = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: 'varying vec3 p; void main(){ vec3 top = vec3(0.85,0.92,1.0); vec3 bot = vec3(0.55,0.45,0.6); gl_FragColor = vec4(mix(bot, top, p.y*0.5+0.5), 1.0); }',
    })
  );
  env.add(sky);
  const panel = (x, y, z, w, h, k) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(k, k, k), side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); env.add(m);
  };
  panel(-8, 10, 6, 10, 6, 6);
  panel(9, 6, -4, 6, 6, 3);
  panel(0, 12, 0, 8, 8, 4);
  const pm = new THREE.PMREMGenerator(renderer);
  const tex = pm.fromScene(env, 0.03).texture;
  pm.dispose();
  return tex;
}

// Builds the static environment: lights, wooden crate, floor, collection tray.
export function buildWorld(scene, renderer) {
  scene.environment = buildEnvironment(renderer);
  scene.environmentIntensity = 0.38;

  // ---- Lights ----
  scene.add(new THREE.HemisphereLight(0xffffff, 0xb0a4ff, 0.55));
  const sun = new THREE.DirectionalLight(0xfff1dc, 2.1);
  sun.position.set(-6, 14, 7);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  const sc = sun.shadow.camera;
  sc.left = -9; sc.right = 9; sc.top = 12; sc.bottom = -12; sc.near = 1; sc.far = 45;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.03;
  scene.add(sun, sun.target);
  const fill = new THREE.DirectionalLight(0xbcd0ff, 0.8);
  fill.position.set(6, 6, -4);
  scene.add(fill);

  // ---- Floor ----
  const floorMat = new THREE.MeshStandardMaterial({ map: checkerTexture(), color: 0x6fc0f2, roughness: 0.85 });
  const floor = new THREE.Mesh(new THREE.CircleGeometry(11, 48), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.62;
  floor.receiveShadow = true;
  scene.add(floor);

  // ---- Crate (board) ----
  const board = new THREE.Group();
  const W = CONFIG.BOARD_W, D = CONFIG.BOARD_D;
  const inner = woodTexture('#c98a4b', '80,40,15', 6);
  inner.repeat.set(1, 1);
  const outer = woodTexture('#a85f1f', '60,28,8', 3);
  const innerMat = new THREE.MeshStandardMaterial({ map: inner, roughness: 0.7 });
  const outerMat = new THREE.MeshStandardMaterial({ map: outer, roughness: 0.55 });

  const bottom = new THREE.Mesh(new THREE.BoxGeometry(W, 0.4, D), innerMat);
  bottom.position.y = -0.2;
  bottom.receiveShadow = true;
  board.add(bottom);

  const rimH = 0.75, rimT = 0.34;
  const rims = [
    [W + rimT * 2, rimH, rimT, 0, -(D / 2 + rimT / 2)],
    [W + rimT * 2, rimH, rimT, 0, D / 2 + rimT / 2],
    [rimT, rimH, D, -(W / 2 + rimT / 2), 0],
    [rimT, rimH, D, W / 2 + rimT / 2, 0],
  ];
  for (const [sx, sy, sz, x, z] of rims) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), outerMat);
    m.position.set(x, sy / 2 - 0.4, z);
    m.castShadow = true; m.receiveShadow = true;
    board.add(m);
  }
  // corner posts
  const postGeo = new THREE.BoxGeometry(rimT * 1.5, rimH + 0.25, rimT * 1.5);
  const postMat = new THREE.MeshStandardMaterial({ color: 0x8d4f1c, roughness: 0.5 });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const p = new THREE.Mesh(postGeo, postMat);
    p.position.set(sx * (W / 2 + rimT / 2), (rimH + 0.25) / 2 - 0.4, sz * (D / 2 + rimT / 2));
    p.castShadow = true;
    board.add(p);
  }
  scene.add(board);

  // ---- Tray ----
  const tray = new THREE.Group();
  const trayW = CONFIG.TRAY_SLOTS * CONFIG.SLOT_GAP + 0.5;
  const trayBase = new THREE.Mesh(new THREE.BoxGeometry(trayW, 0.5, 1.45), outerMat);
  trayBase.position.set(0, -0.25 + 0.0, CONFIG.TRAY_Z);
  trayBase.castShadow = true; trayBase.receiveShadow = true;
  tray.add(trayBase);
  const insert = new THREE.Mesh(new THREE.BoxGeometry(trayW - 0.3, 0.06, 1.15), new THREE.MeshStandardMaterial({ color: 0x4a2f6e, roughness: 0.6 }));
  insert.position.set(0, 0.02, CONFIG.TRAY_Z);
  insert.receiveShadow = true;
  tray.add(insert);
  const brass = new THREE.MeshStandardMaterial({ color: 0xffc83d, roughness: 0.25, metalness: 0.9 });
  const slotGeo = new THREE.CylinderGeometry(0.44, 0.44, 0.05, 32);
  const slotMat = new THREE.MeshStandardMaterial({ color: 0x7b62c9, roughness: 0.5 });
  const ringGeo = new THREE.TorusGeometry(0.46, 0.035, 10, 36);
  for (let i = 0; i < CONFIG.TRAY_SLOTS; i++) {
    const x = (i - (CONFIG.TRAY_SLOTS - 1) / 2) * CONFIG.SLOT_GAP;
    const s = new THREE.Mesh(slotGeo, slotMat);
    s.position.set(x, 0.07, CONFIG.TRAY_Z);
    s.receiveShadow = true;
    const r = new THREE.Mesh(ringGeo, brass);
    r.rotation.x = Math.PI / 2;
    r.position.set(x, 0.1, CONFIG.TRAY_Z);
    tray.add(s, r);
  }
  scene.add(tray);

  return {
    board,
    tray,
    slotPosition(i, out = new THREE.Vector3()) {
      return out.set((i - (CONFIG.TRAY_SLOTS - 1) / 2) * CONFIG.SLOT_GAP, 0.62, CONFIG.TRAY_Z);
    },
    // Change colours for the level's theme (also sets the CSS page background)
    setTheme(level) {
      const t = themeFor(level);
      floorMat.color.setHex(t.floor);
      const st = document.body.style;
      st.setProperty('--bg1', t.bg[0]);
      st.setProperty('--bg2', t.bg[1]);
      st.setProperty('--bg3', t.bg[2]);
    },
  };
}
