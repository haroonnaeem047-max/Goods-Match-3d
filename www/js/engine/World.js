import * as THREE from '../lib/three.module.js';
import { buildConveyor } from './Conveyor.js';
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
  const plate = canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = '#2b3160'; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(255,255,255,0.08)'; g.lineWidth = 3; g.strokeRect(1, 1, w - 2, h - 2);
    g.fillStyle = 'rgba(255,255,255,0.10)';
    for (const [x, y] of [[10, 10], [w - 10, 10], [10, h - 10], [w - 10, h - 10]]) { g.beginPath(); g.arc(x, y, 3, 0, 7); g.fill(); }
  });
  plate.wrapS = plate.wrapT = THREE.RepeatWrapping; plate.repeat.set(4, 5);
  const innerMat = new THREE.MeshStandardMaterial({ map: plate, roughness: 0.75 });
  const outerMat = new THREE.MeshStandardMaterial({ color: 0x6c7bc4, roughness: 0.4, metalness: 0.6 });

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
  const postMat = new THREE.MeshStandardMaterial({ color: 0xffc83d, roughness: 0.4, metalness: 0.4 });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const p = new THREE.Mesh(postGeo, postMat);
    p.position.set(sx * (W / 2 + rimT / 2), (rimH + 0.25) / 2 - 0.4, sz * (D / 2 + rimT / 2));
    p.castShadow = true;
    board.add(p);
  }
  const conveyor = buildConveyor(board);
  conveyor.update(0);
  scene.add(board);

  // ---- Tray (stylish collection shelf) ----
  const tray = new THREE.Group();
  const TZ = CONFIG.TRAY_Z;
  const TOTAL = CONFIG.TRAY_SLOTS * CONFIG.SLOT_GAP;
  let N = CONFIG.TRAY_SLOTS, GAP = CONFIG.SLOT_GAP;
  const innerW = TOTAL + 0.15, innerD = 1.15;
  const slotsGroup = new THREE.Group();
  tray.add(slotsGroup);

  const rrect = (w, h, r) => {
    const sh = new THREE.Shape();
    const x = -w / 2, y = -h / 2;
    sh.moveTo(x + r, y); sh.lineTo(x + w - r, y); sh.quadraticCurveTo(x + w, y, x + w, y + r);
    sh.lineTo(x + w, y + h - r); sh.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    sh.lineTo(x + r, y + h); sh.quadraticCurveTo(x, y + h, x, y + h - r);
    sh.lineTo(x, y + r); sh.quadraticCurveTo(x, y, x + r, y);
    return sh;
  };
  const slab = (shape, depth, bevel) => {
    const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 3, curveSegments: 12 });
    g.rotateX(-Math.PI / 2);
    return g;
  };
  const gold = new THREE.MeshStandardMaterial({ color: 0xffc83d, roughness: 0.28, metalness: 0.95 });

  // body (glossy purple)
  const body = new THREE.Mesh(slab(rrect(innerW + 0.6, innerD + 0.7, 0.5), 0.38, 0.07),
    new THREE.MeshStandardMaterial({ color: 0x4a2fb0, roughness: 0.32, metalness: 0.15 }));
  body.position.set(0, -0.45, TZ);
  body.castShadow = true; body.receiveShadow = true;
  tray.add(body);

  // gold rim (a frame with a hole)
  const rimShape = rrect(innerW + 0.45, innerD + 0.5, 0.42);
  rimShape.holes.push(rrect(innerW, innerD, 0.3));
  const rim = new THREE.Mesh(slab(rimShape, 0.08, 0.035), gold);
  rim.position.set(0, 0.0, TZ);
  rim.castShadow = true; rim.receiveShadow = true;
  tray.add(rim);

  // recessed floor
  const floorM = new THREE.Mesh(slab(rrect(innerW, innerD, 0.3), 0.01, 0.01),
    new THREE.MeshStandardMaterial({ color: 0x2c1a78, roughness: 0.6 }));
  floorM.position.set(0, 0.0, TZ);
  floorM.receiveShadow = true;
  tray.add(floorM);

  // slots: glowing cups with a gold ring
  const slotTex = canvasTex(128, 128, (g, w, h) => {
    const gr = g.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2);
    gr.addColorStop(0, '#d9ccff'); gr.addColorStop(0.55, '#9a7dff'); gr.addColorStop(1, '#4b2fb0');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  });
  slotTex.wrapS = slotTex.wrapT = THREE.ClampToEdgeWrapping;
  const slotMat = new THREE.MeshStandardMaterial({ map: slotTex, roughness: 0.4, emissive: 0x3a2a9a, emissiveIntensity: 0.35 });
  const slotGeo = new THREE.CircleGeometry(0.43, 40);
  const shadowRing = new THREE.RingGeometry(0.42, 0.53, 40);
  const shadowMat = new THREE.MeshBasicMaterial({ color: 0x180c4d, transparent: true, opacity: 0.55 });
  const ringGeo = new THREE.TorusGeometry(0.455, 0.045, 12, 48);
  const fillSlots = (n) => {
    N = n; GAP = TOTAL / n;
    const k = GAP / CONFIG.SLOT_GAP;
    for (const c of [...slotsGroup.children]) slotsGroup.remove(c);
    for (let i = 0; i < n; i++) {
      const x = (i - (n - 1) / 2) * GAP;
      const sr = new THREE.Mesh(shadowRing, shadowMat);
      sr.rotation.x = -Math.PI / 2; sr.position.set(x, 0.045, TZ); sr.scale.setScalar(k);
      const s = new THREE.Mesh(slotGeo, slotMat);
      s.rotation.x = -Math.PI / 2; s.position.set(x, 0.05, TZ); s.scale.setScalar(k);
      s.receiveShadow = true;
      const r = new THREE.Mesh(ringGeo, gold);
      r.rotation.x = Math.PI / 2; r.position.set(x, 0.07, TZ); r.scale.setScalar(k);
      r.castShadow = true;
      slotsGroup.add(sr, s, r);
    }
    for (let i = 0; i <= n; i++) {
      const x = (i - n / 2) * GAP;
      for (const side of [-1, 1]) {
        const st = new THREE.Mesh(studGeo, gold);
        st.position.set(x, 0.13, TZ + side * (innerD / 2 + 0.12));
        st.castShadow = true;
        slotsGroup.add(st);
      }
    }
  };
  const studGeo = new THREE.SphereGeometry(0.065, 12, 10);
  fillSlots(N);

  // LED strip on the front: teal = safe, yellow/orange/red = tray filling up
  const ledMat = new THREE.MeshStandardMaterial({ color: 0x1a8f7a, emissive: 0x20e3b2, emissiveIntensity: 0.9, roughness: 0.3 });
  const led = new THREE.Mesh(new THREE.BoxGeometry(innerW - 0.8, 0.05, 0.07), ledMat);
  led.position.set(0, 0.035, TZ + (innerD + 0.5) / 2 + 0.065);
  tray.add(led);
  scene.add(tray);

  const LED = [[0x20e3b2, 0.9], [0x20e3b2, 0.9], [0x20e3b2, 0.9], [0x20e3b2, 0.9], [0x20e3b2, 0.9], [0xffd740, 1.2], [0xff9100, 1.5], [0xff1744, 2.0]];

  return {
    board,
    tray,
    conveyor,
    slotPosition(i, out = new THREE.Vector3()) {
      return out.set((i - (N - 1) / 2) * GAP, 0.62, CONFIG.TRAY_Z);
    },
    // Longer tray in later levels: same width, more (smaller) slots
    setTraySlots(n) { if (n !== N) fillSlots(n); },
    get traySlots() { return N; },
    get trayScale() { return GAP / CONFIG.SLOT_GAP; },
    // LED strip reacts to how full the tray is (call every frame)
    updateTrayLight(count, time) {
      const [c, k] = LED[Math.max(0, Math.min(7, 7 - (N - count)))];
      if (count === 0) { ledMat.emissive.setHex(LED[0][0]); }
      ledMat.emissive.setHex(c);
      ledMat.color.setHex(c).multiplyScalar(0.4);
      const pulse = count >= N - 1 ? 0.65 + 0.35 * Math.sin(time * (count >= N ? 12 : 7)) : 1;
      ledMat.emissiveIntensity = k * pulse;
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
