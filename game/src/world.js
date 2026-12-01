// Sprout & Spade — the garden itself: plots, crops, weather, pests, money.
// Pure rules, no drawing and no sound: the renderer and the screenshot
// autopilot both drive the world through these functions.

import {
  CROPS, GOAL_COINS, LAYOUT, MAX_SNAILS, SEASONS, SNAIL_CHANCE, START_COINS,
  START_SEEDS, TOTAL_DAYS, WEATHER, cropById, seasonOf,
} from './config.js';
import { chance, makeRng, pick } from './rng.js';

export const PLOT_GRASS = 'grass';
export const PLOT_SOIL = 'soil';
export const PLOT_PLANTED = 'planted';

export function createWorld(seed) {
  const rng = makeRng(seed);
  const plots = [];
  for (let i = 0; i < LAYOUT.garden.cols * LAYOUT.garden.rows; i += 1) {
    plots.push({ state: PLOT_GRASS, crop: null, progress: 0, watered: false, dryStreak: 0, wilted: false, snail: false });
  }
  const seeds = {};
  const harvest = {};
  const basket = {};
  for (const c of CROPS) {
    seeds[c.id] = START_SEEDS[c.id] ?? 0;
    harvest[c.id] = 0;
    basket[c.id] = 0;
  }
  return {
    seed,
    rng,
    day: 1,
    weather: 'sunny',
    coins: START_COINS,
    seeds,
    harvest,
    basket,
    plots,
    tool: 'hoe',
    seedId: 'lettuce',
    gardener: { col: 0, row: 2, px: 0, py: 0 },
    stats: { planted: 0, watered: 0, harvested: 0, earned: 0, sold: 0, snails: 0, days: 0 },
    message: 'Till the grass, plant seeds, water them every day.',
    over: false,
    grade: null,
    speckles: null, // filled lazily by the renderer from the seed
  };
}

export function season(world) {
  return seasonOf(world.day);
}

export function cropStage(plot) {
  if (plot.state !== PLOT_PLANTED || !plot.crop) return -1;
  const crop = cropById(plot.crop);
  if (plot.progress >= crop.days) return 3;
  if (plot.progress >= crop.days * 0.66) return 2;
  if (plot.progress >= crop.days * 0.33) return 1;
  return 0;
}

export function isMature(plot) {
  return cropStage(plot) === 3;
}

export function inSeason(world, crop) {
  return crop.seasons.includes(season(world).id);
}

export function basketValue(world) {
  let total = 0;
  for (const c of CROPS) total += (world.basket[c.id] ?? 0) * c.sell;
  return total;
}

export function basketCount(world) {
  return CROPS.reduce((n, c) => n + (world.basket[c.id] ?? 0), 0);
}

export function totalScore(world) {
  return world.coins + basketValue(world);
}

function say(world, text) {
  world.message = text;
}

/** Apply the currently selected tool (or the selected seed) to a plot. */
export function useOnPlot(world, index) {
  const plot = world.plots[index];
  if (!plot || world.over) return false;
  world.gardener.col = index % LAYOUT.garden.cols;
  world.gardener.row = Math.floor(index / LAYOUT.garden.cols);
  if (world.tool === 'plant') return plantSeed(world, index);
  if (world.tool === 'hoe') return useHoe(world, plot);
  if (world.tool === 'can') return useCan(world, plot);
  return useBasket(world, plot);
}

function useHoe(world, plot) {
  if (plot.state === PLOT_GRASS) {
    plot.state = PLOT_SOIL;
    say(world, 'Fresh soil, ready for seeds.');
    return true;
  }
  if (plot.state === PLOT_PLANTED) {
    const name = cropById(plot.crop).name;
    plot.state = PLOT_SOIL;
    plot.crop = null;
    plot.progress = 0;
    plot.wilted = false;
    plot.snail = false;
    say(world, `Pulled up the ${name}.`);
    return true;
  }
  say(world, 'Already tilled. Plant a seed here.');
  return false;
}

function useCan(world, plot) {
  if (plot.state === PLOT_GRASS) {
    say(world, 'Till the grass first, then water the soil.');
    return false;
  }
  if (plot.watered) {
    say(world, 'This plot is already watered today.');
    return false;
  }
  plot.watered = true;
  plot.dryStreak = 0;
  if (plot.wilted) {
    plot.wilted = false;
    say(world, 'The wilted plant perks up again.');
  } else {
    say(world, plot.state === PLOT_PLANTED ? 'Watered. The crop drinks it in.' : 'Watered the soil.');
  }
  world.stats.watered += 1;
  return true;
}

function useBasket(world, plot) {
  if (plot.snail) {
    plot.snail = false;
    world.stats.snails += 1;
    say(world, 'Shooed the snail away. The crop can breathe again.');
    return true;
  }
  if (plot.state !== PLOT_PLANTED || !isMature(plot)) {
    say(world, plot.state === PLOT_PLANTED ? 'Not ripe yet — give it sun and water.' : 'Nothing to harvest here.');
    return false;
  }
  const crop = cropById(plot.crop);
  world.basket[crop.id] += 1;
  world.harvest[crop.id] += 1;
  world.stats.harvested += 1;
  plot.state = PLOT_SOIL;
  plot.crop = null;
  plot.progress = 0;
  plot.wilted = false;
  say(world, `Harvested a ${crop.name}! Sell the basket to earn coins.`);
  return true;
}

/** Plant the selected seed on a tilled plot. */
export function plantSeed(world, index) {
  const plot = world.plots[index];
  if (!plot || world.over) return false;
  if (plot.state !== PLOT_SOIL) {
    say(world, plot.state === PLOT_GRASS ? 'Till this plot with the hoe first.' : 'Something already grows here.');
    return false;
  }
  const crop = cropById(world.seedId);
  if ((world.seeds[crop.id] ?? 0) <= 0) {
    say(world, `No ${crop.name} seeds left — buy more in the seed shop.`);
    return false;
  }
  world.seeds[crop.id] -= 1;
  plot.state = PLOT_PLANTED;
  plot.crop = crop.id;
  plot.progress = 0;
  plot.wilted = false;
  plot.snail = false;
  world.stats.planted += 1;
  world.gardener.col = index % LAYOUT.garden.cols;
  world.gardener.row = Math.floor(index / LAYOUT.garden.cols);
  say(world, inSeason(world, crop)
    ? `Planted ${crop.name} — in season, it will grow fast.`
    : `Planted ${crop.name} — out of season, it grows slowly.`);
  return true;
}

/** Buy one seed of the given crop, if the player can afford it. */
export function buySeed(world, cropId) {
  const crop = cropById(cropId);
  if (world.over) return false;
  if (world.coins < crop.cost) {
    say(world, `A ${crop.name} seed costs ${crop.cost} coins — not enough yet.`);
    return false;
  }
  world.coins -= crop.cost;
  world.seeds[crop.id] += 1;
  say(world, `Bought a ${crop.name} seed for ${crop.cost} coins.`);
  return true;
}

/** Sell everything in the harvest basket. */
export function sellBasket(world) {
  const value = basketValue(world);
  if (value <= 0) {
    say(world, 'The basket is empty — harvest ripe crops first.');
    return false;
  }
  const count = basketCount(world);
  world.coins += value;
  world.stats.earned += value;
  world.stats.sold += count;
  for (const c of CROPS) world.basket[c.id] = 0;
  say(world, `Sold ${count} crops for ${value} coins!`);
  return true;
}

function rollWeather(world) {
  const r = world.rng();
  world.weather = r < 0.55 ? 'sunny' : r < 0.8 ? 'cloudy' : 'rainy';
  if (WEATHER[world.weather].rain) {
    for (const plot of world.plots) {
      if (plot.state !== PLOT_GRASS) {
        plot.watered = true;
        plot.dryStreak = 0;
        if (plot.wilted) plot.wilted = false;
      }
    }
  }
}

function growOneDay(world) {
  for (const plot of world.plots) {
    if (plot.state !== PLOT_PLANTED) continue;
    if (plot.snail) continue; // a snail on the plot eats the day's growth
    const crop = cropById(plot.crop);
    if (plot.watered) {
      plot.progress += inSeason(world, crop) ? 1 : 0.5;
      plot.dryStreak = 0;
    } else {
      plot.dryStreak += 1;
      if (plot.dryStreak >= 2) plot.wilted = true;
    }
    if (plot.progress > crop.days) plot.progress = crop.days;
  }
}

function spawnSnails(world) {
  const planted = world.plots.filter((p) => p.state === PLOT_PLANTED && !p.snail);
  const snails = world.plots.filter((p) => p.snail).length;
  if (planted.length === 0 || snails >= MAX_SNAILS) return;
  if (chance(world.rng, SNAIL_CHANCE)) {
    pick(world.rng, planted).snail = true;
    say(world, 'A snail has moved onto a crop! Click it to shoo it away.');
  }
}

function gradeFor(score) {
  if (score >= GOAL_COINS) return 'S';
  if (score >= 220) return 'A';
  if (score >= 150) return 'B';
  if (score >= 80) return 'C';
  return 'D';
}

/** End the day: grow crops, roll tomorrow's weather, maybe a snail. */
export function endDay(world) {
  if (world.over) return false;
  growOneDay(world);
  for (const plot of world.plots) plot.watered = false;
  world.day += 1;
  world.stats.days += 1;
  if (world.day > TOTAL_DAYS) {
    world.over = true;
    world.grade = gradeFor(totalScore(world));
    const score = totalScore(world);
    say(world, score >= GOAL_COINS
      ? `Harvest Festival! ${score} coins — the garden wins the blue ribbon!`
      : `Harvest Festival! ${score} coins — a good season's work.`);
    return true;
  }
  rollWeather(world);
  spawnSnails(world);
  if (world.weather === 'rainy' && !world.message.startsWith('A snail')) {
    say(world, `Day ${world.day} — rain waters every plot for free.`);
  } else if (!world.message.startsWith('A snail')) {
    say(world, `Day ${world.day} — ${seasonOf(world.day).name}. Water anything thirsty.`);
  }
  return true;
}

export { GOAL_COINS, SEASONS };
