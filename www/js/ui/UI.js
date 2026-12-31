import { Storage, today } from '../game/Storage.js';
import * as R from '../game/Rewards.js';
import { Feedback } from '../engine/Feedback.js';
import * as Packs from '../game/Packs.js';
import { Ads } from '../game/Ads.js';
import { GOODS } from '../engine/GoodsFactory.js';

// Handles every on-screen menu / HUD element (plain HTML on top of the 3D canvas).
const $ = (id) => document.getElementById(id);
const MODALS = ['pause', 'win', 'lose', 'daily', 'spin', 'missions', 'shop', 'packs', 'settings', 'levels'];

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
    bind('btn-mode-time', 'modeTime');
    bind('btn-mode-daily', 'modeDaily');
    bind('btn-mode-relax', 'modeRelax');
    bind('btn-pause', 'pause');
    bind('btn-resume', 'resume');
    bind('btn-hud-restart', 'restart');
    bind('btn-pause-restart', 'restart');
    bind('btn-pause-home', 'home');
    bind('btn-next', 'next');
    bind('btn-win-home', 'home');
    bind('btn-revive', 'revive');
    bind('btn-retry', 'restart');
    bind('btn-lose-home', 'home');

    $('pu-undo').addEventListener('click', () => call('powerup', 'undo'));
    $('pu-shuffle').addEventListener('click', () => call('powerup', 'shuffle'));
    $('pu-hint').addEventListener('click', () => call('powerup', 'hint'));

    $('btn-open-daily').addEventListener('click', () => { Feedback.play('click'); this.openDaily(); });
    $('btn-open-spin').addEventListener('click', () => { Feedback.play('click'); this.openSpin(); });
    $('btn-open-missions').addEventListener('click', () => { Feedback.play('click'); this.openMissions(); });
    $('btn-open-packs').addEventListener('click', () => { Feedback.play('click'); this.openPacks(); });
    const plus = $('btn-coin-plus'); if (plus) plus.addEventListener('click', () => { Feedback.play('click'); this.openShop(); });
    $('btn-open-shop').addEventListener('click', () => { Feedback.play('click'); this.openShop(); });
    $('btn-open-settings').addEventListener('click', () => { Feedback.play('click'); this.openSettings(); });
    $('btn-open-levels').addEventListener('click', () => { Feedback.play('click'); this.openLevels(); });

    document.querySelectorAll('[data-close]').forEach((b) =>
      b.addEventListener('click', () => { Feedback.play('click'); this.closeModal(b.dataset.close); }));

    $('btn-daily-claim').addEventListener('click', () => this._claimDaily());
    $('btn-spin').addEventListener('click', () => this._spin());
    $('btn-spin-ad').addEventListener('click', () => this._spinAd());
    setInterval(() => this._tickTimers(), 1000);
    $('tg-sound').addEventListener('click', () => this._toggle('sound'));
    $('tg-vibration').addEventListener('click', () => this._toggle('vibration'));
  }

  // ---------- basic show / hide ----------
  _show(name) { this.screens[name].classList.remove('hidden'); this._syncRender(); }
  _hide(name) { this.screens[name].classList.add('hidden'); this._syncRender(); }
  // Stop drawing the 3D scene while a menu is open (it is hidden behind it anyway)
  _syncRender() {
    const eng = window.gm3d && window.gm3d.engine;
    if (!eng) return;
    eng.renderPaused = MODALS.some((m) => this.screens[m] && !this.screens[m].classList.contains('hidden'));
  }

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

  // keep the splash on screen at least ~1.6 s so it looks intentional, not a flash
  hideLoading() {
    const l = $('loading');
    const wait = Math.max(0, 1700 - performance.now());
    setTimeout(() => { l.classList.add('hidden'); setTimeout(() => l.remove(), 700); }, wait);
  }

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
    $('dot-challenge').classList.toggle('on', Storage.data.modes.dailyDay !== today());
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

  // opts.title / opts.sub / opts.scoreLabel / opts.nextLabel customise the panel for game modes
  showWin({ level, score, earned, stars, title = null, sub = '', scoreLabel = 'Score', nextLabel = 'Next Level' }) {
    const t = $('win-title');
    if (title) t.textContent = title; else t.innerHTML = 'Level <span id="win-level">' + level + '</span> Clear!';
    const subEl = $('win-sub'); subEl.textContent = sub; subEl.hidden = !sub;
    $('win-score-label').textContent = scoreLabel;
    $('btn-next').textContent = nextLabel;
    this.screens.win.querySelector('.stars').style.display = stars ? '' : 'none';
    $('win-score').textContent = score;
    $('win-coins').textContent = '+' + earned;
    const els = this.screens.win.querySelectorAll('.star');
    els.forEach((s, i) => {
      s.classList.remove('on');
      if (i < stars) setTimeout(() => { s.classList.add('on'); Feedback.play('tick'); }, 350 + i * 250);
    });
    this._show('win');
  }

  showLose({ level, score, canRevive = false, label = 'Level' }) {
    $('btn-revive').classList.toggle('hidden', !canRevive);
    $('lose-level-label').textContent = label;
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
  // coins count up smoothly and the pill gives a little bounce
  setCoins(n) {
    $('shop-coins').textContent = n;
    const from = this._coins == null ? n : this._coins;
    this._coins = n;
    const els = [$('hud-coins'), $('home-coins')];
    cancelAnimationFrame(this._coinRaf);
    if (from === n) { els.forEach((e) => { e.textContent = n; }); return; }
    const t0 = performance.now(), dur = 600;
    const step = (t) => {
      const k = Math.min(1, (t - t0) / dur);
      const v = Math.round(from + (n - from) * (1 - (1 - k) * (1 - k)));
      els.forEach((e) => { e.textContent = v; });
      if (k < 1) this._coinRaf = requestAnimationFrame(step);
    };
    this._coinRaf = requestAnimationFrame(step);
    els.forEach((e) => { const p = e.parentElement; p.classList.remove('coin-bump'); void p.offsetWidth; p.classList.add('coin-bump'); });
  }
  setLevel(n) { $('hud-level').textContent = n; }
  // HUD badge: "LEVEL 5" normally, or a mode name ("TIME ATTACK") with no number
  setModeLabel(label, num = '') { $('hud-label').textContent = label; $('hud-level').textContent = num; }
  setTimer(sec) {
    const w = $('hud-timer-wrap');
    w.classList.toggle('hidden', sec < 0);
    if (sec < 0) return;
    $('hud-timer').textContent = Math.ceil(sec);
    w.classList.toggle('low', sec <= 10);
  }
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
    btn.textContent = s.canClaim ? 'Claim' : 'Next reward in ' + R.fmtTime(s.wait);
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
    this._spinButtons();
    $('spin-result').textContent = R.canFreeSpin() ? '1 free spin every 24 hours!' : 'Free spin used. Watch an ad to spin again!';
    this._show('spin');
  }

  _spinButtons() {
    const free = R.canFreeSpin();
    const b = $('btn-spin');
    b.disabled = !free || this.spinning;
    b.textContent = free ? 'SPIN' : 'Free spin in ' + R.fmtTime(R.spinWait());
    $('btn-spin-ad').classList.toggle('hidden', free);
    $('btn-spin-ad').disabled = this.spinning;
  }

  // Once a second: refresh countdown texts of open menus
  _tickTimers() {
    const open = (n) => this.screens[n] && !this.screens[n].classList.contains('hidden');
    if (open('spin') && !this.spinning) {
      const was = $('btn-spin-ad').classList.contains('hidden');
      this._spinButtons();
      if (was !== R.canFreeSpin()) $('spin-result').textContent = R.canFreeSpin() ? 'Your free spin is ready!' : $('spin-result').textContent;
    }
    if (open('daily')) {
      const s = R.dailyStatus();
      const btn = $('btn-daily-claim');
      btn.disabled = !s.canClaim;
      btn.textContent = s.canClaim ? 'Claim' : 'Next reward in ' + R.fmtTime(s.wait);
    }
    if (open('missions')) $('missions-timer').textContent = 'New missions in ' + R.fmtTime(R.missionsWait());
    if (open('home')) this.refreshHome();
  }

  async _spinAd() {
    if (this.spinning) return;
    const btn = $('btn-spin-ad');
    btn.disabled = true;
    const ok = await Ads.showRewarded();
    if (!ok) {
      if (Ads.lastError && Ads.lastError !== 'closed-early') this.toast('Ad not available right now. Try again later');
      btn.disabled = false;
      return;
    }
    this._spin(true);
  }

  _spin(viaAd = false) {
    if (this.spinning) return;
    const idx = R.spinWheel(viaAd === true);
    if (idx < 0) return;
    this.spinning = true;
    $('btn-spin').disabled = true;
    $('btn-spin-ad').disabled = true;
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
      this._spinButtons();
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
        <div class="bar"><i style="width:${Math.min(100, Math.round((m.progress / m.target) * 100))}%"></i></div></div>`;
      const b = document.createElement('button');
      b.className = 'mini';
      b.textContent = m.claimed ? 'Done' : (m.id === 'ad' && !done ? '▶ Watch' : 'Claim');
      b.disabled = m.claimed || (!done && m.id !== 'ad');
      b.addEventListener('click', async () => {
        if (m.id === 'ad' && !done) {
          b.disabled = true;
          const ok = await Ads.showRewarded();
          if (!ok && Ads.lastError && Ads.lastError !== 'closed-early') this.toast('Ad not available right now. Try again later');
          this.openMissions();
          return;
        }
        const rw = R.claimMission(i);
        if (rw) { Feedback.play('coin'); this.toast('You got ' + R.describe(rw) + '!'); this.setCoins(Storage.data.coins); this.openMissions(); }
      });
      row.appendChild(b);
      list.appendChild(row);
    });
    $('missions-timer').textContent = 'New missions in ' + R.fmtTime(R.missionsWait());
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
      const ad = document.createElement('button');
      ad.className = 'mini';
      ad.textContent = '▶ Ad x1';
      ad.addEventListener('click', async () => {
        ad.disabled = true;
        const ok = await Ads.showRewarded();
        if (!ok) {
          if (Ads.lastError && Ads.lastError !== 'closed-early') this.toast('Ad not available right now. Try again later');
          ad.disabled = false;
          return;
        }
        R.buyWithAd(it.id);
        Feedback.play('powerup');
        this.toast(it.name.replace(/ x\d+/, '') + ' x1 added!');
        this.setPowerups();
        this.openShop();
      });
      const box = document.createElement('div');
      box.style.cssText = 'display:flex;gap:6px;flex-direction:column';
      box.append(b, ad);
      row.appendChild(box);
      list.appendChild(row);
    });
    this._show('shop');
  }

  // ---------- Goods packs ----------
  openPacks() {
    const list = $('packs-list');
    list.innerHTML = '';
    for (const p of Packs.PACKS) {
      const st = Packs.status(p.id);
      const names = p.goods.map((i) => GOODS[i].id).join(', ');
      const row = document.createElement('div');
      row.className = 'row pack';
      let info;
      if (p.free) info = 'Free · always unlocked';
      else if (st.unlocked) info = 'Unlocked ✓';
      else info = `Day ${st.days}/${Packs.DAYS_NEEDED} · today ${st.adsToday}/${Packs.ADS_PER_DAY} ads`;
      row.innerHTML = `<span style="font-size:32px">${p.icon}</span><div class="grow">${p.name} <small>${p.goods.length} goods</small><small class="names">${names}</small><div class="bar"><i style="width:${p.free || st.unlocked ? 100 : Math.round(((st.days * Packs.ADS_PER_DAY + (st.adsToday >= Packs.ADS_PER_DAY ? 0 : st.adsToday)) / (Packs.DAYS_NEEDED * Packs.ADS_PER_DAY)) * 100)}%"></i></div><small>${info}</small></div>`;
      if (!p.free && !st.unlocked) {
        const b = document.createElement('button');
        b.className = 'mini';
        if (st.canWatch) b.textContent = `▶ Ad ${st.adsToday + 1}/${Packs.ADS_PER_DAY}`;
        else { b.textContent = 'Tomorrow'; b.disabled = true; }
        b.addEventListener('click', async () => {
          b.disabled = true;
          const r = await Packs.watchAd(p.id);
          if (!r.ok && Ads.lastError && Ads.lastError !== 'closed-early') this.toast('Ad not available right now. Try again later');
          if (r.ok) {
            Feedback.play('powerup');
            if (r.unlocked) this.toast(p.name + ' unlocked! 🎉');
            else if (r.dayDone) this.toast('Day ' + r.st.days + '/' + Packs.DAYS_NEEDED + ' done! Come back tomorrow');
            else this.toast('Ad ' + r.st.adsToday + '/' + Packs.ADS_PER_DAY + ' done');
          }
          this.openPacks();
        });
        row.appendChild(b);
      }
      list.appendChild(row);
    }
    this._show('packs');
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
