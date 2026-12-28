import * as THREE from '../lib/three.module.js';
import { CONFIG } from '../config.js';
import { updateTweens } from './Tween.js';

// Owns the renderer, camera, resize handling and the main loop.
export class Engine {
  constructor(canvas) {
    this.canvas = canvas;
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: false,
      alpha: true,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.95;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.setClearColor(0x000000, 0);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(CONFIG.CAM_FOV, 1, 0.1, 120);

    this.timeScale = 1; // 0 = frozen (pause)
    this.zoom = 1; // >1 = camera further away (used for intro dolly)
    this.time = 0;
    this.updaters = [];
    this._last = 0;
    this._running = false;
    this.renderPaused = false; // set while a menu covers the screen (saves battery, avoids lag)

    this.resize = this.resize.bind(this);
    window.addEventListener('resize', this.resize);
    window.addEventListener('orientationchange', () => setTimeout(this.resize, 200));
    if (window.ResizeObserver) new ResizeObserver(this.resize).observe(canvas);
    this.resize();
  }

  onUpdate(fn) {
    this.updaters.push(fn);
  }

  resize() {
    const w = Math.max(1, this.canvas.clientWidth || window.innerWidth);
    const h = Math.max(1, this.canvas.clientHeight || window.innerHeight);
    this._basePR = Math.min(window.devicePixelRatio || 1, 1.5);
    if (this._pr == null || this._pr > this._basePR) this._pr = this._basePR;
    this.renderer.setPixelRatio(this._pr);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.updateCamera();
  }

  // Keep the whole board + tray visible on any screen shape.
  updateCamera() {
    const cam = this.camera;
    const vFov = THREE.MathUtils.degToRad(cam.fov);
    const hFov = 2 * Math.atan(Math.tan(vFov / 2) * cam.aspect);
    const distW = CONFIG.VIEW_WIDTH / 2 / Math.tan(hFov / 2);
    const distH = CONFIG.VIEW_DEPTH / 2 / Math.tan(vFov / 2);
    const dist = Math.max(distW, distH) * this.zoom;
    const el = THREE.MathUtils.degToRad(CONFIG.CAM_ELEVATION_DEG);
    const target = new THREE.Vector3(0, 0, CONFIG.CAM_TARGET_Z);
    cam.position.set(0, Math.sin(el) * dist, CONFIG.CAM_TARGET_Z + Math.cos(el) * dist);
    cam.lookAt(target);
    cam.updateMatrixWorld();
  }

  // Auto quality: if frames stay slow, lower the render resolution a step (never below 0.75).
  _adapt(real) {
    if (this.renderPaused || this.timeScale === 0) { this._slow = 0; return; }
    this._slow = real > 0.026 ? (this._slow || 0) + 1 : Math.max(0, (this._slow || 0) - 2);
    if (this._slow > 45 && this._pr > 0.75) {
      this._pr = Math.max(0.75, this._pr - 0.25);
      this._slow = 0;
      this.renderer.setPixelRatio(this._pr);
      this.renderer.setSize(Math.max(1, this.canvas.clientWidth), Math.max(1, this.canvas.clientHeight), false);
    }
  }

  start() {
    if (this._running) return;
    this._running = true;
    this._last = performance.now();
    const loop = (now) => {
      if (!this._running) return;
      requestAnimationFrame(loop);
      const real = Math.min((now - this._last) / 1000, 0.05);
      this._last = now;
      const dt = real * this.timeScale;
      this.time += dt;
      updateTweens(dt);
      for (const fn of this.updaters) fn(dt, real);
      this.updateCamera();
      if (!this.renderPaused) this.renderer.render(this.scene, this.camera);
      this._adapt(real);
    };
    requestAnimationFrame(loop);
  }
}
