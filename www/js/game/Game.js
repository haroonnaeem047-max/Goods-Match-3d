import * as THREE from '../lib/three.module.js';
import { CONFIG } from '../config.js';
import { createGood, disposeGood } from '../engine/GoodsFactory.js';
import { generateLevel } from './LevelGenerator.js';
import { availableGoods } from './Packs.js';
import { tween, ease, clearTweens } from '../engine/Tween.js';
import { Feedback } from '../engine/Feedback.js';
import { LANES, pathAt } from '../engine/Conveyor.js';

const TMP = new THREE.Vector3();
const P2 = {};
const BELT_Y = 0.62;
const GROUND = new THREE.Plane(new THREE.Vector3(0, 1, 0), -BELT_Y);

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
    this.beltItems = [];
    this.queue = []; // goods still waiting to enter the belt
    this.beltOffset = [0, 0];
    this.beltV = 0;
    this.speed = 1;
    this.interval = 1;
    this.spawnCd = 0;
    this.slots = CONFIG.TRAY_SLOTS;
    this.freezeUntil = 0;
    this.tray = [];
    this.busy = 0; // running match animations
    this.attract = false; // decorative (home screen) mode
    this.history = []; // goods picked, newest last (for Undo)
    this.maxTray = 0; // fullest the tray got this level (for stars)
    this.mode = 'normal'; // normal | time | relax | daily
    this.modeOpts = {};
    this.timeLeft = 0;
    this.timeMatches = 0;
    this._wave = 0;

    engine.onUpdate((dt) => this.update(dt));
    this._bindInput(engine.canvas);
  }

  // ---------- Level lifecycle ----------

  loadLevel(level, { interactive = true, mode = 'normal' } = {}) {
    this.clearLevel();
    this.mode = interactive ? mode : 'normal';
    this.modeOpts = { mode };
    this.level = level;
    this.timeLeft = this.mode === 'time' ? 90 : 0;
    this.timeMatches = 0;
    this._wave = 0;
    this.score = 0;
    this.attract = !interactive;
    this.world.setTheme(level);
    this.history = [];
    this.maxTray = 0;
    this.canRevive = this.mode !== 'time';
    const data = generateLevel(level, availableGoods());
    this.queue = data.sequence.slice();
    this.speed = data.speed * (this.mode === 'time' ? 1.12 : this.mode === 'relax' ? 0.72 : 1);
    this.interval = data.interval;
    this.slots = data.slots;
    this.spawnCd = 0;
    this.beltOffset = [0, 0];
    this.beltV = 0;
    this.freezeUntil = 0;
    this.world.setTraySlots(data.slots);
    this.world.tray.visible = interactive; // the home screen shows only the belt
    this.world.conveyor.setDouble(data.double);
    this.world.conveyor.update(0, 0);
    this.engine.zoom = 1.22;
    tween({ duration: 1.1, easing: ease.outCubic, onUpdate: (e) => { this.engine.zoom = 1.22 - 0.22 * e; } });

    this.state = interactive ? 'playing' : 'idle';
    this.world.conveyor.update(0, 0);
    this._emitRemaining();
    if (this.events.onTime) this.events.onTime(this.mode === 'time' ? this.timeLeft : -1);
    if (this.events.onScore) this.events.onScore(0);
  }

  clearLevel() {
    clearTweens();
    for (const item of [...this.beltItems, ...this.tray]) {
      item.root.parent && item.root.parent.remove(item.root);
      disposeGood(item.root);
    }
    // anything mid-animation (dying) is still a child of trayGroup
    for (const child of [...this.trayGroup.children]) {
      this.trayGroup.remove(child);
      if (child.userData.mats) disposeGood(child);
    }
    this.beltItems = [];
    this.queue = [];
    this.tray = [];
    this.busy = 0;
    this.engine.timeScale = 1;
  }

  // After a loss (and a rewarded ad): put every good that was still in play back
  // in the queue and carry on with the same level and score.
  revive() {
    if (this.state !== 'lost' || !this.canRevive) return false;
    this.canRevive = false;
    const back = [...this.tray, ...this.beltItems].map((it) => ({ type: it.type, lane: it.lane || 0 }));
    const rest = this.queue;
    this.clearLevel();
    this.queue = back.concat(rest);
    this.history = [];
    this.beltV = 0;
    this.freezeUntil = 0;
    this.spawnCd = 0.8;
    this.state = 'playing';
    this._emitRemaining();
    return true;
  }

  restart() {
    this.loadLevel(this.level, { interactive: true, mode: this.mode });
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
    if (this.tray.length >= this.slots) { Feedback.play('error'); return; }
    const rect = this.engine.canvas.getBoundingClientRect();
    this.ndc.set(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1);
    this.engine.camera.updateMatrixWorld();
    this.raycaster.setFromCamera(this.ndc, this.engine.camera);
    // Forgiving tap: find the point on the belt level, take the closest good
    const hit = this.raycaster.ray.intersectPlane(GROUND, TMP);
    if (!hit) return;
    let best = null, bd = 0.85;
    for (const it of this.beltItems) {
      if (it.state !== 'belt' || it.age < 0.25) continue;
      const d = Math.hypot(it.root.position.x - hit.x, it.root.position.z - hit.z);
      if (d < bd) { bd = d; best = it; }
    }
    if (best) this.pick(best);
  }

  // Public so tests / later features (hint) can call it directly
  pick(item) {
    item.state = 'flying';
    this.beltItems.splice(this.beltItems.indexOf(item), 1);
    // Goods ahead of the picked one slip back to close the hole (frees room again)
    for (const o of this.beltItems) {
      if (o.state === 'belt' && o.lane === item.lane && o.s > item.s) o.back = (o.back || 0) + LANES[o.lane].spacing;
    }
    this.trayGroup.add(item.root);

    // Keep identical goods next to each other in the tray
    let at = this.tray.length;
    for (let i = this.tray.length - 1; i >= 0; i--) {
      if (this.tray[i].type === item.type) { at = i + 1; break; }
    }
    this.tray.splice(at, 0, item);
    this.history.push(item);
    item.hintUntil = 0;
    this.maxTray = Math.max(this.maxTray, this.tray.length);
    this._emitRemaining();

    const root = item.root;
    const from = root.position.clone();
    const qFrom = root.quaternion.clone();
    const qTo = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.55, 0, 0));
    const s0 = root.scale.x;
    const s1 = item.baseScale * CONFIG.TRAY_ITEM_SCALE * this.world.trayScale;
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

  // ---------- Rules ----------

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
        this.timeMatches++;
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
    if (this.mode !== 'time' && this.queue.length === 0 && this.beltItems.length === 0 && this.tray.length === 0 && this.busy === 0) {
      this._win();
    } else if (this.tray.length >= this.slots && !flying) {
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

  // Time Attack run is over (time up, tray full or a good was missed)
  _endTime(reason) {
    if (this.state !== 'playing') return;
    this.state = 'won';
    for (const it of this.beltItems) it.state = it.state === 'belt' ? 'leaving' : it.state;
    Feedback.play('win');
    tween({ duration: 0.01, delay: 0.7, onComplete: () => this.events.onTimeEnd && this.events.onTimeEnd({ matches: this.timeMatches, score: this.score, reason }) });
  }

  stars() {
    return this.maxTray <= 5 ? 3 : this.maxTray === 6 ? 2 : 1;
  }

  _lose() {
    if (this.mode === 'time') return this._endTime('Tray full');
    this.state = 'lost';
    // Tray wobble to show it is full
    for (const it of this.tray) {
      const y0 = it.root.position.y;
      tween({ duration: 0.4, easing: ease.linear, onUpdate: (e) => { it.root.position.y = y0 + Math.abs(Math.sin(e * Math.PI * 3)) * 0.25 * (1 - e); } });
    }
    tween({ duration: 0.01, delay: 0.8, onComplete: () => this.events.onLose && this.events.onLose({ score: this.score, level: this.level }) });
  }

  // A good completed a whole lap: everything on the belt rolls away, level failed
  _missLose() {
    if (this.mode === 'time') return this._endTime('Missed a good');
    this.state = 'lost';
    Feedback.play('error');
    Feedback.vibrate([40, 40, 40]);
    for (const it of this.beltItems) {
      const sc0 = it.root.scale.x;
      it.state = 'leaving';
      tween({
        duration: 0.6, easing: ease.inCubic || ease.inOutCubic,
        onUpdate: (e) => { it.root.scale.setScalar(Math.max(0.001, sc0 * (1 - e))); it.root.position.y += 0.04; },
        onComplete: () => this.particles.burst(it.root.position.clone(), { count: 10, speed: 3, life: 0.6 }),
      });
    }
    tween({ duration: 0.01, delay: 1, onComplete: () => this.events.onLose && this.events.onLose({ score: this.score, level: this.level }) });
  }

  _emitRemaining() {
    if (this.events.onRemaining) this.events.onRemaining(this.queue.length + this.beltItems.length + this.tray.length);
  }

  // ---------- Power-ups (return true if they did something) ----------

  // Take the latest good out of the tray; it comes back onto the belt later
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
    this.particles.burst(item.root.position.clone(), { count: 14, speed: 3, life: 0.6 });
    this.trayGroup.remove(item.root);
    disposeGood(item.root);
    this.queue.unshift({ type: item.type, lane: item.lane });
    this._emitRemaining();
    return true;
  }

  // Freeze: the belt (and new goods) stop for a few seconds so you can tap calmly
  shuffle() { return this.freeze(); }
  freeze() {
    if (this.state !== 'playing') return false;
    if (this.engine.time < this.freezeUntil) return false;
    this.freezeUntil = this.engine.time + 5;
    this.particles.burst(new THREE.Vector3(0, 1.5, 0), { count: 36, speed: 4, life: 1, size: 0.3 });
    return true;
  }

  // Make the goods that would help most pulse for a moment
  hint() {
    if (this.state !== 'playing') return false;
    const free = this.beltItems.filter((i) => i.state === 'belt');
    if (!free.length) return false;
    const inTray = {};
    for (const t of this.tray) inTray[t.type] = (inTray[t.type] || 0) + 1;
    const freeCount = {};
    for (const f of free) freeCount[f.type] = (freeCount[f.type] || 0) + 1;
    const score = (i) => (inTray[i.type] || 0) * 10 + freeCount[i.type];
    free.sort((a, b) => score(b) - score(a));
    const type = free[0].type;
    const until = this.engine.time + 3;
    free.filter((i) => i.type === type).forEach((i) => { i.hintUntil = until; });
    return true;
  }

  // ---------- Belt ----------

  _trySpawn() {
    if (!this.queue.length) return;
    const next = this.queue[0];
    const lane = next.lane;
    let minS = Infinity;
    for (const it of this.beltItems) if (it.lane === lane) minS = Math.min(minS, it.s);
    if (minS < LANES[lane].spacing) return;
    this.queue.shift();
    this.spawnCd = this.interval;
    const root = createGood(next.type);
    const item = {
      type: next.type, lane, root, state: 'belt', s: 0, age: 0, hintUntil: 0,
      baseScale: root.userData.baseScale * LANES[lane].scale, yaw: Math.random() * Math.PI * 2,
    };
    root.userData.item = item;
    root.scale.setScalar(0.001);
    this.boardGroup.add(root);
    this.beltItems.push(item);
  }

  // Goods that have a gap behind them glide backwards along the belt
  _slideBack(dt) {
    const list = this.beltItems.filter((i) => i.state === 'belt' && i.back > 0).sort((a, b) => a.s - b.s);
    for (const it of list) {
      let behind = -Infinity;
      for (const o of this.beltItems) if (o !== it && o.lane === it.lane && o.state === 'belt' && o.s < it.s) behind = Math.max(behind, o.s);
      const room = it.s - (behind + LANES[it.lane].spacing * 0.95);
      const d = Math.min(it.back, 3.2 * dt, Math.max(0, room));
      it.s -= d;
      it.back -= d;
      if (room <= 0.001) it.back = 0;
    }
  }

  // ---------- Per-frame ----------

  update(dt) {
    this.world.updateTrayLight(this.tray.length, this.engine.time);
    const running = this.state === 'playing' || this.state === 'idle';
    if (running) {
      const frozen = this.engine.time < this.freezeUntil;
      this.beltV += ((frozen ? 0 : this.speed) - this.beltV) * (1 - Math.exp(-dt * 5));
      const adv = this.beltV * dt;
      this.beltOffset[0] += adv;
      this.beltOffset[1] += adv * LANES[1].speed;
      this.world.conveyor.update(this.beltOffset[0], this.beltOffset[1]);
      for (const it of this.beltItems) it.s += adv * LANES[it.lane].speed;
      this._slideBack(dt);
      // A good that makes a full lap without being picked is lost: level failed
      if (this.mode === 'relax') {
        // relax mode: a good that completes a lap simply keeps riding round
        for (const it of this.beltItems) if (it.state === 'belt' && it.s >= LANES[it.lane].P) it.s -= LANES[it.lane].P;
      } else if (this.state === 'playing' && this.beltItems.some((it) => it.state === 'belt' && it.s >= LANES[it.lane].P)) this._missLose();
      if (this.mode === 'time' && this.state === 'playing') {
        if (this.queue.length < 9) {
          const w = generateLevel(Math.min(this.level, 30) + 3 + (this._wave++ % 12), availableGoods());
          this.queue.push(...w.sequence);
        }
        const before = Math.ceil(this.timeLeft);
        this.timeLeft = Math.max(0, this.timeLeft - dt);
        if (Math.ceil(this.timeLeft) !== before && this.events.onTime) this.events.onTime(this.timeLeft);
        if (this.timeLeft <= 0) this._endTime('Time up');
      }
      if (!frozen) this.spawnCd -= dt;
      if (this.spawnCd <= 0) this._trySpawn();
    }
    for (const it of this.beltItems) {
      if (it.state !== 'belt') continue;
      it.age += dt;
      pathAt(it.s, P2, it.lane);
      const k = Math.min(1, it.age / 0.35);
      const e = 1 - (1 - k) * (1 - k);
      it.root.position.set(P2.x, BELT_Y + (1 - e) * (1 - e) * 1.6, P2.z);
      it.root.rotation.y = it.yaw + this.engine.time * 0.7;
      let sc = it.baseScale * e;
      if (it.s > LANES[it.lane].P - 4 && this.state === 'playing') sc *= 1 + 0.1 * Math.sin(this.engine.time * 16);
      if (it.hintUntil) {
        if (this.engine.time < it.hintUntil) sc *= 1.12 + 0.1 * Math.sin(this.engine.time * 12);
        else it.hintUntil = 0;
      }
      it.root.scale.setScalar(Math.max(0.001, sc));
    }
    // Tray items glide to their slot and spin gently
    for (let i = 0; i < this.tray.length; i++) {
      const it = this.tray[i];
      if (it.state !== 'tray') continue;
      const target = this.world.slotPosition(i, TMP);
      const k = 1 - Math.exp(-dt * 16);
      it.root.position.lerp(target, k);
      it.root.rotateY(dt * 1.6);
    }
  }
}
