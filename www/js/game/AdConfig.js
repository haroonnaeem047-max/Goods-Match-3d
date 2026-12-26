// ======================================================================
// ADS SETTINGS - the only place you change for real ads.
//
// Now: Google's official TEST ids (safe, no real money, no policy risk).
// For release: set testing:false and paste your own ids from AdMob, and
// also put your AdMob APP id in android/app/src/main/res/values/strings.xml
// (name "admob_app_id"). NEVER click real ads yourself while testing.
// ======================================================================
export const ADS = {
  testing: false,
  rewardedId: 'ca-app-pub-6073846587325342/7954912875',      // REAL rewarded
  interstitialId: 'ca-app-pub-6073846587325342/7198721631',  // REAL interstitial

  // Interstitial rules: none until the player has completed level 50,
  // then one after every 4th completed level (54, 58, 62, ...).
  interstitialFromLevel: 50,
  interstitialEvery: 4,
};
