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

// Returns { level, items: [{ type, x, y, z, yaw }] }
// PHASE 1: simple growing difficulty. Phase 3 replaces this with the full
// unlimited, guaranteed-solvable generator (same return format).
export function generateLevel(level) {
  const rng = mulberry32(level * 7919 + 13);
  const { typeCount, triples, layers } = difficulty(level);

  // The most colourful / easy to tell apart goods come first
  const ORDER = [12, 8, 5, 6, 14, 7, 10, 9, 4, 1, 13, 3, 11, 2, 0];
  const pool = shuffle(ORDER.slice(0, 8), rng).concat(shuffle(ORDER.slice(8), rng));
  const typeIds = pool.slice(0, typeCount);
  const types = [];
  for (let t = 0; t < triples; t++) {
    const type = typeIds[t % typeCount];
    types.push(type, type, type);
  }
  shuffle(types, rng);
  const total = types.length;

  // How many goods per layer (bottom layer holds the most)
  const weights = layers === 2 ? [0.6, 0.4] : layers === 3 ? [0.45, 0.33, 0.22] : [0.34, 0.28, 0.22, 0.16];
  const counts = weights.map((w) => Math.round(total * w));
  counts[0] += total - counts.reduce((a, b) => a + b, 0);

  const sp = CONFIG.CELL;
  // Use only as much board as needed so the pile always looks full and centered
  const baseRows = Math.max(3, Math.min(CONFIG.GRID_ROWS, Math.ceil((counts[0] * 1.25) / CONFIG.GRID_COLS)));
  const placed = [];
  let k = 0;
  for (let l = 0; l < layers; l++) {
    const odd = l % 2 === 1;
    const cols = odd ? CONFIG.GRID_COLS - 1 : CONFIG.GRID_COLS;
    const rows = odd ? baseRows - 1 : baseRows;
    const cells = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        cells.push({
          x: (c - (cols - 1) / 2) * sp,
          z: (r - (rows - 1) / 2) * sp,
        });
      }
    }
    shuffle(cells, rng);
    const n = Math.min(counts[l], cells.length);
    for (let i = 0; i < n && k < total; i++, k++) {
      const cell = cells[i];
      placed.push({
        type: types[k],
        x: cell.x + (rng() - 0.5) * 0.2,
        z: cell.z + (rng() - 0.5) * 0.2,
        y: 0,
        layer: l,
        yaw: rng() * Math.PI * 2,
      });
    }
  }
  // Any leftovers (only if a layer ran out of cells) go on the bottom layer spots
  while (k < total) {
    placed.push({ type: types[k++], x: (rng() - 0.5) * 5, z: (rng() - 0.5) * 7, y: 0, layer: 0, yaw: rng() * 6.28 });
  }

  // Let goods "rest" on whatever is beneath them (simple sphere stacking)
  const R = CONFIG.ITEM_RADIUS;
  placed.sort((a, b) => a.layer - b.layer);
  const done = [];
  for (const it of placed) {
    let y = R;
    for (const o of done) {
      const d = Math.hypot(o.x - it.x, o.z - it.z);
      if (d < 2 * R) y = Math.max(y, o.y + Math.sqrt(4 * R * R - d * d));
    }
    it.y = y;
    done.push(it);
  }

  return { level, items: placed.map(({ type, x, y, z, yaw }) => ({ type, x, y, z, yaw })) };
}
