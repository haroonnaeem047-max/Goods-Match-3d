import { CONFIG } from '../config.js';

// Saves progress on the device (localStorage). Works offline.
const DEFAULTS = { level: 1, coins: 0, highScore: 0 };

export const Storage = {
  data: { ...DEFAULTS },

  load() {
    try {
      const raw = localStorage.getItem(CONFIG.SAVE_KEY);
      if (raw) this.data = { ...DEFAULTS, ...JSON.parse(raw) };
    } catch (_) { this.data = { ...DEFAULTS }; }
    return this.data;
  },

  save() {
    try { localStorage.setItem(CONFIG.SAVE_KEY, JSON.stringify(this.data)); } catch (_) { /* ignore */ }
  },
};
