// Handles every on-screen menu / HUD element (plain HTML on top of the 3D canvas).
const $ = (id) => document.getElementById(id);

export class UI {
  constructor() {
    this.screens = {
      home: $('screen-home'),
      pause: $('screen-pause'),
      win: $('screen-win'),
      lose: $('screen-lose'),
    };
    this.hud = $('hud');
    this.handlers = {};
  }

  on(handlers) {
    this.handlers = handlers;
    const bind = (id, fn) => $(id).addEventListener('click', () => this.handlers[fn] && this.handlers[fn]());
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
  }

  _show(name) { this.screens[name].classList.remove('hidden'); }
  _hide(name) { this.screens[name].classList.add('hidden'); }

  hideLoading() { const l = $('loading'); l.classList.add('hidden'); setTimeout(() => l.remove(), 600); }

  showHome(level) {
    $('home-level').textContent = level;
    this.hud.classList.add('hidden');
    this._show('home');
  }

  showHud() {
    this._hide('home');
    this.hideAllOverlays();
    this.hud.classList.remove('hidden');
  }

  showPause() { this._show('pause'); }
  hidePause() { this._hide('pause'); }

  hideAllOverlays() {
    this._hide('pause');
    this._hide('win');
    this._hide('lose');
  }

  showWin({ level, score, earned }) {
    $('win-level').textContent = level;
    $('win-score').textContent = score;
    $('win-coins').textContent = '+' + earned;
    const stars = this.screens.win.querySelectorAll('.star');
    stars.forEach((s, i) => { s.classList.remove('on'); setTimeout(() => s.classList.add('on'), 350 + i * 250); });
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
  setCoins(n) { $('hud-coins').textContent = n; $('home-coins').textContent = n; }
  setLevel(n) { $('hud-level').textContent = n; }
}
