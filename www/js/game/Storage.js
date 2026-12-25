import { CONFIG } from '../config.js';

// Saves all progress on the device (localStorage). Works offline.
const defaults = () => ({
  level: 1,
  coins: 0,
  highScore: 0,
  stars: {}, // level number -> best stars (1..3)
  powerups: { undo: 2, shuffle: 2, hint: 2 },
  daily: { lastClaim: '', streak: 0 },
  spin: { lastFree: '' },
  missions: { date: '', list: [] },
  settings: { sound: true, vibration: true },
  stats: { matches: 0, levelsCleared: 0 },
  packs: { unlocked: [], progress: {} },
});

function merge(base, src) {
  if (!src || typeof src !== 'object') return base;
  for (const k of Object.keys(base)) {
    const b = base[k];
    if (!(k in src)) continue;
    if (b && typeof b === 'object' && !Array.isArray(b)) {
      // empty object = free-form map (like stars): take it as is
      base[k] = Object.keys(b).length === 0 && typeof src[k] === 'object' ? src[k] : merge(b, src[k]);
    } else if (typeof src[k] === typeof b || Array.isArray(b)) {
      base[k] = src[k];
    }
  }
  return base;
}

const pad = (n) => String(n).padStart(2, '0');
const fmt = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const today = () => fmt(new Date());
export const yesterday = () => { const d = new Date(); d.setDate(d.getDate() - 1); return fmt(d); };

export const Storage = {
  data: defaults(),

  load() {
    this.data = defaults();
    try {
      const raw = localStorage.getItem(CONFIG.SAVE_KEY);
      if (raw) merge(this.data, JSON.parse(raw));
    } catch (_) { this.data = defaults(); }
    return this.data;
  },

  save() {
    try { localStorage.setItem(CONFIG.SAVE_KEY, JSON.stringify(this.data)); } catch (_) { /* ignore */ }
  },
};
