// Sprout & Spade — keyboard and mouse input, translated into world actions.
// Mouse clicks hit the zones the renderer lays out; keys move the gardener
// and pick tools. Space uses the selected tool on the gardener's plot.

import { SEED_KEYS, TOOL_KEYS, VIEW } from './config.js';
import { buySeed, endDay, plantSeed, sellBasket, useOnPlot } from './world.js';
import { sfx } from './audio.js';
import { spawnFloat, spawnWater, zoneAt, zones } from './render.js';
import { plotRect } from './config.js';

export function createInput(game) {
  const state = {
    keys: new Set(),
    mouse: { x: -1, y: -1 },
    hoverId: null,
  };

  function toLogical(clientX, clientY, canvas) {
    const rect = canvas.getBoundingClientRect();
    const scale = Math.min(rect.width / VIEW.width, rect.height / VIEW.height);
    const ox = (rect.width - VIEW.width * scale) / 2;
    const oy = (rect.height - VIEW.height * scale) / 2;
    return {
      x: (clientX - rect.left - ox) / scale,
      y: (clientY - rect.top - oy) / scale,
    };
  }

  function refreshHover(canvas) {
    const list = zones(game.world, game.screen);
    state.hoverId = state.mouse.x >= 0 ? zoneAt(list, state.mouse.x, state.mouse.y) : null;
  }

  function actOnPlot(index, silent) {
    const world = game.world;
    const before = world.message;
    let ok = false;
    if (world.tool === 'plant') ok = plantSeed(world, index);
    else ok = useOnPlot(world, index);
    if (!ok) {
      if (!silent) sfx.error();
      return;
    }
    const r = plotRect(index % 8, Math.floor(index / 8));
    const cx = r.x + r.w / 2;
    const cy = r.y + r.h - 30;
    if (world.tool === 'can') {
      spawnWater(cx, cy);
      sfx.water();
    } else if (world.tool === 'hoe') {
      sfx.till();
    } else if (world.tool === 'basket') {
      if (world.message.startsWith('Harvested')) {
        sfx.harvest();
        spawnFloat(cx, cy, 'Harvested!', '#ffd94d');
      } else if (world.message.startsWith('Shooed')) {
        sfx.snail();
      } else {
        sfx.click();
      }
    } else if (world.tool === 'plant') {
      sfx.plant();
    }
    void before;
  }

  function clickZone(id) {
    const world = game.world;
    if (game.screen === 'title') {
      if (id === 'start') game.start();
      return;
    }
    if (game.screen === 'over') {
      if (id === 'restart') game.restart();
      return;
    }
    if (game.screen === 'pause') {
      game.resume();
      return;
    }
    if (id === null) return;
    if (id.startsWith('tool:')) {
      world.tool = id.slice(5);
      sfx.click();
      return;
    }
    if (id.startsWith('seed:')) {
      const seedId = id.slice(5);
      world.seedId = seedId;
      if ((world.seeds[seedId] ?? 0) <= 0) {
        if (buySeed(world, seedId)) {
          world.tool = 'plant';
          sfx.buy();
        } else {
          sfx.error();
        }
      } else {
        world.tool = 'plant';
        sfx.click();
      }
      return;
    }
    if (id === 'sell') {
      if (sellBasket(world)) sfx.coin();
      else sfx.error();
      return;
    }
    if (id === 'endday') {
      if (endDay(world) && !world.over) sfx.day();
      return;
    }
    if (id.startsWith('plot:')) actOnPlot(Number(id.slice(5)));
  }

  function onKeyDown(e) {
    if (e.repeat) return;
    const world = game.world;
    const k = e.key.toLowerCase();
    if (k === 'm') {
      game.toggleMute();
      return;
    }
    if (k === 'p' || k === 'escape') {
      game.togglePause();
      return;
    }
    if (game.screen === 'title' && (k === 'enter' || k === ' ')) {
      game.start();
      return;
    }
    if (game.screen === 'over' && (k === 'enter' || k === ' ')) {
      game.restart();
      return;
    }
    if (game.screen !== 'play') return;
    if (TOOL_KEYS[e.key]) {
      world.tool = TOOL_KEYS[e.key];
      sfx.click();
      return;
    }
    if (SEED_KEYS[e.key]) {
      const seedId = SEED_KEYS[e.key];
      world.seedId = seedId;
      if ((world.seeds[seedId] ?? 0) <= 0) {
        if (buySeed(world, seedId)) {
          world.tool = 'plant';
          sfx.buy();
        } else sfx.error();
      } else {
        world.tool = 'plant';
        sfx.click();
      }
      return;
    }
    if (k === 'n') {
      if (endDay(world) && !world.over) sfx.day();
      return;
    }
    if (k === ' ' || k === 'enter') {
      e.preventDefault();
      actOnPlot(world.gardener.row * 8 + world.gardener.col);
      return;
    }
    const moves = {
      arrowup: [0, -1], w: [0, -1],
      arrowdown: [0, 1], s: [0, 1],
      arrowleft: [-1, 0], a: [-1, 0],
      arrowright: [1, 0], d: [1, 0],
    };
    const m = moves[k];
    if (m) {
      e.preventDefault();
      world.gardener.col = Math.max(0, Math.min(7, world.gardener.col + m[0]));
      world.gardener.row = Math.max(0, Math.min(2, world.gardener.row + m[1]));
      sfx.click();
    }
  }

  function attach(canvas) {
    canvas.addEventListener('mousemove', (e) => {
      const p = toLogical(e.clientX, e.clientY, canvas);
      state.mouse.x = p.x;
      state.mouse.y = p.y;
      refreshHover(canvas);
    });
    canvas.addEventListener('mouseleave', () => {
      state.mouse.x = -1;
      state.mouse.y = -1;
      state.hoverId = null;
    });
    canvas.addEventListener('click', (e) => {
      const p = toLogical(e.clientX, e.clientY, canvas);
      state.mouse.x = p.x;
      state.mouse.y = p.y;
      refreshHover(canvas);
      clickZone(state.hoverId);
    });
    window.addEventListener('keydown', onKeyDown);
  }

  return { state, attach, refreshHover, clickZone };
}
