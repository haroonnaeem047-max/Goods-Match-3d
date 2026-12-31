import { CONFIG } from './config.js';
import { Engine } from './engine/Engine.js';
import { buildWorld } from './engine/World.js';
import { Particles } from './engine/Particles.js';
import { Feedback } from './engine/Feedback.js';
import { Game } from './game/Game.js';
import { Storage, today } from './game/Storage.js';
import * as R from './game/Rewards.js';
import { UI } from './ui/UI.js';
import { Ads } from './game/Ads.js';

function boot() {
  const save = Storage.load();
  const engine = new Engine(document.getElementById('game-canvas'));
  const world = buildWorld(engine.scene, engine.renderer);
  const particles = new Particles(engine.scene);
  engine.onUpdate((dt) => particles.update(dt));

  // Browsers only allow sound after the first touch
  window.addEventListener('pointerdown', () => Feedback.unlock(), { once: true });

  const ui = new UI();
  let shopFromGame = false;

  const game = new Game(engine, world, particles, {
    onScore: (s) => ui.setScore(s),
    onRemaining: (n) => ui.setRemaining(n),
    onMatch: () => {
      Storage.data.stats.matches++;
      R.missionProgress('matches', 1);
    },
    onTime: (sec) => ui.setTimer(sec),
    onTimeEnd: ({ matches, score, reason }) => {
      const d = Storage.data;
      const earned = Math.min(200, matches * 4);
      const best = matches > d.modes.bestTime;
      if (best) d.modes.bestTime = matches;
      d.coins += earned;
      Storage.save();
      ui.setCoins(d.coins);
      Feedback.vibrate([30, 60, 30]);
      ui.showWin({ level: 0, score: matches, earned, stars: 0, title: 'Time Attack',
        sub: (best ? 'New best! ' : 'Best: ' + d.modes.bestTime + '. ') + reason, scoreLabel: 'Matches', nextLabel: 'Play Again' });
    },
    onWin: ({ score, stars, level }) => {
      const d = Storage.data;
      if (game.mode === 'relax') {
        d.coins += 15; Storage.save(); ui.setCoins(d.coins);
        Feedback.play('win');
        ui.showWin({ level, score, earned: 15, stars: 0, title: 'Relax Clear!', scoreLabel: 'Score', nextLabel: 'Play Again' });
        return;
      }
      if (game.mode === 'daily') {
        const first = d.modes.dailyDay !== today();
        const earned = first ? 150 : 20;
        d.coins += earned;
        if (first) { d.modes.dailyDay = today(); for (const k of ['undo', 'shuffle', 'hint']) d.powerups[k]++; }
        Storage.save(); ui.setCoins(d.coins); ui.setPowerups();
        Feedback.play('win'); Feedback.vibrate([30, 60, 30, 60, 50]);
        ui.showWin({ level, score, earned, stars: 0, title: 'Challenge Clear!',
          sub: first ? 'Bonus: +1 of every power-up!' : 'Already claimed today. Come back tomorrow!', nextLabel: 'Play Again' });
        return;
      }
      const earned = CONFIG.COINS_PER_LEVEL + 10 * stars;
      d.coins += earned;
      d.level = Math.max(d.level, level + 1);
      d.highScore = Math.max(d.highScore, score);
      d.stars[level] = Math.max(d.stars[level] || 0, stars);
      d.stats.levelsCleared++;
      R.missionProgress('levels', 1);
      if (stars === 3) R.missionProgress('stars', 1);
      Storage.save();
      ui.setCoins(d.coins);
      Feedback.play('win');
      Feedback.vibrate([30, 60, 30, 60, 50]);
      ui.showWin({ level, score, earned, stars });
    },
    onLose: ({ score, level }) => {
      Feedback.play('lose');
      Feedback.vibrate(200);
      const lbl = game.mode === 'daily' ? 'Challenge' : game.mode === 'relax' ? 'Relax' : 'Level';
      ui.showLose({ level: game.mode === 'normal' ? level : '', score, canRevive: game.canRevive, label: lbl });
    },
  });

  ui.setCoins(save.coins);
  ui.setLevel(save.level);
  ui.showHome(save.level);

  const startLevel = (level, mode = 'normal') => {
    if (mode === 'normal') { ui.setModeLabel('LEVEL', level); } 
    else ui.setModeLabel(mode === 'time' ? 'TIME ATTACK' : mode === 'daily' ? 'CHALLENGE' : 'RELAX');
    ui.showHud();
    game.loadLevel(level, { interactive: true, mode });
  };
  // Daily challenge: a harder level that changes every day (same for everyone)
  const dailyLevel = () => {
    const days = Math.floor(Date.now() / 86400000);
    return 25 + (days % 40);
  };
  const playMode = (mode) => {
    if (mode === 'daily') return startLevel(dailyLevel(), 'daily');
    const lv = Math.max(1, Storage.data.level);
    return startLevel(mode === 'time' ? Math.min(lv, 30) : lv, mode);
  };

  const goHome = () => {
    ui.hideAllOverlays();
    game.engine.timeScale = 1;
    ui.setTimer(-1);
    ui.setModeLabel('LEVEL', Storage.data.level);
    game.loadLevel(Storage.data.level, { interactive: false });
    ui.showHome(Storage.data.level);
  };

  ui.on({
    play: () => startLevel(Storage.data.level),
    playLevel: (n) => startLevel(n),
    modeTime: () => playMode('time'),
    modeDaily: () => playMode('daily'),
    modeRelax: () => playMode('relax'),
    pause: () => { game.pause(); ui.showPause(); },
    resume: () => { ui.hidePause(); game.resume(); },
    revive: async () => {
      const ok = await Ads.showRewarded();
      if (!ok) { if (Ads.lastError && Ads.lastError !== 'closed-early') ui.toast('Ad not available right now. Try again later'); return; }
      ui.hideAllOverlays(); ui.showHud();
      game.revive();
    },
    restart: () => { ui.hideAllOverlays(); ui.showHud(); game.restart(); },
    home: goHome,
    next: async () => {
      if (game.mode !== 'normal') { ui.hideAllOverlays(); ui.showHud(); game.restart(); return; }
      await Ads.maybeInterstitial(game.level); startLevel(game.level + 1);
    },
    powerup: (kind) => {
      if (game.state !== 'playing') return;
      if (Storage.data.powerups[kind] <= 0) {
        // out of stock: open the shop (game pauses meanwhile)
        shopFromGame = true;
        game.pause();
        ui.openShop();
        return;
      }
      const ok = kind === 'undo' ? game.undo() : kind === 'shuffle' ? game.shuffle() : game.hint();
      if (ok) {
        Storage.data.powerups[kind]--;
        R.missionProgress('powerups', 1);
        Storage.save();
        ui.setPowerups();
        Feedback.play('powerup');
      } else {
        Feedback.play('error');
        ui.toast(kind === 'undo' ? 'Nothing to undo' : 'Not available now');
      }
    },
    modalClosed: (name) => {
      if (name === 'shop' && shopFromGame) {
        shopFromGame = false;
        ui.setPowerups();
        game.resume();
      }
    },
  });

  // Home screen background: a decorative, non-interactive pile
  game.loadLevel(save.level, { interactive: false });
  engine.start();
  Ads.onReward = () => R.missionProgress('ad', 1); // any rewarded ad the player watches counts for the daily "Watch 1 ad" mission
  Ads.init();
  ui.hideLoading();

  // Show the daily reward automatically when it is waiting
  if (R.dailyStatus().canClaim) setTimeout(() => ui.openDaily(), 700);

  // Handy for debugging on desktop: open the console and type  gm3d.game
  window.gm3d = { engine, game, Storage, ui, R };
}

boot();
