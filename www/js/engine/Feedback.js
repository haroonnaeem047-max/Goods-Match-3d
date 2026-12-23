import { Storage } from '../game/Storage.js';

// Sound effects (generated with WebAudio, so no audio files are needed) and vibration.
let ctx = null;

function audio() {
  if (!ctx) {
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return null;
    try { ctx = new C(); } catch (_) { return null; }
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur = 0.12, { type = 'sine', vol = 0.18, slide = 0, delay = 0 } = {}) {
  if (!Storage.data.settings.sound) return;
  const c = audio();
  if (!c) return;
  const t = c.currentTime + delay;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g);
  g.connect(c.destination);
  o.start(t);
  o.stop(t + dur + 0.03);
}

const SOUNDS = {
  click: () => tone(700, 0.05, { type: 'square', vol: 0.06 }),
  pick: () => tone(520, 0.09, { type: 'triangle', slide: 420 }),
  error: () => tone(180, 0.14, { type: 'square', vol: 0.07 }),
  match: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.14, { type: 'triangle', delay: i * 0.07 })),
  coin: () => { tone(1200, 0.08, { type: 'triangle' }); tone(1600, 0.14, { type: 'triangle', delay: 0.07 }); },
  powerup: () => tone(400, 0.18, { type: 'sine', slide: 600 }),
  win: () => [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.2, { type: 'triangle', delay: i * 0.1 })),
  lose: () => tone(320, 0.5, { type: 'sawtooth', slide: -220, vol: 0.1 }),
  tick: () => tone(900, 0.03, { type: 'square', vol: 0.04 }),
};

export const Feedback = {
  unlock() { audio(); },
  play(name) { const s = SOUNDS[name]; if (s) s(); },
  vibrate(pattern) {
    if (!Storage.data.settings.vibration || !navigator.vibrate) return;
    try { navigator.vibrate(pattern); } catch (_) { /* ignore */ }
  },
};
