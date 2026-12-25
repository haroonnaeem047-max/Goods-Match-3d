import { CONFIG } from '../config.js';
import { GOODS } from '../engine/GoodsFactory.js';

// Deterministic random numbers: the same level number always makes the same level.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle(arr, rng) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

// Everything that grows with the level number
export function levelSetup(level) {
  const slots = Math.min(10, 7 + Math.floor((level - 1) / 12));       // tray: 7 -> 10
  return {
    slots,
    double: level >= 15,                                                // small inner belt
    speed: Math.min(3.0, 1.9 + 0.025 * (level - 1)),                    // outer belt units/s
    interval: Math.max(0.62, 0.95 - 0.008 * (level - 1)),               // seconds between goods
    wave: Math.max(3, Math.floor((slots - 1) / 2)),                     // goods types per wave
  };
}

export function difficulty(level) {
  return {
    typeCount: Math.min(GOODS.length, 5 + Math.floor((level - 1) * 0.5)),
    triples: Math.min(26, 8 + Math.floor(level - 1)),
  };
}

// Returns { level, sequence: [{type, lane}], ...levelSetup }
// Goods arrive on the conveyor belt in waves of a few triples. Picking every
// good as it arrives always works (a wave never needs more tray slots than
// the tray has), so every level is solvable.
export function generateLevel(level, available = null) {
  const rng = mulberry32(level * 7919 + 13);
  const setup = levelSetup(level);
  const ORDER = [12, 8, 5, 6, 14, 7, 10, 9, 4, 1, 13, 3, 11, 2, 0];
  const have = available && available.length ? available : ORDER;
  const { typeCount: want, triples } = difficulty(level);
  const typeCount = Math.min(want, have.length);
  // easy, clearly different goods first; goods from bought packs are mixed in early
  const base = ORDER.filter((i) => have.includes(i));
  const extras = shuffle(have.filter((i) => !ORDER.includes(i)), rng);
  const head = shuffle(base.slice(0, 3), rng);
  const rest = shuffle(base.slice(3), rng);
  const pool = head.slice();
  while (rest.length || extras.length) {
    if (extras.length) pool.push(extras.pop());
    if (rest.length) pool.push(rest.pop());
  }
  const typeIds = pool.slice(0, typeCount);

  let bag = [];
  const list = [];
  for (let t = 0; t < triples; t++) {
    if (!bag.length) bag = shuffle(typeIds.slice(), rng);
    list.push(bag.pop());
  }
  const wave = Math.min(setup.wave, typeCount);
  const types = [];
  for (let i = 0; i < list.length; i += wave) {
    const part = [];
    for (const type of list.slice(i, i + wave)) part.push(type, type, type);
    types.push(...shuffle(part, rng));
  }
  // every third good rides the small inner belt (when it is switched on)
  const sequence = types.map((type, i) => ({ type, lane: setup.double && i % 3 === 2 ? 1 : 0 }));
  return { level, sequence, ...setup };
}
