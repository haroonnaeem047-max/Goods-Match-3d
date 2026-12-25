import { Storage, today } from './Storage.js';
import { GOODS } from '../engine/GoodsFactory.js';
import { Ads } from './Ads.js';

export const ADS_PER_DAY = 3;
export const DAYS_NEEDED = 7;

const ids = (list) => list.map((id) => GOODS.findIndex((g) => g.id === id));

export const PACKS = [
  { id: 'basic', name: 'Starter pack', icon: '⭐', free: true,
    goods: ids(['apple', 'orange', 'carrot', 'can', 'carton', 'gift', 'donut', 'cupcake', 'duck', 'mug', 'sneaker', 'bottle', 'strawberry', 'icecream', 'lemon']) },
  { id: 'fruit', name: 'Fruit & Veg', icon: '🍉',
    goods: ids(['banana', 'watermelon', 'grapes', 'cherries', 'pineapple', 'tomato', 'eggplant', 'corn']) },
  { id: 'food', name: 'Food & Drinks', icon: '🍔',
    goods: ids(['pizza', 'burger', 'fries', 'hotdog', 'cookie', 'chocolate', 'lollipop', 'popcorn', 'sodacup']) },
  { id: 'home', name: 'Home & Shop', icon: '🛍️',
    goods: ids(['soap', 'candle', 'plantpot', 'key', 'bulb', 'cardboard', 'shopbag', 'umbrella', 'backpack']) },
  { id: 'toys', name: 'Toys & Cute', icon: '🧸',
    goods: ids(['teddy', 'football', 'basketball', 'crown', 'balloon', 'toycar', 'dice', 'star', 'heart']) },
];

const data = () => Storage.data.packs;

export function isUnlocked(id) {
  const p = PACKS.find((x) => x.id === id);
  return !!p && (p.free || data().unlocked.includes(id));
}

// Progress of one pack (ads counter resets every new day)
export function status(id) {
  const pr = data().progress[id] || { days: 0, adsDay: '', adsToday: 0 };
  const adsToday = pr.adsDay === today() ? pr.adsToday : 0;
  return {
    days: pr.days,
    adsToday,
    unlocked: isUnlocked(id),
    canWatch: !isUnlocked(id) && adsToday < ADS_PER_DAY,
  };
}

// Watch one ad for a pack. Returns { ok, unlocked, dayDone, st }
export async function watchAd(id) {
  const st = status(id);
  if (!st.canWatch) return { ok: false, st };
  const ok = await Ads.showRewarded();
  if (!ok) return { ok: false, st: status(id) };
  const pr = data().progress[id] || { days: 0, adsDay: '', adsToday: 0 };
  if (pr.adsDay !== today()) { pr.adsDay = today(); pr.adsToday = 0; }
  pr.adsToday += 1;
  let dayDone = false, unlocked = false;
  if (pr.adsToday >= ADS_PER_DAY) {
    pr.days += 1; dayDone = true;
    if (pr.days >= DAYS_NEEDED) { data().unlocked.push(id); unlocked = true; }
  }
  data().progress[id] = pr;
  Storage.save();
  return { ok: true, unlocked, dayDone, st: status(id) };
}

// Indices into GOODS of everything the player may see
export function availableGoods() {
  const out = [];
  for (const p of PACKS) if (isUnlocked(p.id)) out.push(...p.goods);
  return out;
}
