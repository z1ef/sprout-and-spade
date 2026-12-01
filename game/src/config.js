// Sprout & Spade — configuration: crops, seasons, tools and the garden layout.
// All numbers are in the game's logical pixels (1280 x 480) and in-game days.

export const VIEW = { width: 1280, height: 480 };

export const CROPS = [
  { id: 'lettuce', name: 'Lettuce', leaf: '#69b34c', fruit: '#8ed081', days: 2, cost: 2, sell: 5, seasons: ['spring', 'summer'], blurb: 'Quick and easy' },
  { id: 'carrot', name: 'Carrot', leaf: '#4e9b47', fruit: '#e8833a', days: 3, cost: 3, sell: 8, seasons: ['spring', 'autumn'], blurb: 'Sweet roots' },
  { id: 'strawberry', name: 'Strawberry', leaf: '#3f8f3a', fruit: '#e23b4e', days: 4, cost: 5, sell: 14, seasons: ['spring', 'summer'], blurb: 'Berry sweet' },
  { id: 'sunflower', name: 'Sunflower', leaf: '#5a9e3f', fruit: '#f2c230', days: 4, cost: 4, sell: 10, seasons: ['summer'], blurb: 'Tall and sunny' },
  { id: 'tomato', name: 'Tomato', leaf: '#3c7d33', fruit: '#d9382b', days: 5, cost: 6, sell: 16, seasons: ['summer', 'autumn'], blurb: 'Vine-ripened' },
  { id: 'pumpkin', name: 'Pumpkin', leaf: '#4a7d2e', fruit: '#e07b24', days: 6, cost: 8, sell: 22, seasons: ['autumn'], blurb: 'Festival star' },
];

export function cropById(id) {
  return CROPS.find((c) => c.id === id) ?? CROPS[0];
}

export const SEASONS = [
  { id: 'spring', name: 'Spring', days: 10, grass: '#7ec850', grassDark: '#67a843', sky: '#bfe8a8', accent: '#f7a8c4' },
  { id: 'summer', name: 'Summer', days: 10, grass: '#5fb53e', grassDark: '#4c9a30', sky: '#a5e08a', accent: '#ffd94d' },
  { id: 'autumn', name: 'Autumn', days: 10, grass: '#a8a04a', grassDark: '#8f8840', sky: '#e8c98a', accent: '#e07b24' },
  { id: 'festival', name: 'Festival', days: 1, grass: '#c98f4e', grassDark: '#a87a42', sky: '#f2d49b', accent: '#d9382b' },
];

export const GOAL_COINS = 300;
export const START_COINS = 30;
export const START_SEEDS = { lettuce: 3, carrot: 2, sunflower: 1, strawberry: 0, tomato: 0, pumpkin: 0 };
export const TOTAL_DAYS = 30; // 3 seasons x 10 days; day 31 is the Harvest Festival

export function seasonOf(day) {
  if (day <= 10) return SEASONS[0];
  if (day <= 20) return SEASONS[1];
  if (day <= 30) return SEASONS[2];
  return SEASONS[3];
}

export function seasonDay(day) {
  if (day <= 10) return day;
  if (day <= 20) return day - 10;
  if (day <= 30) return day - 20;
  return 1;
}

export const TOOLS = [
  { id: 'hoe', name: 'Hoe', key: '1', blurb: 'Till grass into soil' },
  { id: 'can', name: 'Watering can', key: '2', blurb: 'Water a plot' },
  { id: 'basket', name: 'Basket', key: '3', blurb: 'Harvest ripe crops' },
];

export const TOOL_KEYS = { 1: 'hoe', 2: 'can', 3: 'basket' };
export const SEED_KEYS = { 4: 'lettuce', 5: 'carrot', 6: 'strawberry', 7: 'sunflower', 8: 'tomato', 9: 'pumpkin' };

// Garden geometry (logical pixels).
export const LAYOUT = {
  topH: 46,
  toolbar: { x: 8, y: 54, w: 142, toolH: 40, seedH: 34 },
  garden: { x: 158, y: 54, plotW: 88, plotH: 100, gapX: 6, gapY: 12, cols: 8, rows: 3, bedPad: 12 },
  panel: { x: 1010, y: 54, w: 262 },
};

export function plotRect(col, row) {
  const g = LAYOUT.garden;
  return {
    x: g.x + g.bedPad + col * (g.plotW + g.gapX),
    y: g.y + g.bedPad + row * (g.plotH + g.gapY),
    w: g.plotW,
    h: g.plotH,
  };
}

export function plotAt(px, py) {
  const g = LAYOUT.garden;
  for (let row = 0; row < g.rows; row += 1) {
    for (let col = 0; col < g.cols; col += 1) {
      const r = plotRect(col, row);
      if (px >= r.x && px < r.x + r.w && py >= r.y && py < r.y + r.h) return { col, row, index: row * g.cols + col };
    }
  }
  return null;
}

export const WEATHER = {
  sunny: { name: 'Sunny', rain: false },
  cloudy: { name: 'Cloudy', rain: false },
  rainy: { name: 'Rainy', rain: true },
};

export const SNAIL_CHANCE = 0.3;
export const MAX_SNAILS = 2;
