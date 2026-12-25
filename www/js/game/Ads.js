// Rewarded ads. Right now this shows a clearly labelled TEST ad screen.
// Phase "AdMob": replace the body of showRewarded() with the real AdMob call
// (test ad unit IDs first) - nothing else in the game needs to change.
export const Ads = {
  showRewarded() {
    return new Promise((resolve) => {
      const wrap = document.createElement('div');
      wrap.className = 'testad';
      wrap.innerHTML = '<div class="testad-box"><div class="testad-tag">TEST AD</div><div class="testad-title">Video ad</div><div class="testad-count" id="ta-count">3</div><button id="ta-skip" class="mini" disabled>Close</button><button id="ta-cancel" class="link">Cancel</button></div>';
      document.body.appendChild(wrap);
      let n = 3, done = false;
      const finish = (ok) => { if (done) return; done = true; clearInterval(t); wrap.remove(); resolve(ok); };
      const count = wrap.querySelector('#ta-count');
      const skip = wrap.querySelector('#ta-skip');
      const t = setInterval(() => {
        n -= 1; count.textContent = n > 0 ? n : '✓';
        if (n <= 0) { clearInterval(t); skip.disabled = false; skip.textContent = 'Claim reward'; }
      }, 1000);
      skip.addEventListener('click', () => finish(true));
      wrap.querySelector('#ta-cancel').addEventListener('click', () => finish(false));
    });
  },
};
