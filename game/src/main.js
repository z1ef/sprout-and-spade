// Sprout & Spade — boot and game loop. Owns the canvas, the screen state
// (title / play / pause / festival) and the clock; the world, the renderer
// and the input module do the rest.

import { VIEW } from './config.js';
import { createWorld } from './world.js';
import { draw, SCREEN_OVER, SCREEN_PAUSE, SCREEN_PLAY, SCREEN_TITLE, updateFx } from './render.js';
import { createInput } from './input.js';
import { autoDay, stageShot } from './shots.js';
import { isMuted, setMuted, sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || '1') || 1;
const shotName = params.get('shot');
const autodrive = params.get('autodrive') === '1';

const game = {
  world: createWorld(seed),
  demoWorld: createWorld(7),
  screen: SCREEN_TITLE,
  t: 0,
  input: null,
  start() {
    this.screen = SCREEN_PLAY;
    sfx.day();
  },
  restart() {
    this.world = createWorld(seed);
    this.screen = SCREEN_TITLE;
    this.demoWorld = createWorld(7);
    stageShot('garden', this.demoWorld);
  },
  resume() {
    this.screen = SCREEN_PLAY;
  },
  togglePause() {
    if (this.screen === SCREEN_PLAY) this.screen = SCREEN_PAUSE;
    else if (this.screen === SCREEN_PAUSE) this.screen = SCREEN_PLAY;
  },
  toggleMute() {
    setMuted(!isMuted());
    this.world.message = isMuted() ? 'Sound off.' : 'Sound on.';
  },
};

// Title backdrop: a lively garden behind the title card, staged once.
stageShot('garden', game.demoWorld);

if (shotName) {
  const staged = stageShot(shotName, game.world);
  game.screen = staged.screen;
}

game.input = createInput(game);
game.input.attach(canvas);

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(window.innerWidth * dpr);
  canvas.height = Math.round(window.innerHeight * dpr);
  canvas.style.width = `${window.innerWidth}px`;
  canvas.style.height = `${window.innerHeight}px`;
  const scale = Math.min(window.innerWidth / VIEW.width, window.innerHeight / VIEW.height) * dpr;
  const ox = (window.innerWidth * dpr - VIEW.width * scale) / 2;
  const oy = (window.innerHeight * dpr - VIEW.height * scale) / 2;
  ctx.setTransform(scale, 0, 0, scale, ox, oy);
}

window.addEventListener('resize', resize);
resize();

let last = performance.now();
let announced = '';
let driveTimer = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  game.t += dt;
  updateFx(dt);
  // Autodrive (?autodrive=1, play-testing only): run the same day loop a
  // player runs — water, harvest, sell, end day — until the festival.
  if (autodrive && game.screen === SCREEN_PLAY && !game.world.over) {
    driveTimer += dt;
    if (driveTimer >= 0.4) {
      driveTimer = 0;
      autoDay(game.world);
    }
  }
  // The festival ends the season: switch to the results screen once, here,
  // so every path that ends the day (button, key, autodrive) lands on it.
  if (game.world.over && game.screen === SCREEN_PLAY) {
    game.screen = SCREEN_OVER;
    sfx.festival();
  }
  draw(ctx, game.world, game.screen, game.demoWorld, game.input.state.hoverId, game.t);
  const line = game.screen === SCREEN_PLAY
    ? `Day ${game.world.day}. ${game.world.message}`
    : game.world.over
      ? `Festival over: grade ${game.world.grade}, ${game.world.coins} coins.`
      : '';
  if (line && line !== announced) {
    announced = line;
    statusEl.textContent = line;
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Test hook: the play-test reads the live state through this.
window.__game = game;
