# GOODS MATCH 3D

3D triple-match puzzle game. HTML5 + CSS3 + JavaScript + Three.js, packaged for Android with Capacitor.

**Current status: PHASE 1 game + Android project and GitHub build workflows (APK and AAB) are ready.**

See `GUIDE_URDU.md` for the step-by-step phone-only upload and AAB guide (Roman Urdu). Android build files live in `android/`; GitHub builds them with `.github/workflows/build-android.yml` (Capacitor 9, target API 37, Java 21).

## Project structure

```
goods-match-3d/
├── README.md
├── package.json                 npm scripts + Capacitor dependencies
├── capacitor.config.json        Capacitor / Android app settings
├── .gitignore
├── .github/workflows/pages.yml  publishes www/ to GitHub Pages (phone testing)
├── .github/workflows/build-android.yml  builds debug APK + signed release AAB
├── android/                     Capacitor Android project (portrait, signing ready)
├── phone-setup/                 helper workflows to copy-paste from a phone
├── GUIDE_URDU.md                step by step guide
└── (www/privacy.html)           privacy policy page (edit your email in it)
└── www/                         the whole game (this is what Capacitor packages)
    ├── index.html               page + all screens (home, HUD, pause, win, lose)
    ├── css/style.css            all styling
    ├── assets/                  (images - used in later phases)
    ├── audio/                   (sounds/music - Phase 4)
    └── js/
        ├── main.js              starts everything, connects game <-> UI <-> save
        ├── config.js            all tunable numbers (tray size, camera, points...)
        ├── lib/                 Three.js (bundled locally => works offline)
        ├── engine/
        │   ├── Engine.js        renderer, camera, resize, main loop
        │   ├── World.js         lights, wooden board, collection tray
        │   ├── GoodsFactory.js  15 procedural 3D goods (no downloads needed)
        │   ├── Particles.js     sparkle / confetti effects
        │   └── Tween.js         animation helper
        ├── game/
        │   ├── Game.js          tapping, tray, triple matching, win / lose
        │   ├── LevelGenerator.js  level number -> pile of goods (unlimited)
        │   └── Storage.js       saves level / coins / high score on the phone
        └── ui/UI.js             menus and HUD
```

## Features

- Power-ups: Undo, Shuffle, Hint (buy with coins in the Shop)
- Daily login reward (7-day cycle), free daily Lucky Spin, 3 daily missions
- 1-3 star rating per level, level select, sound effects, vibration, settings
- Progress, coins, stars, power-ups and daily status are saved on the phone

## How to play

Tap goods that are not covered by other goods (covered ones are dark). They fly into the 7-slot tray. Three identical goods in the tray vanish and score 100. Clear the whole board to win. If the tray fills up without a match, you lose.

## Test it on your Android phone (no computer needed)

1. Create a GitHub repository and upload everything in this folder (keep the same folders; the hidden `.github` folder must be included).
2. In the repo: **Settings -> Pages -> Build and deployment -> Source: GitHub Actions**.
3. Open the **Actions** tab, wait for "Deploy game preview" to turn green (1-2 minutes).
4. Open `https://YOUR-USERNAME.github.io/YOUR-REPO/` in Chrome on your phone.
5. Optional: Chrome menu -> *Add to Home screen*.

Every time you push a change, the link updates automatically.

## Test on a computer

```
npm start
```
then open http://localhost:8080 (the game uses ES modules, so opening index.html by double-click will not work).

## What to check in Phase 1

- Home screen shows the logo and a pile of goods; **PLAY** starts Level 1.
- Tapping a free item sends it to the tray; tapping a dark (covered) one makes it shake.
- 3 identical items in the tray burst into sparkles and add 100 score.
- Clearing everything shows **Level Clear** with coins; **Next Level** gives a bigger, harder pile.
- Filling the tray (7 different goods) shows **Tray Full**; **Try Again** restarts.
- Pause / Resume / Restart / Home buttons all work. Close and reopen: your level and coins are kept.

## Roadmap

| Phase | Content |
|-------|---------|
| 1 | Playable 3D prototype (done) |
| 2 | Timer, undo, shuffle, hint, all gameplay buttons |
| 3 | Unlimited procedural levels, guaranteed solvable |
| 4 | Premium graphics, animations, sound, music |
| 5 | Full save system, daily rewards, shop, game modes |
| 6 | AdMob test ads (no interstitial before level 50, then every 4th level) |
| 7 | Android project (Capacitor), APK build |
| 8 | Release-ready AAB |

## Notes

- Level generation in Phase 1 is deterministic (level N is always the same) but does not yet *guarantee* solvability; that guarantee is added in Phase 3.
- Three.js is bundled in `www/js/lib` so the game runs fully offline.


## Current state (final before AdMob)
- Conveyor-belt gameplay: one belt, a second inner belt from level 15, tray grows 7 -> 10 slots.
- A good that completes a full lap unpicked = level failed. Every level is solvable.
- 50 goods: Starter pack (15, free) + 4 packs (Fruit & Veg, Food & Drinks, Home & Shop, Toys & Cute),
  each unlocked by watching 3 rewarded ads a day for 7 days (Packs screen).
- Rewarded "Continue" after a loss (once per level), power-ups Undo / Freeze / Hint.
- Daily reward, spin wheel, missions, shop, settings, level select, full-screen Android.
- AdMob added (Google TEST ids): rewarded on request, interstitial only after level 50 then every 4th level. Config: `www/js/game/AdConfig.js`; guide: `ADMOB_GUIDE_URDU.md`.
- Still to do: real AdMob IDs, game modes, music, release signing.
