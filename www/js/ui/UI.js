import { Storage } from '../game/Storage.js';
import * as R from '../game/Rewards.js';
import { Feedback } from '../engine/Feedback.js';

// Handles every on-screen menu / HUD element (plain HTML on top of the 3D canvas).
const $ = (id) => document.getElementById(id);
const MODALS = ['pause', 'win', 'lose', 'daily', 'spin', 'missions', 'shop', 'settings', 'levels'];

export class UI {
  constructor() {
    this.screens = { home: $('screen-home') };
    MODALS.forEach((m) => { this.screens[m] = $('screen-' + m); });
    this.hud = $('hud');
    this.handlers = {};
    this.spinning = false;
    this.wheelRot = 0;
    this._drawWheel();
  }

  on(handlers) {
    this.handlers = handlers;
    const call = (fn, ...a) => this.handlers[fn] && this.handlers[fn](...a);
    const bind = (id, fn) => $(id).addEventListener('click', () => { Feedback.play('click'); call(fn); });

    bind('btn-play', 'play');
    bind('btn-pause', 'pause');
    bind('btn-resume', 'resume');
    bind('btn-hud-restart', 'restart');
    bind('btn-pause-restart', 'restart');
    bind('btn-pause-home', 'home');
    bind('btn-next', 'next');
    bind('btn-win-home', 'home');
    bind('btn-retry', 'restart');
    bind('btn-lose-home', 'home');

    $('pu-undo').addEventListener('click', () => call('powerup', 'undo'));
    $('pu-shuffle').addEventListener('click', () => call('powerup', 'shuffle'));
    $('pu-hint').addEventListener('click', () => call('powerup', 'hint'));

    $('btn-open-daily').addEventListener('click', () => { Feedback.play('click'); this.openDaily(); });
    $('btn-open-spin').addEventListener('click', () => { Feedback.play('click'); this.openSpin(); });
    $('btn-open-missions').addEventListener('click', () => { Feedback.play('click'); this.openMissions(); });
    $('btn-open-shop').addEventListener('click', () => { Feedback.play('click'); this.openShop(); });
    $('btn-open-settings').addEventListener('click', () => { Feedback.play('click'); this.openSettings(); });
    $('btn-open-levels').addEventListener('click', () => { Feedback.play('click'); this.openLevels(); });

    document.querySelectorAll('[data-close]').forEach((b) =>
      b.addEventListener('click', () => { Feedback.play('click'); this.closeModal(b.dataset.close); }));

    $('btn-daily-claim').addEventListener('click', () => this._claimDaily());
    $('btn-spin').addEventListener('click', () => this._spin());
    $('tg-sound').addEventListener('click', () => this._toggle('sound'));
    $('tg-vibration').addEventListener('click', () => this._toggle('vibration'));
  }

  // ---------- basic show / hide ----------
  _show(name) { this.screens[name].classList.remove('hidden'); }
  _hide(name) { this.screens[name].classList.add('hidden'); }

  closeModal(name) {
    if (name === 'spin' && this.spinning) return; // let the wheel finish
    this._hide(name);
    this.refreshHome();
    if (this.handlers.modalClosed) this.handlers.modalClosed(name);
  }

  toast(msg) {
    const t = $('toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(this._tt);
    this._tt = setTimeout(() => t.classList.remove('show'), 1800);
  }

  hideLoading() { const l = $('loading'); l.classList.add('hidden'); setTimeout(() => l.remove(), 600); }

  showHome(level) {
    $('home-level').textContent = level;
    this.hud.classList.add('hidden');
    this._show('home');
    this.refreshHome();
  }

  refreshHome() {
    $('dot-daily').classList.toggle('on', R.dailyStatus().canClaim);
    $('dot-spin').classList.toggle('on', R.canFreeSpin());
    $('dot-missions').classList.toggle('on', R.hasMissionToClaim());
    this.setCoins(Storage.data.coins);
  }

  showHud() {
    this._hide('home');
    this.hideAllOverlays();
    this.hud.classList.remove('hidden');
    this.setPowerups();
  }

  showPause() { this._show('pause'); }
  hidePause() { this._hide('pause'); }

  hideAllOverlays() {
    MODALS.forEach((m) => this._hide(m));
  }

  showWin({ level, score, earned, stars }) {
    $('win-level').textContent = level;
    $('win-score').textContent = score;
    $('win-coins').textContent = '+' + earned;
    const els = this.screens.win.querySelectorAll('.star');
    els.forEach((s, i) => {
      s.classList.remove('on');
      if (i < stars) setTimeout(() => { s.classList.add('on'); Feedback.play('tick'); }, 350 + i * 250);
    });
    this._show('win');
  }

  showLose({ level, score }) {
    $('lose-level').textContent = level;
    $('lose-score').textContent = score;
    this._show('lose');
  }

  setScore(v) {
    const el = $('hud-score');
    el.textContent = v;
    el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump');
  }
  setRemaining(n) { $('hud-remaining').textContent = n; }
  setCoins(n) {
    $('hud-coins').textContent = n;
    $('home-coins').textContent = n;
    $('shop-coins').textContent = n;
  }
  setLevel(n) { $('hud-level').textContent = n; }
  setPowerups() {
    for (const k of ['undo', 'shuffle', 'hint']) {
      const n = Storage.data.powerups[k];
      const el = $(`pu-${k}-n`);
      el.textContent = n > 0 ? n : '+';
      el.classList.toggle('zero', n <= 0);
    }
  }

  // ---------- Daily reward ----------
  openDaily() {
    const s = R.dailyStatus();
    const grid = $('daily-grid');
    grid.innerHTML = '';
    R.DAY_REWARDS.forEach((rw, i) => {
      const d = document.createElement('div');
      const icon = rw.powerup ? { undo: '↶', shuffle: '❄️', hint: '💡' }[rw.powerup] : '🪙';
      const amt = rw.coins ? `${rw.coins}` + (rw.powerup ? ` +${rw.n}${icon}` : '') : `x${rw.n}`;
      d.className = 'day' + (i === 6 ? ' big' : '');
      if (s.canClaim && i === s.nextIndex) d.classList.add('today');
      else if (i <= s.claimedUpTo) d.classList.add('done');
      d.innerHTML = `Day ${i + 1}<span class="d-ico">${i === 6 ? '🎁' : icon}</span><span class="d-amt">${amt}</span>`;
      grid.appendChild(d);
    });
    const btn = $('btn-daily-claim');
    btn.disabled = !s.canClaim;
    btn.textContent = s.canClaim ? 'Claim' : 'Come back tomorrow';
    this._show('daily');
  }

  _claimDaily() {
    const reward = R.claimDaily();
    if (!reward) return;
    Feedback.play('coin');
    Feedback.vibrate(30);
    this.toast('You got ' + R.describe(reward) + '!');
    this.setCoins(Storage.data.coins);
    this.openDaily();
    this.refreshHome();
  }

  // ---------- Spin wheel ----------
  _drawWheel() {
    const c = $('wheel');
    const g = c.getContext('2d');
    const n = R.WHEEL.length, r = c.width / 2, step = (Math.PI * 2) / n;
    R.WHEEL.forEach((seg, i) => {
      const a0 = -Math.PI / 2 + i * step;
      g.beginPath(); g.moveTo(r, r); g.arc(r, r, r - 4, a0, a0 + step); g.closePath();
      g.fillStyle = seg.color; g.fill();
      g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 5; g.stroke();
      g.save();
      g.translate(r, r); g.rotate(a0 + step / 2);
      g.fillStyle = '#3a1d7a'; g.font = '900 64px "Trebuchet MS", sans-serif';
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(seg.label, r * 0.66, 0);
      g.restore();
    });
    g.beginPath(); g.arc(r, r, 38, 0, Math.PI * 2); g.fillStyle = '#fff'; g.fill();
    g.beginPath(); g.arc(r, r, 28, 0, Math.PI * 2); g.fillStyle = '#7e57c2'; g.fill();
  }

  openSpin() {
    const free = R.canFreeSpin();
    $('btn-spin').disabled = !free;
    $('btn-spin').textContent = free ? 'SPIN' : 'Come back tomorrow';
    $('spin-result').textContent = free ? '1 free spin every day!' : 'You already used today\'s spin.';
    this._show('spin');
  }

  _spin() {
    if (this.spinning) return;
    const idx = R.spinWheel();
    if (idx < 0) return;
    this.spinning = true;
    $('btn-spin').disabled = true;
    const n = R.WHEEL.length, seg = 360 / n;
    const jitter = (Math.random() - 0.5) * seg * 0.7;
    const target = 360 * 5 - (idx * seg + seg / 2) + jitter;
    this.wheelRot = Math.ceil(this.wheelRot / 360) * 360 + target;
    const wheel = $('wheel');
    wheel.style.transform = `rotate(${this.wheelRot}deg)`;
    let ticks = 0;
    const tk = setInterval(() => { if (++ticks < 28) Feedback.play('tick'); }, 140);
    const done = () => {
      clearInterval(tk);
      wheel.removeEventListener('transitionend', done);
      this.spinning = false;
      const reward = R.WHEEL[idx].reward;
      Feedback.play(reward.coins ? 'coin' : 'powerup');
      Feedback.vibrate([20, 40, 30]);
      $('spin-result').textContent = 'You won ' + R.describe(reward) + '!';
      $('btn-spin').textContent = 'Come back tomorrow';
      this.setCoins(Storage.data.coins);
      this.refreshHome();
    };
    wheel.addEventListener('transitionend', done);
  }

  // ---------- Missions ----------
  openMissions() {
    const list = $('missions-list');
    list.innerHTML = '';
    R.ensureMissions().forEach((m, i) => {
      const row = document.createElement('div');
      row.className = 'row';
      const done = m.progress >= m.target;
      row.innerHTML = `<div class="grow">${m.text}<small>${m.progress}/${m.target} · Reward: ${R.describe(m.reward)}</small>
        <div class="bar"><i style="width:${Math.round((m.progress / m.target) * 100)}%"></i></div></div>`;
      const b = document.createElement('button');
      b.className = 'mini';
      b.textContent = m.claimed ? 'Done' : 'Claim';
      b.disabled = m.claimed || !done;
      b.addEventListener('click', () => {
        const rw = R.claimMission(i);
        if (rw) { Feedback.play('coin'); this.toast('You got ' + R.describe(rw) + '!'); this.setCoins(Storage.data.coins); this.openMissions(); }
      });
      row.appendChild(b);
      list.appendChild(row);
    });
    this._show('missions');
  }

  // ---------- Shop ----------
  openShop() {
    const list = $('shop-list');
    list.innerHTML = '';
    $('shop-coins').textContent = Storage.data.coins;
    R.SHOP.forEach((it) => {
      const row = document.createElement('div');
      row.className = 'row';
      row.innerHTML = `<span style="font-size:30px">${it.icon}</span><div class="grow">${it.name}<small>You have: ${Storage.data.powerups[it.id]}</small></div>`;
      const b = document.createElement('button');
      b.className = 'mini';
      b.innerHTML = `🪙 ${it.price}`;
      b.addEventListener('click', () => {
        if (R.buy(it.id)) {
          Feedback.play('powerup');
          this.toast(it.name + ' added!');
          this.setCoins(Storage.data.coins);
          this.setPowerups();
          this.openShop();
        } else {
          Feedback.play('error');
          this.toast('Not enough coins');
        }
      });
      row.appendChild(b);
      list.appendChild(row);
    });
    this._show('shop');
  }

  // ---------- Settings ----------
  openSettings() {
    this._syncToggles();
    this._show('settings');
  }
  _syncToggles() {
    for (const k of ['sound', 'vibration']) {
      const el = $('tg-' + k);
      const on = Storage.data.settings[k];
      el.textContent = on ? 'ON' : 'OFF';
      el.classList.toggle('on', on);
    }
  }
  _toggle(k) {
    Storage.data.settings[k] = !Storage.data.settings[k];
    Storage.save();
    this._syncToggles();
    Feedback.play('click');
    if (k === 'vibration') Feedback.vibrate(30);
  }

  // ---------- Level select ----------
  openLevels() {
    const grid = $('levels-grid');
    grid.innerHTML = '';
    const cur = Storage.data.level;
    const from = Math.max(1, cur - 59);
    for (let n = cur; n >= from; n--) {
      const b = document.createElement('button');
      b.className = 'lv' + (n === cur ? ' cur' : '');
      const st = Storage.data.stars[n] || 0;
      b.innerHTML = `${n}<small>${'★'.repeat(st)}</small>`;
      b.addEventListener('click', () => { Feedback.play('click'); this._hide('levels'); if (this.handlers.playLevel) this.handlers.playLevel(n); });
      grid.appendChild(b);
    }
    this._show('levels');
  }
}
