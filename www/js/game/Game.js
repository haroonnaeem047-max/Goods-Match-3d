import * as THREE from '../lib/three.module.js';
import { CONFIG } from '../config.js';
import { createGood, setDim, disposeGood } from '../engine/GoodsFactory.js';
import { generateLevel } from './LevelGenerator.js';
import { tween, ease, clearTweens } from '../engine/Tween.js';
import { Feedback } from '../engine/Feedback.js';

const TMP = new THREE.Vector3();

// Core gameplay: board pile, tapping, tray, triple matching, win / lose.
export class Game {
  constructor(engine, world, particles, events = {}) {
    this.engine = engine;
    this.world = world;
    this.particles = particles;
    this.events = events; // onScore, onRemaining, onWin, onLose

    this.boardGroup = new THREE.Group();
    this.trayGroup = new THREE.Group();
    engine.scene.add(this.boardGroup, this.trayGroup);

    this.raycaster = new THREE.Raycaster();
    this.ndc = new THREE.Vector2();

    this.state = 'idle'; // idle | playing | paused | won | lost
    this.level = 1;
    this.score = 0;
    this.boardItems = [];
    this.tray = [];
    this.busy = 0; // running match animations
    this.attract = false; // decorative (home screen) mode
    this.history = []; // goods picked, newest last (for Undo)
    this.maxTray = 0; // fullest the tray got this level (for stars)

    engine.onUpdate((dt) => this.update(dt));
    this._bindInput(engine.canvas);
  }

  // ---------- Level lifecycle ----------

  loadLevel(level, { interactive = true } = {}) {
    this.clearLevel();
    this.level = level;
    this.score = 0;
    this.attract = !interactive;
    this.world.setTheme(level);
    this.history = [];
    this.maxTray = 0;
    const data = generateLevel(level);

    for (const d of data.items) {
      const root = createGood(d.type);
      root.rotation.y = d.yaw;
      const item = {
        type: d.type,
        root,
        state: 'board',
        blocked: false,
        dim: 0,
        dimTarget: 0,
        baseScale: root.userData.baseScale,
        x: d.x, y: d.y, z: d.z, yaw: d.yaw,
        shaking: false,
        hintUntil: 0,
      };
      root.userData.item = item;
      root.position.set(d.x, d.y + 6 + Math.random() * 2, d.z);
      root.scale.setScalar(0.001);
      this.boardGroup.add(root);
      this.boardItems.push(item);
    }
    this.updateBlocked(true);

    // Drop-in intro: goods fall into place one after another + camera dolly
    this.boardItems.forEach((item, i) => {
      const delay = Math.random() * 0.45;
      const startY = item.root.position.y;
      tween({
        duration: 0.5, delay, easing: ease.outCubic,
        onUpdate: (e) => {
          item.root.position.y = startY + (item.y - startY) * e;
          item.root.scale.setScalar(item.baseScale * Math.min(1, e * 1.4));
        },
      });
    });
    this.engine.zoom = 1.22;
    tween({ duration: 1.1, easing: ease.outCubic, onUpdate: (e) => { this.engine.zoom = 1.22 - 0.22 * e; } });

    this.state = interactive ? 'playing' : 'idle';
    this._emitRemaining();
    if (this.events.onScore) this.events.onScore(0);
  }

  clearLevel() {
    clearTweens();
    for (const item of [...this.boardItems, ...this.tray]) {
      item.root.parent && item.root.parent.remove(item.root);
      disposeGood(item.root);
    }
    // anything mid-animation (dying) is still a child of trayGroup
    for (const child of [...this.trayGroup.children]) {
      this.trayGroup.remove(child);
      if (child.userData.mats) disposeGood(child);
    }
    this.boardItems = [];
    this.tray = [];
    this.busy = 0;
    this.engine.timeScale = 1;
  }

  restart() {
    this.loadLevel(this.level, { interactive: true });
  }

  pause() {
    if (this.state !== 'playing') return;
    this.state = 'paused';
    this.engine.timeScale = 0;
  }

  resume() {
    if (this.state !== 'paused') return;
    this.state = 'playing';
    this.engine.timeScale = 1;
  }

  // ---------- Input ----------

  _bindInput(canvas) {
    canvas.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      this.handleTap(e.clientX, e.clientY);
    });
  }

  handleTap(clientX, clientY) {
    if (this.state !== 'playing') return;
    if (this.tray.length >= CONFIG.TRAY_SLOTS) return;
    const rect = this.engine.canvas.getBoundingClientRect();
    this.ndc.set(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1);
    this.engine.camera.updateMatrixWorld();
    this.raycaster.setFromCamera(this.ndc, this.engine.camera);
    const hits = this.raycaster.intersectObjects(this.boardGroup.children, true);
    if (!hits.length) return;
    let obj = hits[0].object;
    while (obj && !obj.userData.item) obj = obj.parent;
    const item = obj && obj.userData.item;
    if (!item || item.state !== 'board') return;
    if (item.blocked) {
      Feedback.play('error');
      this.shake(item);
      return;
    }
    this.pick(item);
  }

  // Public so tests / later features (hint) can call it directly
  pick(item) {
    item.state = 'flying';
    this.boardItems.splice(this.boardItems.indexOf(item), 1);
    this.trayGroup.add(item.root); // leave the board group so it can't be tapped again

    // Keep identical goods next to each other in the tray
    let at = this.tray.length;
    for (let i = this.tray.length - 1; i >= 0; i--) {
      if (this.tray[i].type === item.type) { at = i + 1; break; }
    }
    this.tray.splice(at, 0, item);
    this.history.push(item);
    item.hintUntil = 0;
    this.maxTray = Math.max(this.maxTray, this.tray.length);
    this.updateBlocked();
    this._emitRemaining();

    const root = item.root;
    const from = root.position.clone();
    const qFrom = root.quaternion.clone();
    const qTo = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.55, 0, 0));
    const s0 = root.scale.x;
    const s1 = item.baseScale * CONFIG.TRAY_ITEM_SCALE;
    tween({
      duration: 0.4, easing: ease.inOutCubic,
      onUpdate: (e) => {
        const target = this.world.slotPosition(this.tray.indexOf(item), TMP);
        root.position.lerpVectors(from, target, e);
        root.position.y += Math.sin(e * Math.PI) * 1.8;
        root.quaternion.slerpQuaternions(qFrom, qTo, e);
        root.scale.setScalar(s0 + (s1 - s0) * e);
      },
      onComplete: () => {
        item.state = 'tray';
        this._afterLand();
      },
    });
    Feedback.vibrate(8);
    Feedback.play('pick');
  }

  shake(item) {
    if (item.shaking) return;
    item.shaking = true;
    const x0 = item.root.position.x;
    tween({
      duration: 0.28, easing: ease.linear,
      onUpdate: (e) => { item.root.position.x = x0 + Math.sin(e * Math.PI * 6) * 0.07 * (1 - e); },
      onComplete: () => { item.root.position.x = x0; item.shaking = false; },
    });
  }

  // ---------- Rules ----------

  // A goods item is "blocked" when another one lies on top of it.
  updateBlocked(instant = false) {
    for (const a of this.boardItems) {
      let blocked = false;
      for (const b of this.boardItems) {
        if (b === a) continue;
        if (b.y > a.y + 0.25 && Math.hypot(b.x - a.x, b.z - a.z) < CONFIG.ITEM_RADIUS * 1.55) { blocked = true; break; }
      }
      a.blocked = blocked;
      a.dimTarget = blocked ? 1 : 0;
      if (instant) { a.dim = a.dimTarget; setDim(a.root, a.dim); }
    }
  }

  _afterLand() {
    // Find a type with 3+ landed goods in the tray
    for (;;) {
      const byType = new Map();
      for (const it of this.tray) {
        if (it.state !== 'tray') continue;
        if (!byType.has(it.type)) byType.set(it.type, []);
        byType.get(it.type).push(it);
      }
      let match = null;
      for (const list of byType.values()) {
        if (list.length >= CONFIG.MATCH_COUNT) { match = list.slice(0, CONFIG.MATCH_COUNT); break; }
      }
      if (!match) break;
      this._doMatch(match);
    }
    this._evaluate();
  }

  _doMatch(items) {
    this.busy++;
    for (const it of items) {
      this.tray.splice(this.tray.indexOf(it), 1);
      const hi = this.history.indexOf(it);
      if (hi >= 0) this.history.splice(hi, 1);
      it.state = 'dying';
    }
    const center = new THREE.Vector3();
    items.forEach((it) => center.add(it.root.position));
    center.multiplyScalar(1 / items.length);
    center.y += 0.9;
    const starts = items.map((it) => it.root.position.clone());
    const scales = items.map((it) => it.root.scale.x);

    tween({
      duration: 0.42, easing: ease.inOutCubic,
      onUpdate: (e) => {
        items.forEach((it, i) => {
          it.root.position.lerpVectors(starts[i], center, e);
          const pop = e < 0.6 ? 1 + 0.35 * (e / 0.6) : 1.35 * (1 - (e - 0.6) / 0.4);
          it.root.scale.setScalar(scales[i] * Math.max(0.001, pop));
          it.root.rotation.y += 0.25;
        });
      },
      onComplete: () => {
        this.particles.burst(center, { count: 32 });
        for (const it of items) {
          this.trayGroup.remove(it.root);
          disposeGood(it.root);
        }
        this.busy--;
        this.score += CONFIG.POINTS_PER_MATCH;
        if (this.events.onScore) this.events.onScore(this.score);
        Feedback.vibrate([15, 30, 25]);
        Feedback.play('match');
        if (this.events.onMatch) this.events.onMatch();
        this._evaluate();
      },
    });
  }

  _evaluate() {
    if (this.state !== 'playing') return;
    const flying = this.tray.some((i) => i.state === 'flying');
    if (this.boardItems.length === 0 && this.tray.length === 0 && this.busy === 0) {
      this._win();
    } else if (this.tray.length >= CONFIG.TRAY_SLOTS && !flying) {
      this._lose();
    }
  }

  _win() {
    this.state = 'won';
    for (let i = 0; i < 5; i++) {
      tween({
        duration: 0.01, delay: i * 0.12,
        onComplete: () => this.particles.burst(
          new THREE.Vector3((Math.random() - 0.5) * 6, 2 + Math.random() * 2, Math.random() * 4 - 1),
          { count: 40, speed: 5.5, life: 1.2, size: 0.32 }
        ),
      });
    }
    tween({ duration: 0.01, delay: 0.9, onComplete: () => this.events.onWin && this.events.onWin({ score: this.score, level: this.level, stars: this.stars() }) });
  }

  stars() {
    return this.maxTray <= 5 ? 3 : this.maxTray === 6 ? 2 : 1;
  }

  _lose() {
    this.state = 'lost';
    // Tray wobble to show it is full
    for (const it of this.tray) {
      const y0 = it.root.position.y;
      tween({ duration: 0.4, easing: ease.linear, onUpdate: (e) => { it.root.position.y = y0 + Math.abs(Math.sin(e * Math.PI * 3)) * 0.25 * (1 - e); } });
    }
    tween({ duration: 0.01, delay: 0.8, onComplete: () => this.events.onLose && this.events.onLose({ score: this.score, level: this.level }) });
  }

  _emitRemaining() {
    if (this.events.onRemaining) this.events.onRemaining(this.boardItems.length + this.tray.length);
  }

  // ---------- Power-ups (return true if they did something) ----------

  // Put the most recent goods back on the board
  undo() {
    if (this.state !== 'playing') return false;
    let item = null;
    for (let i = this.history.length - 1; i >= 0; i--) {
      const it = this.history[i];
      if (it.state === 'tray') { item = it; this.history.splice(i, 1); break; }
      if (it.state === 'flying') return false;
    }
    if (!item) return false;
    this.tray.splice(this.tray.indexOf(item), 1);
    item.state = 'returning';
    this.busy++;
    const root = item.root;
    const from = root.position.clone();
    const qFrom = root.quaternion.clone();
    const qTo = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, item.yaw, 0));
    const s0 = root.scale.x;
    tween({
      duration: 0.5, easing: ease.inOutCubic,
      onUpdate: (e) => {
        root.position.set(from.x + (item.x - from.x) * e, from.y + (item.y - from.y) * e + Math.sin(e * Math.PI) * 2, from.z + (item.z - from.z) * e);
        root.quaternion.slerpQuaternions(qFrom, qTo, e);
        root.scale.setScalar(s0 + (item.baseScale - s0) * e);
      },
      onComplete: () => {
        this.trayGroup.remove(root);
        this.boardGroup.add(root);
        item.state = 'board';
        this.boardItems.push(item);
        this.busy--;
        this.updateBlocked(true);
        this._emitRemaining();
      },
    });
    return true;
  }

  // Swap the places of all goods left on the board
  shuffle() {
    if (this.state !== 'playing') return false;
    const items = this.boardItems.filter((i) => i.state === 'board');
    if (items.length < 2) return false;
    const slots = items.map((i) => ({ x: i.x, y: i.y, z: i.z, yaw: i.yaw }));
    for (let i = slots.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [slots[i], slots[j]] = [slots[j], slots[i]];
    }
    items.forEach((it, k) => {
      const s = slots[k];
      const from = it.root.position.clone();
      const yawFrom = it.root.rotation.y;
      it.x = s.x; it.y = s.y; it.z = s.z; it.yaw = s.yaw;
      tween({
        duration: 0.6, easing: ease.inOutCubic,
        onUpdate: (e) => {
          it.root.position.set(from.x + (s.x - from.x) * e, from.y + (s.y - from.y) * e + Math.sin(e * Math.PI) * 1.5, from.z + (s.z - from.z) * e);
          it.root.rotation.y = yawFrom + (s.yaw - yawFrom) * e;
        },
      });
    });
    this.history = []; // old positions no longer valid for undo
    this.updateBlocked();
    return true;
  }

  // Make the goods that would help most pulse for a moment
  hint() {
    if (this.state !== 'playing') return false;
    const free = this.boardItems.filter((i) => i.state === 'board' && !i.blocked);
    if (!free.length) return false;
    const inTray = {};
    for (const t of this.tray) inTray[t.type] = (inTray[t.type] || 0) + 1;
    const freeCount = {};
    for (const f of free) freeCount[f.type] = (freeCount[f.type] || 0) + 1;
    const score = (i) => (inTray[i.type] || 0) * 10 + freeCount[i.type];
    free.sort((a, b) => score(b) - score(a));
    const type = free[0].type;
    const need = Math.max(1, 3 - (inTray[type] || 0));
    const until = this.engine.time + 3;
    free.filter((i) => i.type === type).slice(0, need).forEach((i) => { i.hintUntil = until; });
    return true;
  }

  // ---------- Per-frame ----------

  update(dt) {
    this.world.updateTrayLight(this.tray.length, this.engine.time);
    // Tray items glide to their slot and spin gently
    for (let i = 0; i < this.tray.length; i++) {
      const it = this.tray[i];
      if (it.state !== 'tray') continue;
      const target = this.world.slotPosition(i, TMP);
      const k = 1 - Math.exp(-dt * 16);
      it.root.position.lerp(target, k);
      it.root.rotateY(dt * 1.6);
    }
    // Smoothly dim / un-dim goods that are covered
    for (const it of this.boardItems) {
      if (Math.abs(it.dim - it.dimTarget) > 0.002) {
        it.dim += (it.dimTarget - it.dim) * (1 - Math.exp(-dt * 12));
        setDim(it.root, it.dim);
      }
      if (this.attract) it.root.rotation.y += dt * 0.4;
      if (it.hintUntil) {
        if (this.engine.time < it.hintUntil) {
          it.root.scale.setScalar(it.baseScale * (1.12 + 0.1 * Math.sin(this.engine.time * 12)));
        } else {
          it.hintUntil = 0;
          it.root.scale.setScalar(it.baseScale);
        }
      }
    }
  }
}
