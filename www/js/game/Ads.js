import { ADS } from './AdConfig.js';

// Ads for the game.
//  * Android app: real AdMob (test ads while ADS.testing is true).
//  * Browser / preview: a clearly labelled TEST AD screen instead.
// Rewarded ads are shown ONLY when the player asks for one. Interstitials follow
// the rule in AdConfig.js (never before level 50 is completed).

const plugin = () => {
  const C = window.Capacitor;
  return C && C.isNativePlatform && C.isNativePlatform() ? C.Plugins && C.Plugins.AdMob : null;
};

let ready = null;
let rewardedPreloaded = false;

export const Ads = {
  lastError: '',

  // Call once at start. Never throws.
  init() {
    const AdMob = plugin();
    if (!AdMob) return Promise.resolve();
    if (ready) return ready;
    ready = (async () => {
      try {
        // EU/UK consent form (shown only where the law requires it)
        try {
          const info = await AdMob.requestConsentInfo();
          if (info && info.isConsentFormAvailable && info.status === 'REQUIRED') await AdMob.showConsentForm();
        } catch (_) { /* no consent needed / not available */ }
        await AdMob.initialize({ initializeForTesting: ADS.testing });
        this.preloadRewarded();
      } catch (e) { this.lastError = String(e && e.message || e); }
    })();
    return ready;
  },

  async preloadRewarded() {
    const AdMob = plugin();
    if (!AdMob || rewardedPreloaded) return;
    try {
      await AdMob.prepareRewardVideoAd({ adId: ADS.rewardedId, isTesting: ADS.testing });
      rewardedPreloaded = true;
    } catch (e) { this.lastError = String(e && e.message || e); }
  },

  // Resolves true only if the player watched enough to earn the reward.
  async showRewarded() {
    const ok = await this._rewardedRaw();
    if (ok && typeof this.onReward === 'function') { try { this.onReward(); } catch (_) { /* ignore */ } }
    return ok;
  },

  async _rewardedRaw() {
    this.lastError = '';
    const AdMob = plugin();
    if (!AdMob) return testScreen('Video ad', true);
    await this.init();
    let rewarded = false;
    const handles = [];
    try {
      if (!rewardedPreloaded) await AdMob.prepareRewardVideoAd({ adId: ADS.rewardedId, isTesting: ADS.testing });
      handles.push(await AdMob.addListener('onRewardedVideoAdReward', () => { rewarded = true; }));
      rewardedPreloaded = false;
      await AdMob.showRewardVideoAd();
    } catch (e) {
      this.lastError = String(e && e.message || e) || 'no-ad';
      rewardedPreloaded = false;
    }
    handles.forEach((h) => h && h.remove && h.remove());
    this.preloadRewarded();
    if (!rewarded && !this.lastError) this.lastError = 'closed-early';
    return rewarded;
  },

  // Called after the player completes a level. Shows an interstitial only when
  // the rule allows it. `levelCompleted` = the level number just finished.
  shouldShowInterstitial(levelCompleted) {
    return levelCompleted > ADS.interstitialFromLevel
      && (levelCompleted - ADS.interstitialFromLevel) % ADS.interstitialEvery === 0;
  },

  async maybeInterstitial(levelCompleted) {
    if (!this.shouldShowInterstitial(levelCompleted)) return false;
    const AdMob = plugin();
    if (!AdMob) return testScreen('Interstitial ad', false);
    try {
      await this.init();
      await AdMob.prepareInterstitial({ adId: ADS.interstitialId, isTesting: ADS.testing });
      await AdMob.showInterstitial();
      return true;
    } catch (e) { this.lastError = String(e && e.message || e); return false; } // never block the game
  },
};

// Browser/preview stand-in so the flow can be tested without a phone
function testScreen(title, rewarded) {
  return new Promise((resolve) => {
    const wrap = document.createElement('div');
    wrap.className = 'testad';
    wrap.innerHTML = `<div class="testad-box"><div class="testad-tag">TEST AD</div><div class="testad-title">${title}</div><div class="testad-count" id="ta-count">3</div><button id="ta-skip" class="mini" disabled>Close</button>${rewarded ? '<button id="ta-cancel" class="link">Cancel</button>' : ''}</div>`;
    document.body.appendChild(wrap);
    let n = 3, done = false;
    const finish = (ok) => { if (done) return; done = true; clearInterval(t); wrap.remove(); resolve(ok); };
    const count = wrap.querySelector('#ta-count');
    const skip = wrap.querySelector('#ta-skip');
    const t = setInterval(() => {
      n -= 1; count.textContent = n > 0 ? n : '✓';
      if (n <= 0) { clearInterval(t); skip.disabled = false; skip.textContent = rewarded ? 'Claim reward' : 'Close'; }
    }, 1000);
    skip.addEventListener('click', () => finish(true));
    const c = wrap.querySelector('#ta-cancel');
    if (c) c.addEventListener('click', () => finish(false));
  });
}
