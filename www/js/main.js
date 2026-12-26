import { CONFIG } from './config.js';
import { Engine } from './engine/Engine.js';
import { buildWorld } from './engine/World.js';
import { Particles } from './engine/Particles.js';
import { Feedback } from './engine/Feedback.js';
import { Game } from './game/Game.js';
import { Storage } from './game/Storage.js';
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
    onWin: ({ score, stars, level }) => {
      const d = Storage.data;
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
      ui.showLose({ level, score, canRevive: game.canRevive });
    },
  });

  ui.setCoins(save.coins);
  ui.setLevel(save.level);
  ui.showHome(save.level);

  const startLevel = (level) => {
    ui.setLevel(level);
    ui.showHud();
    game.loadLevel(level, { interactive: true });
  };

  const goHome = () => {
    ui.hideAllOverlays();
    game.engine.timeScale = 1;
    game.loadLevel(Storage.data.level, { interactive: false });
    ui.showHome(Storage.data.level);
  };

  ui.on({
    play: () => startLevel(Storage.data.level),
    playLevel: (n) => startLevel(n),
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
    next: async () => { await Ads.maybeInterstitial(game.level); startLevel(game.level + 1); },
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
