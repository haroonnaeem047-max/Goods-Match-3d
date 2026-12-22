// Tiny tween system: run a function over time with easing.
export const ease = {
  linear: (t) => t,
  outQuad: (t) => 1 - (1 - t) * (1 - t),
  outCubic: (t) => 1 - Math.pow(1 - t, 3),
  inOutCubic: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  outBack: (t) => {
    const c1 = 1.70158, c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  },
};

const tweens = [];

export function tween({ duration = 0.3, delay = 0, easing = ease.inOutCubic, onUpdate, onComplete }) {
  const tw = { t: -delay, duration, easing, onUpdate, onComplete, dead: false };
  tweens.push(tw);
  return tw;
}

export function cancelTween(tw) {
  if (tw) tw.dead = true;
}

export function clearTweens() {
  for (const tw of tweens) tw.dead = true;
}

export function updateTweens(dt) {
  const n = tweens.length;
  for (let i = 0; i < n; i++) {
    const tw = tweens[i];
    if (tw.dead) continue;
    tw.t += dt;
    if (tw.t < 0) continue;
    const p = Math.min(tw.t / tw.duration, 1);
    if (tw.onUpdate) tw.onUpdate(tw.easing(p), p);
    if (p >= 1) {
      tw.dead = true;
      if (tw.onComplete) tw.onComplete();
    }
  }
  for (let i = tweens.length - 1; i >= 0; i--) {
    if (tweens[i].dead) tweens.splice(i, 1);
  }
}
