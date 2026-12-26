import { Storage } from './Storage.js';

// All timers are real 24-hour timers (not calendar days).
export const DAY_MS = 24 * 60 * 60 * 1000;
const left = (ts) => Math.max(0, ts + DAY_MS - Date.now());
export function fmtTime(ms) {
  const t = Math.ceil(ms / 1000);
  const h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60), s = t % 60;
  return [h, m, s].map((v) => String(v).padStart(2, '0')).join(':');
}

// ---------- helpers ----------
export function grant(reward) {
  const d = Storage.data;
  if (reward.coins) d.coins += reward.coins;
  if (reward.powerup) d.powerups[reward.powerup] += reward.n || 1;
  Storage.save();
}

// ---------- Daily login reward (7 day cycle) ----------
export const DAY_REWARDS = [
  { coins: 50 },
  { coins: 80 },
  { powerup: 'undo', n: 2 },
  { coins: 120 },
  { powerup: 'shuffle', n: 2 },
  { coins: 200 },
  { coins: 300, powerup: 'hint', n: 3 },
];

export function dailyStatus() {
  const d = Storage.data.daily;
  const wait = d.lastTs ? left(d.lastTs) : 0;
  const canClaim = wait === 0;
  const alive = d.lastTs && Date.now() - d.lastTs < 2 * DAY_MS; // missed a whole extra day: streak restarts
  const streak = alive ? d.streak : 0;
  const nextIndex = streak % 7;
  const claimedUpTo = canClaim ? nextIndex - 1 : (streak - 1) % 7; // last claimed tile index
  return { canClaim, streak, nextIndex, claimedUpTo, wait };
}

export function claimDaily() {
  const s = dailyStatus();
  if (!s.canClaim) return null;
  const reward = DAY_REWARDS[s.nextIndex];
  grant(reward);
  Storage.data.daily = { lastClaim: 'x', streak: s.streak + 1, lastTs: Date.now() };
  Storage.save();
  return reward;
}

// ---------- Lucky spin wheel ----------
export const WHEEL = [
  { label: '20', reward: { coins: 20 }, weight: 24, color: '#ffb74d' },
  { label: '↶', reward: { powerup: 'undo', n: 1 }, weight: 12, color: '#4fc3f7' },
  { label: '50', reward: { coins: 50 }, weight: 22, color: '#ba68c8' },
  { label: '❄️', reward: { powerup: 'shuffle', n: 1 }, weight: 12, color: '#81c784' },
  { label: '100', reward: { coins: 100 }, weight: 12, color: '#ff8a65' },
  { label: '💡', reward: { powerup: 'hint', n: 1 }, weight: 12, color: '#fff176' },
  { label: '200', reward: { coins: 200 }, weight: 5, color: '#f06292' },
  { label: '500', reward: { coins: 500 }, weight: 1, color: '#ffd54f' },
];

export const spinWait = () => (Storage.data.spin.lastTs ? left(Storage.data.spin.lastTs) : 0);
export const canFreeSpin = () => spinWait() === 0;

// Picks the winning segment and gives the prize right away (so closing the app mid-spin loses nothing).
// viaAd = true: an extra spin that the player earned by watching a rewarded ad (does not touch the 24h timer)
export function spinWheel(viaAd = false) {
  if (!viaAd && !canFreeSpin()) return -1;
  const total = WHEEL.reduce((a, s) => a + s.weight, 0);
  let r = Math.random() * total;
  let idx = 0;
  for (let i = 0; i < WHEEL.length; i++) { r -= WHEEL[i].weight; if (r <= 0) { idx = i; break; } }
  if (!viaAd) { Storage.data.spin.lastFree = 'x'; Storage.data.spin.lastTs = Date.now(); }
  grant(WHEEL[idx].reward);
  return idx;
}

// ---------- Daily missions ----------
const MISSION_DEFS = [
  { id: 'matches', stat: 'matches', text: 'Make 15 matches', target: 15, reward: { coins: 40 } },
  { id: 'levels', stat: 'levels', text: 'Clear 2 levels', target: 2, reward: { coins: 60 } },
  { id: 'stars', stat: 'stars', text: 'Get a 3-star level', target: 1, reward: { coins: 80 } },
  { id: 'matches2', stat: 'matches', text: 'Make 40 matches', target: 40, reward: { coins: 100 } },
  { id: 'levels5', stat: 'levels', text: 'Clear 5 levels', target: 5, reward: { coins: 150 } },
  { id: 'powerups', stat: 'powerups', text: 'Use 3 power-ups', target: 3, reward: { coins: 60 } },
  { id: 'ad', stat: 'ad', text: 'Watch 1 ad', target: 1, reward: { coins: 100 } },
];

export function ensureMissions() {
  const m = Storage.data.missions;
  if (!m.startTs || left(m.startTs) === 0 || m.list.length !== MISSION_DEFS.length) {
    m.date = 'x';
    m.startTs = Date.now();
    m.list = MISSION_DEFS.map((d) => ({ id: d.id, progress: 0, claimed: false }));
    Storage.save();
  }
  return MISSION_DEFS.map((d, i) => ({ ...d, ...m.list[i] }));
}

export function missionProgress(stat, amount = 1) {
  ensureMissions();
  MISSION_DEFS.forEach((d, i) => {
    if (d.stat !== stat) return;
    const m = Storage.data.missions.list[i];
    m.progress = Math.min(d.target, m.progress + amount);
  });
  Storage.save();
}

export function claimMission(i) {
  const list = ensureMissions();
  const m = list[i];
  if (!m || m.claimed || m.progress < m.target) return null;
  Storage.data.missions.list[i].claimed = true;
  grant(m.reward);
  return m.reward;
}

export const missionsWait = () => left(Storage.data.missions.startTs || Date.now());
export const hasMissionToClaim = () => ensureMissions().some((m) => !m.claimed && m.progress >= m.target);

// ---------- Shop (spend coins) ----------
export const SHOP = [
  { id: 'undo', icon: '↶', name: 'Undo x3', price: 90, reward: { powerup: 'undo', n: 3 } },
  { id: 'shuffle', icon: '❄️', name: 'Freeze x3', price: 90, reward: { powerup: 'shuffle', n: 3 } },
  { id: 'hint', icon: '💡', name: 'Hint x3', price: 90, reward: { powerup: 'hint', n: 3 } },
];

// Same item, paid with a rewarded ad instead of coins (gives 1 piece)
export function buyWithAd(id) {
  const item = SHOP.find((x) => x.id === id);
  if (!item) return false;
  grant({ powerup: item.reward.powerup, n: 1 });
  return true;
}

export function buy(id) {
  const item = SHOP.find((s) => s.id === id);
  if (!item || Storage.data.coins < item.price) return false;
  Storage.data.coins -= item.price;
  grant(item.reward);
  return true;
}

export function describe(reward) {
  const parts = [];
  if (reward.coins) parts.push(`${reward.coins} coins`);
  if (reward.powerup) {
    const names = { undo: 'Undo', shuffle: 'Freeze', hint: 'Hint' };
    parts.push(`${reward.n || 1} ${names[reward.powerup]}`);
  }
  return parts.join(' + ');
}
