// Sprout & Spade — screenshot scenes. Each one plays the real rules forward
// from a fresh world for a fixed number of days, steered by a simple
// autopilot (till every plot, plant a mixed bed, water daily, harvest ripe
// crops, sell the basket), so the frame is what a real game looks like and
// the same seed always gives the same frame.

import { CROPS, cropById } from './config.js';
import { buySeed, endDay, plantSeed, sellBasket, useOnPlot } from './world.js';
import { SCREEN_PLAY } from './render.js';

const ROTATION = ['lettuce', 'carrot', 'strawberry', 'sunflower', 'tomato', 'pumpkin'];

/** Buy one seed of a crop when the purse allows; never loops on an empty purse. */
function stockSeed(world, crop) {
  const cost = cropById(crop).cost;
  while ((world.seeds[crop] ?? 0) < 1 && world.coins >= cost) buySeed(world, crop);
}

/** Till every plot, then plant the rotation across the beds. */
function plantAll(world, offset) {
  world.coins = Math.max(world.coins, 500); // staged scenes play mid-game, not broke
  world.tool = 'hoe';
  for (let i = 0; i < world.plots.length; i += 1) useOnPlot(world, i);
  for (let i = 0; i < world.plots.length; i += 1) {
    const crop = ROTATION[(i + offset) % ROTATION.length];
    world.seedId = crop;
    stockSeed(world, crop);
    world.tool = 'plant';
    plantSeed(world, i);
  }
}

/** Replant any empty soil so late beds stay full. */
function replant(world, day) {
  for (let i = 0; i < world.plots.length; i += 1) {
    if (world.plots[i].state === 'soil') {
      const crop = ROTATION[(i + day) % ROTATION.length];
      world.seedId = crop;
      stockSeed(world, crop);
      world.tool = 'plant';
      plantSeed(world, i);
    }
  }
}

/** One full day: water everything that needs it, harvest what's ripe, sell. */
function playDay(world, opts = {}) {
  const doHarvest = opts.harvest !== false;
  const doSell = opts.sell !== false;
  for (let i = 0; i < world.plots.length; i += 1) {
    const plot = world.plots[i];
    if (plot.state === 'planted' && !plot.watered) {
      world.tool = 'can';
      useOnPlot(world, i);
    }
  }
  if (doHarvest) {
    for (let i = 0; i < world.plots.length; i += 1) {
      const plot = world.plots[i];
      if (plot.state === 'planted' && plot.progress >= (CROPS.find((c) => c.id === plot.crop)?.days ?? 99)) {
        world.tool = 'basket';
        useOnPlot(world, i);
      }
    }
  }
  if (doSell) sellBasket(world);
  endDay(world);
}

/** Water every planted plot once, so the frame shows fresh dark soil. */
function waterAll(world) {
  for (let i = 0; i < world.plots.length; i += 1) {
    if (world.plots[i].state === 'planted') {
      world.tool = 'can';
      useOnPlot(world, i);
    }
  }
}

/** One autopilot day, for the play-test: till, plant, water, harvest, sell, end day. */
export function autoDay(world) {
  for (let i = 0; i < world.plots.length; i += 1) {
    if (world.plots[i].state === 'grass') {
      world.tool = 'hoe';
      useOnPlot(world, i);
    }
  }
  replant(world, world.day);
  playDay(world);
}

/**
 * Set `world` to the named scene and return the screen to draw over it.
 * garden: day 12, mixed beds at every stage, can in hand.
 * planting: day 2, fresh beds, seeds going in.
 * harvest: day 26, autumn beds full of ripe pumpkins and tomatoes.
 * autumn: day 22, autumn palette, pumpkins ripening, a snail or two.
 */
export function stageShot(name, world) {
  if (name === 'planting') {
    plantAll(world, 0);
    world.tool = 'plant';
    world.seedId = 'carrot';
    endDay(world);
    world.coins = 12; // day 2: the purse is still nearly empty
    return { screen: SCREEN_PLAY };
  }
  if (name === 'harvest') {
    plantAll(world, 1);
    for (let d = 1; d < 24; d += 1) {
      if (world.over) break;
      playDay(world);
      replant(world, d);
    }
    // last two days: harvest but don't sell, so ripe crops and a full basket show
    for (let d = 24; d < 26; d += 1) {
      if (world.over) break;
      playDay(world, { sell: false });
      replant(world, d);
    }
    waterAll(world);
    world.tool = 'basket';
    world.coins = 210;
    return { screen: SCREEN_PLAY };
  }
  if (name === 'autumn') {
    plantAll(world, 4);
    for (let d = 1; d < 20; d += 1) {
      if (world.over) break;
      playDay(world);
      replant(world, d + 2);
    }
    // last two days: no harvest, no sell — pumpkins ripen in place
    for (let d = 20; d < 22; d += 1) {
      if (world.over) break;
      playDay(world, { harvest: false, sell: false });
      replant(world, d + 2);
    }
    waterAll(world);
    world.tool = 'can';
    world.coins = 150;
    return { screen: SCREEN_PLAY };
  }
  // garden (default): day 12, summer beds at mixed stages.
  plantAll(world, 2);
  for (let d = 1; d < 10; d += 1) {
    if (world.over) break;
    playDay(world);
    replant(world, d + 1);
  }
  // last two days: no harvest, no sell — beds show every growth stage
  for (let d = 10; d < 12; d += 1) {
    if (world.over) break;
    playDay(world, { harvest: false, sell: false });
    replant(world, d + 1);
  }
  waterAll(world);
  world.tool = 'can';
  world.coins = 85;
  return { screen: SCREEN_PLAY };
}
