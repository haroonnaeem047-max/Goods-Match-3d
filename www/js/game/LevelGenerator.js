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

export function difficulty(level) {
  return {
    typeCount: Math.min(GOODS.length, 4 + Math.floor((level - 1) * 0.6)),
    triples: Math.min(22, 8 + Math.floor(level - 1)),
    layers: level < 3 ? 2 : level < 8 ? 3 : 4,
  };
}

// Returns { level, sequence: [type...], speed }
// Goods arrive on the conveyor belt in the order of `sequence`. They come in
// small "waves" (a few triples each), so picking every good as it arrives always
// works (the tray never needs more than 6 slots): every level is solvable.
export function generateLevel(level) {
  const rng = mulberry32(level * 7919 + 13);
  const { typeCount, triples } = difficulty(level);
  const ORDER = [12, 8, 5, 6, 14, 7, 10, 9, 4, 1, 13, 3, 11, 2, 0];
  const pool = shuffle(ORDER.slice(0, 8), rng).concat(shuffle(ORDER.slice(8), rng));
  const typeIds = pool.slice(0, typeCount);

  let bag = [];
  const list = [];
  for (let t = 0; t < triples; t++) {
    if (!bag.length) bag = shuffle(typeIds.slice(), rng);
    list.push(bag.pop());
  }
  const wave = level < 3 ? 2 : 3; // at most 3 types per wave: picking everything as it comes never overfills the tray
  const sequence = [];
  for (let i = 0; i < list.length; i += wave) {
    const part = [];
    for (const type of list.slice(i, i + wave)) part.push(type, type, type);
    sequence.push(...shuffle(part, rng));
  }
  const speed = Math.min(3.8, 2.1 + 0.06 * (level - 1));
  return { level, sequence, speed };
}
