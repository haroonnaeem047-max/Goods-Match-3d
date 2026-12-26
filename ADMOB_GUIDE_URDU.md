# AdMob: test se asli ads tak (Roman Urdu)

## Abhi kya hai
- Game mein **Google ke test ads** lage hain (`www/js/game/AdConfig.js`, `testing: true`).
- Rewarded ad: sirf tab jab player khud maange (Packs, Continue after lose).
- Interstitial: level 50 complete hone se pehle KABHI nahi. Phir har 4th level par (54, 58, 62...), "Next" dabane par.
- Test ads se koi asli paisa nahi banta. Apne hi asli ads par kabhi click na karein (account ban ho sakta hai).

## Asli ads lagane ke steps
1. https://admob.google.com par account banayein, **Add app** > Android > apna package: `com.goodsmatch3d.game`.
2. Wahan se 3 cheezein milengi:
   - **App ID** (`ca-app-pub-XXXX~YYYY`)
   - **Rewarded ad unit ID** (`ca-app-pub-XXXX/ZZZZ`) - Ad unit > Rewarded banayein
   - **Interstitial ad unit ID** - Ad unit > Interstitial banayein
3. `android/app/src/main/res/values/strings.xml` mein `admob_app_id` ki value apni **App ID** se badlein.
4. `www/js/game/AdConfig.js` mein: `testing: false`, `rewardedId` aur `interstitialId` apni IDs se badlein.
5. Zip upload > "Unpack project zip" > "Build Android" (signed AAB ke liye keystore secrets pehle se lage hon).
6. Pehli baar asli IDs par ads aane mein kuch ghante lag sakte hain, ye normal hai.

## Play Console mein
- App content > **Ads**: "Yes, my app contains ads".
- Data safety: Advertising ID aur device identifiers collect hote hain (AdMob ki wajah se). Privacy policy mein AdMob ka zikr pehle se hai.
- Target audience: **13+ ya adults** rakhein. Bachon (under 13) ki category mein ads ke liye alag, sakht rules hain.
