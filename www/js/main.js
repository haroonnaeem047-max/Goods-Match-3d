import { CONFIG } from './config.js';
import { Engine } from './engine/Engine.js';
import { buildWorld } from './engine/World.js';
import { Particles } from './engine/Particles.js';
import { Game } from './game/Game.js';
import { Storage } from './game/Storage.js';
import { UI } from './ui/UI.js';

function boot() {
  const save = Storage.load();
  const engine = new Engine(document.getElementById('game-canvas'));
  const world = buildWorld(engine.scene);
  const particles = new Particles(engine.scene);
  engine.onUpdate((dt) => particles.update(dt));

  const ui = new UI();

  const game = new Game(engine, world, particles, {
    onScore: (s) => ui.setScore(s),
    onRemaining: (n) => ui.setRemaining(n),
    onWin: ({ score }) => {
      const earned = CONFIG.COINS_PER_LEVEL;
      Storage.data.coins += earned;
      Storage.data.level = game.level + 1;
      Storage.data.highScore = Math.max(Storage.data.highScore, score);
      Storage.save();
      ui.setCoins(Storage.data.coins);
      ui.showWin({ level: game.level, score, earned });
    },
    onLose: ({ score }) => ui.showLose({ level: game.level, score }),
  });

  ui.setCoins(save.coins);
  ui.setLevel(save.level);
  ui.showHome(save.level);

  const startLevel = (level) => {
    ui.setLevel(level);
    ui.showHud();
    game.loadLevel(level, { interactive: true });
  };

  ui.on({
    play: () => startLevel(Storage.data.level),
    pause: () => { game.pause(); ui.showPause(); },
    resume: () => { ui.hidePause(); game.resume(); },
    restart: () => { ui.hideAllOverlays(); ui.showHud(); game.restart(); },
    home: () => {
      ui.hideAllOverlays();
      game.engine.timeScale = 1;
      game.loadLevel(Storage.data.level, { interactive: false });
      ui.showHome(Storage.data.level);
    },
    next: () => startLevel(Storage.data.level),
  });

  // Home screen background: a decorative, non-interactive pile
  game.loadLevel(save.level, { interactive: false });
  engine.start();
  ui.hideLoading();

  // Handy for debugging on desktop: open the console and type  gm3d.game
  window.gm3d = { engine, game, Storage };
}

boot();
