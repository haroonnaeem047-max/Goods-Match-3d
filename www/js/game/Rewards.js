import { Storage, today, yesterday } from './Storage.js';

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
  const t = today();
  const canClaim = d.lastClaim !== t;
  const alive = d.lastClaim === t || d.lastClaim === yesterday();
  const streak = alive ? d.streak : 0;
  const nextIndex = streak % 7;
  const claimedUpTo = canClaim ? nextIndex - 1 : (streak - 1) % 7; // last claimed tile index
  return { canClaim, streak, nextIndex, claimedUpTo };
}

export function claimDaily() {
  const s = dailyStatus();
  if (!s.canClaim) return null;
  const reward = DAY_REWARDS[s.nextIndex];
  grant(reward);
  Storage.data.daily = { lastClaim: today(), streak: s.streak + 1 };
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

export const canFreeSpin = () => Storage.data.spin.lastFree !== today();

// Picks the winning segment and gives the prize right away (so closing the app mid-spin loses nothing).
export function spinWheel() {
  if (!canFreeSpin()) return -1;
  const total = WHEEL.reduce((a, s) => a + s.weight, 0);
  let r = Math.random() * total;
  let idx = 0;
  for (let i = 0; i < WHEEL.length; i++) { r -= WHEEL[i].weight; if (r <= 0) { idx = i; break; } }
  Storage.data.spin.lastFree = today();
  grant(WHEEL[idx].reward);
  return idx;
}

// ---------- Daily missions ----------
const MISSION_DEFS = [
  { id: 'matches', text: 'Make 15 matches', target: 15, reward: { coins: 40 } },
  { id: 'levels', text: 'Clear 2 levels', target: 2, reward: { coins: 60 } },
  { id: 'stars', text: 'Get a 3-star level', target: 1, reward: { coins: 80 } },
];

export function ensureMissions() {
  const m = Storage.data.missions;
  if (m.date !== today() || !m.list.length) {
    m.date = today();
    m.list = MISSION_DEFS.map((d) => ({ id: d.id, progress: 0, claimed: false }));
    Storage.save();
  }
  return MISSION_DEFS.map((d, i) => ({ ...d, ...m.list[i] }));
}

export function missionProgress(id, amount = 1) {
  ensureMissions();
  const i = MISSION_DEFS.findIndex((d) => d.id === id);
  if (i < 0) return;
  const m = Storage.data.missions.list[i];
  m.progress = Math.min(MISSION_DEFS[i].target, m.progress + amount);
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

export const hasMissionToClaim = () => ensureMissions().some((m) => !m.claimed && m.progress >= m.target);

// ---------- Shop (spend coins) ----------
export const SHOP = [
  { id: 'undo', icon: '↶', name: 'Undo x3', price: 90, reward: { powerup: 'undo', n: 3 } },
  { id: 'shuffle', icon: '❄️', name: 'Freeze x3', price: 90, reward: { powerup: 'shuffle', n: 3 } },
  { id: 'hint', icon: '💡', name: 'Hint x3', price: 90, reward: { powerup: 'hint', n: 3 } },
];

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
