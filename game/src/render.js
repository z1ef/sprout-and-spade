// Sprout & Spade — all drawing: the garden, the crops at every stage, the
// gardener with their tool in hand, the season calendar, the inventories and
// the title / pause / festival screens. Canvas 2D only, no image files.

import {
  CROPS, GOAL_COINS, LAYOUT, TOTAL_DAYS, VIEW, cropById, plotAt, plotRect,
  seasonDay, seasonOf,
} from './config.js';
import { basketCount, basketValue, cropStage, isMature, totalScore } from './world.js';
import { makeRng } from './rng.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSE = 'pause';
export const SCREEN_OVER = 'over';

// ---- tiny drawing helpers -------------------------------------------------

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function circle(ctx, x, y, r, fill) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
}

function ellipse(ctx, x, y, rx, ry, rot, fill) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
}

function leaf(ctx, x, y, len, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.beginPath();
  ctx.ellipse(0, -len / 2, len * 0.28, len / 2, 0, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

function text(ctx, s, x, y, size, color, align = 'left', bold = false) {
  ctx.font = `${bold ? 'bold ' : ''}${size}px "Trebuchet MS", "Segoe UI", sans-serif`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
}

// ---- particles (water drops, floating +coins) ------------------------------

const droplets = [];
const floats = [];

export function spawnWater(x, y) {
  for (let i = 0; i < 14; i += 1) {
    droplets.push({ x: x - 18 + Math.random() * 36, y: y - 6, vy: 40 + Math.random() * 60, life: 0.7 + Math.random() * 0.3 });
  }
}

export function spawnFloat(x, y, label, color) {
  floats.push({ x, y, label, color, life: 1.4 });
}

export function updateFx(dt) {
  for (let i = droplets.length - 1; i >= 0; i -= 1) {
    const d = droplets[i];
    d.y += d.vy * dt;
    d.life -= dt;
    if (d.life <= 0) droplets.splice(i, 1);
  }
  for (let i = floats.length - 1; i >= 0; i -= 1) {
    const f = floats[i];
    f.y -= 26 * dt;
    f.life -= dt;
    if (f.life <= 0) floats.splice(i, 1);
  }
}

function drawFx(ctx) {
  ctx.save();
  for (const d of droplets) {
    ctx.globalAlpha = Math.min(1, d.life * 2);
    circle(ctx, d.x, d.y, 2.5, '#5db9e8');
  }
  for (const f of floats) {
    ctx.globalAlpha = Math.min(1, f.life);
    text(ctx, f.label, f.x, f.y, 17, f.color, 'center', true);
  }
  ctx.restore();
}

// ---- crops -----------------------------------------------------------------

function drawCrop(ctx, crop, stage, cx, baseY, wilted) {
  const leafColor = wilted ? '#8a7a3a' : crop.leaf;
  const droop = wilted ? 0.5 : 0;
  if (stage === 0) {
    circle(ctx, cx - 8, baseY - 4, 2.5, '#5a3d24');
    circle(ctx, cx + 6, baseY - 3, 2.5, '#5a3d24');
    circle(ctx, cx + 1, baseY - 7, 2.5, '#5a3d24');
    return;
  }
  if (stage === 1) {
    leaf(ctx, cx - 4, baseY - 4, 16, -0.5 - droop, leafColor);
    leaf(ctx, cx + 4, baseY - 4, 16, 0.5 + droop, leafColor);
    return;
  }
  // stages 2 and 3 share a bush; stage 3 adds the crop's fruit.
  const s = stage === 3 ? 1.25 : 1;
  if (crop.id === 'sunflower' && stage === 3) {
    ctx.strokeStyle = leafColor;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx, baseY);
    ctx.lineTo(cx, baseY - 44);
    ctx.stroke();
    leaf(ctx, cx - 2, baseY - 18, 18, -0.7, leafColor);
    leaf(ctx, cx + 2, baseY - 26, 18, 0.7, leafColor);
    circle(ctx, cx, baseY - 50, 13, crop.fruit);
    circle(ctx, cx, baseY - 50, 7, '#6b4423');
    return;
  }
  if (crop.id === 'pumpkin' && stage === 3) {
    leaf(ctx, cx - 16, baseY - 6, 22, -0.6 - droop, leafColor);
    leaf(ctx, cx + 16, baseY - 6, 22, 0.6 + droop, leafColor);
    circle(ctx, cx - 8, baseY - 12, 13, crop.fruit);
    circle(ctx, cx + 10, baseY - 10, 11, crop.fruit);
    ctx.strokeStyle = '#b85f14';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(cx - 8, baseY - 12, 8, -1.2, 1.2);
    ctx.arc(cx + 10, baseY - 10, 7, -1.2, 1.2);
    ctx.stroke();
    return;
  }
  if (crop.id === 'carrot' && stage === 3) {
    leaf(ctx, cx - 5, baseY - 16, 22, -0.35 - droop, leafColor);
    leaf(ctx, cx + 5, baseY - 16, 22, 0.35 + droop, leafColor);
    leaf(ctx, cx, baseY - 20, 24, 0, leafColor);
    ellipse(ctx, cx - 6, baseY - 6, 6, 7, 0.2, crop.fruit);
    ellipse(ctx, cx + 7, baseY - 5, 6, 7, -0.2, crop.fruit);
    return;
  }
  // generic bush: lettuce, strawberry, tomato
  leaf(ctx, cx - 14, baseY - 6, 20 * s, -0.7 - droop, leafColor);
  leaf(ctx, cx + 14, baseY - 6, 20 * s, 0.7 + droop, leafColor);
  leaf(ctx, cx - 6, baseY - 12, 22 * s, -0.25 - droop, leafColor);
  leaf(ctx, cx + 6, baseY - 12, 22 * s, 0.25 + droop, leafColor);
  leaf(ctx, cx, baseY - 16, 22 * s, 0, leafColor);
  if (stage === 3) {
    if (crop.id === 'lettuce') {
      circle(ctx, cx, baseY - 12, 12, crop.fruit);
      circle(ctx, cx - 6, baseY - 8, 8, '#a5e39a');
    } else if (crop.id === 'strawberry') {
      circle(ctx, cx - 10, baseY - 10, 5, crop.fruit);
      circle(ctx, cx + 9, baseY - 14, 5, crop.fruit);
      circle(ctx, cx + 1, baseY - 6, 5, crop.fruit);
      circle(ctx, cx - 2, baseY - 18, 4.5, '#ff7a8a');
    } else if (crop.id === 'tomato') {
      circle(ctx, cx - 11, baseY - 10, 6.5, crop.fruit);
      circle(ctx, cx + 10, baseY - 13, 6.5, crop.fruit);
      circle(ctx, cx, baseY - 7, 6.5, '#ef6a4a');
    }
  }
}

// ---- the gardener ----------------------------------------------------------

function drawGardener(ctx, world, t) {
  const g = world.gardener;
  const r = plotRect(g.col, g.row);
  const x = r.x + r.w / 2;
  const y = r.y + r.h + 4;
  const bob = Math.sin(t * 6) * 1.5;
  ctx.save();
  ctx.translate(x, y + bob);
  // legs / overalls
  ctx.fillStyle = '#3f6fb5';
  rr(ctx, -9, -16, 18, 16, 4);
  ctx.fill();
  // shirt
  ctx.fillStyle = '#e8e0c8';
  rr(ctx, -10, -30, 20, 16, 5);
  ctx.fill();
  // head + straw hat
  circle(ctx, 0, -36, 9, '#f2c89b');
  ctx.fillStyle = '#e8c96a';
  ellipse(ctx, 0, -42, 14, 4.5, 0, '#e8c96a');
  ctx.beginPath();
  ctx.arc(0, -42, 7, Math.PI, 0);
  ctx.fillStyle = '#e8c96a';
  ctx.fill();
  // arm + tool in hand
  ctx.strokeStyle = '#f2c89b';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(8, -26);
  ctx.lineTo(16, -18);
  ctx.stroke();
  if (world.tool === 'can') {
    ctx.fillStyle = '#2f8f8f';
    rr(ctx, 12, -24, 16, 12, 3);
    ctx.fill();
    ctx.strokeStyle = '#2f8f8f';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(28, -20);
    ctx.lineTo(36, -26);
    ctx.stroke();
    circle(ctx, 36, -26, 2.5, '#2f8f8f');
  } else if (world.tool === 'hoe') {
    ctx.strokeStyle = '#8a6a3f';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(14, -18);
    ctx.lineTo(24, -34);
    ctx.stroke();
    ctx.fillStyle = '#9aa0a6';
    ctx.beginPath();
    ctx.moveTo(24, -34);
    ctx.lineTo(32, -30);
    ctx.lineTo(28, -26);
    ctx.lineTo(22, -29);
    ctx.closePath();
    ctx.fill();
  } else if (world.tool === 'basket') {
    ctx.strokeStyle = '#a8763e';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(14, -18);
    ctx.lineTo(26, -8);
    ctx.stroke();
    ctx.fillStyle = '#c89a5a';
    rr(ctx, 20, -10, 18, 12, 3);
    ctx.fill();
  } else {
    // planting: a seed packet in hand
    ctx.fillStyle = '#f2e6c8';
    rr(ctx, 12, -26, 12, 16, 2);
    ctx.fill();
    ctx.fillStyle = cropById(world.seedId).leaf;
    circle(ctx, 18, -18, 4, cropById(world.seedId).leaf);
  }
  ctx.restore();
}

function drawSnail(ctx, x, y) {
  ctx.fillStyle = '#b08954';
  ellipse(ctx, x, y - 2, 12, 5, 0, '#b08954');
  ctx.beginPath();
  ctx.arc(x - 2, y - 8, 7, 0, Math.PI * 2);
  ctx.fillStyle = '#d9a066';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x - 2, y - 8, 3.5, 0, Math.PI * 2);
  ctx.fillStyle = '#8a5a2e';
  ctx.fill();
}

// ---- scenery ---------------------------------------------------------------

function drawBackground(ctx, world) {
  const s = seasonOf(world.day);
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  grad.addColorStop(0, s.sky);
  grad.addColorStop(1, s.grass);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  // speckles, seeded so they never move
  const rng = makeRng(world.seed * 7919 + 13);
  for (let i = 0; i < 90; i += 1) {
    const x = rng() * VIEW.width;
    const y = 50 + rng() * (VIEW.height - 60);
    ctx.globalAlpha = 0.12;
    circle(ctx, x, y, 1.5 + rng() * 2, rng() < 0.5 ? s.grassDark : '#ffffff');
  }
  ctx.globalAlpha = 1;
  // flower dots along the top edge of the garden
  for (let i = 0; i < 14; i += 1) {
    const x = 170 + i * 58 + ((i * 37) % 20);
    circle(ctx, x, 470, 3, i % 3 === 0 ? s.accent : '#ffffff');
    circle(ctx, x + 24, 468, 2.5, '#ffd94d');
  }
  // wooden fence behind the beds
  ctx.fillStyle = '#a8763e';
  ctx.fillRect(158, 48, 844, 4);
  for (let x = 168; x < 1000; x += 42) {
    ctx.fillRect(x, 40, 6, 12);
  }
}

function drawTopBar(ctx, world) {
  const s = seasonOf(world.day);
  ctx.fillStyle = 'rgba(20, 40, 16, 0.72)';
  rr(ctx, 0, 0, VIEW.width, LAYOUT.topH, 0);
  ctx.fill();
  text(ctx, 'Sprout & Spade', 14, 24, 21, '#fff8e0', 'left', true);
  // season calendar: 4 blocks, 10 day cells each (Festival: 1)
  let cx = 250;
  const seasons = [
    { name: 'Spring', days: 10, offset: 0 },
    { name: 'Summer', days: 10, offset: 10 },
    { name: 'Autumn', days: 10, offset: 20 },
    { name: 'Festival', days: 1, offset: 30 },
  ];
  for (const block of seasons) {
    text(ctx, block.name, cx, 12, 10, '#d8e8c8', 'left', true);
    for (let d = 0; d < block.days; d += 1) {
      const dayNo = block.offset + d + 1;
      const x = cx + d * 13;
      const current = dayNo === world.day;
      const past = dayNo < world.day;
      ctx.fillStyle = current ? '#ffd94d' : past ? 'rgba(255,255,255,0.55)' : 'rgba(255,255,255,0.18)';
      rr(ctx, x, 20, 11, 11, 2);
      ctx.fill();
      if (current) {
        ctx.strokeStyle = '#7a4a00';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    }
    cx += block.days * 13 + 22;
  }
  // day + weather
  const wx = 1010;
  text(ctx, `Day ${world.day} of ${TOTAL_DAYS + 1}`, wx, 16, 13, '#ffffff', 'left', true);
  const wName = world.weather === 'sunny' ? 'Sunny' : world.weather === 'cloudy' ? 'Cloudy' : 'Rainy';
  text(ctx, wName, wx, 34, 12, '#d8e8c8', 'left');
  // weather icon
  if (world.weather === 'sunny') {
    circle(ctx, 985, 24, 9, '#ffd94d');
    ctx.strokeStyle = '#ffd94d';
    ctx.lineWidth = 2;
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(985 + Math.cos(a) * 12, 24 + Math.sin(a) * 12);
      ctx.lineTo(985 + Math.cos(a) * 15, 24 + Math.sin(a) * 15);
      ctx.stroke();
    }
  } else if (world.weather === 'cloudy') {
    ctx.fillStyle = '#cfd8dc';
    circle(ctx, 980, 26, 7, '#cfd8dc');
    circle(ctx, 990, 22, 8, '#cfd8dc');
    circle(ctx, 998, 26, 6, '#cfd8dc');
  } else {
    ctx.fillStyle = '#90a4ae';
    circle(ctx, 980, 22, 7, '#90a4ae');
    circle(ctx, 990, 18, 8, '#90a4ae');
    ctx.strokeStyle = '#5db9e8';
    ctx.lineWidth = 2;
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath();
      ctx.moveTo(978 + i * 8, 30);
      ctx.lineTo(976 + i * 8, 36);
      ctx.stroke();
    }
  }
  // coins
  circle(ctx, 1150, 23, 11, '#ffd94d');
  ctx.strokeStyle = '#b8860b';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(1150, 23, 7, 0, Math.PI * 2);
  ctx.stroke();
  text(ctx, `${world.coins}`, 1166, 24, 19, '#ffffff', 'left', true);
  text(ctx, 'coins', 1166, 38, 10, '#d8e8c8', 'left');
  void s;
}

// ---- toolbar (tools + seeds) ------------------------------------------------

const TOOL_ICONS = { hoe: 'Hoe', can: 'Can', basket: 'Basket' };

function drawToolbar(ctx, world, hover) {
  const tb = LAYOUT.toolbar;
  ctx.fillStyle = 'rgba(20, 40, 16, 0.55)';
  rr(ctx, tb.x, tb.y, tb.w, 414, 10);
  ctx.fill();
  text(ctx, 'TOOLS', tb.x + 10, tb.y + 14, 11, '#cfe8b8', 'left', true);
  const tools = [
    { id: 'hoe', label: 'Hoe', key: '1' },
    { id: 'can', label: 'Watering can', key: '2' },
    { id: 'basket', label: 'Basket', key: '3' },
  ];
  let y = tb.y + 26;
  for (const t of tools) {
    const sel = world.tool === t.id;
    const hov = hover === `tool:${t.id}`;
    ctx.fillStyle = sel ? '#ffd94d' : hov ? '#5a7a4a' : '#3c5a30';
    rr(ctx, tb.x + 6, y, tb.w - 12, tb.toolH, 7);
    ctx.fill();
    text(ctx, t.label, tb.x + 14, y + 15, 13, sel ? '#3a2a00' : '#ffffff', 'left', true);
    text(ctx, `[${t.key}]`, tb.x + tb.w - 16, y + 15, 11, sel ? '#7a5a00' : '#cfe8b8', 'right');
    text(ctx, t.id === 'hoe' ? 'Till grass' : t.id === 'can' ? 'Water a plot' : 'Harvest ripe', tb.x + 14, y + 30, 10, sel ? '#7a5a00' : '#a8c898', 'left');
    y += tb.toolH + 5;
  }
  text(ctx, 'SEEDS — click to plant', tb.x + 10, y + 12, 11, '#cfe8b8', 'left', true);
  y += 24;
  const keyFor = ['4', '5', '6', '7', '8', '9'];
  for (let i = 0; i < CROPS.length; i += 1) {
    const c = CROPS[i];
    const sel = world.tool === 'plant' && world.seedId === c.id;
    const hov = hover === `seed:${c.id}`;
    ctx.fillStyle = sel ? '#ffd94d' : hov ? '#5a7a4a' : '#3c5a30';
    rr(ctx, tb.x + 6, y, tb.w - 12, tb.seedH, 7);
    ctx.fill();
    circle(ctx, tb.x + 18, y + 17, 7, c.fruit);
    text(ctx, c.name, tb.x + 30, y + 12, 12, sel ? '#3a2a00' : '#ffffff', 'left', true);
    text(ctx, `${c.cost}c · own ${world.seeds[c.id]}`, tb.x + 30, y + 25, 10, sel ? '#7a5a00' : '#a8c898', 'left');
    text(ctx, `[${keyFor[i]}]`, tb.x + tb.w - 14, y + 12, 10, sel ? '#7a5a00' : '#cfe8b8', 'right');
    y += tb.seedH + 4;
  }
  void TOOL_ICONS;
}

// ---- garden ------------------------------------------------------------------

function drawGarden(ctx, world, hoverPlot) {
  const g = LAYOUT.garden;
  for (let row = 0; row < g.rows; row += 1) {
    for (let col = 0; col < g.cols; col += 1) {
      const index = row * g.cols + col;
      const plot = world.plots[index];
      const r = plotRect(col, row);
      const hov = hoverPlot === index;
      if (plot.state === 'grass') {
        ctx.fillStyle = hov ? '#8fd45f' : '#79bd4a';
        rr(ctx, r.x, r.y, r.w, r.h, 8);
        ctx.fill();
        ctx.strokeStyle = '#5a9e3f';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(r.x + 14, r.y + 30);
        ctx.lineTo(r.x + 18, r.y + 18);
        ctx.moveTo(r.x + 40, r.y + 60);
        ctx.lineTo(r.x + 44, r.y + 48);
        ctx.moveTo(r.x + 64, r.y + 34);
        ctx.lineTo(r.x + 68, r.y + 22);
        ctx.stroke();
      } else {
        ctx.fillStyle = plot.watered ? '#5a3d24' : '#7a5230';
        rr(ctx, r.x, r.y, r.w, r.h, 8);
        ctx.fill();
        ctx.strokeStyle = plot.watered ? '#4a3018' : '#8a6238';
        ctx.lineWidth = 2;
        for (let fy = 1; fy <= 3; fy += 1) {
          ctx.beginPath();
          ctx.moveTo(r.x + 8, r.y + (r.h / 4) * fy);
          ctx.lineTo(r.x + r.w - 8, r.y + (r.h / 4) * fy);
          ctx.stroke();
        }
        if (plot.watered) {
          ctx.fillStyle = 'rgba(93, 185, 232, 0.85)';
          circle(ctx, r.x + 14, r.y + 14, 2.5, 'rgba(93, 185, 232, 0.85)');
          circle(ctx, r.x + 70, r.y + 22, 2.5, 'rgba(93, 185, 232, 0.85)');
          circle(ctx, r.x + 40, r.y + 84, 2.5, 'rgba(93, 185, 232, 0.85)');
        }
        if (plot.state === 'planted' && plot.crop) {
          const stage = cropStage(plot);
          drawCrop(ctx, cropById(plot.crop), stage, r.x + r.w / 2, r.y + r.h - 14, plot.wilted);
          if (isMature(plot)) {
            ctx.strokeStyle = '#ffd94d';
            ctx.lineWidth = 2.5;
            ctx.setLineDash([6, 4]);
            rr(ctx, r.x + 3, r.y + 3, r.w - 6, r.h - 6, 7);
            ctx.stroke();
            ctx.setLineDash([]);
            text(ctx, 'RIPE', r.x + r.w / 2, r.y + 12, 10, '#ffd94d', 'center', true);
          } else if (plot.wilted) {
            text(ctx, 'THIRSTY', r.x + r.w / 2, r.y + 12, 10, '#ffb14d', 'center', true);
          }
          if (plot.snail) drawSnail(ctx, r.x + r.w - 18, r.y + r.h - 10);
        }
      }
      if (hov) {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        rr(ctx, r.x + 1, r.y + 1, r.w - 2, r.h - 2, 8);
        ctx.stroke();
      }
    }
  }
}

// ---- right panel ---------------------------------------------------------------

function drawPanel(ctx, world, hover) {
  const p = LAYOUT.panel;
  ctx.fillStyle = 'rgba(20, 40, 16, 0.55)';
  rr(ctx, p.x, p.y, p.w, 414, 10);
  ctx.fill();
  let y = p.y + 14;
  text(ctx, 'HARVEST BASKET', p.x + 12, y, 11, '#cfe8b8', 'left', true);
  text(ctx, `${basketCount(world)} crops`, p.x + p.w - 12, y, 11, '#ffffff', 'right', true);
  y += 22;
  for (const c of CROPS) {
    circle(ctx, p.x + 20, y, 6, c.fruit);
    text(ctx, c.name, p.x + 32, y, 12, '#ffffff', 'left');
    text(ctx, `x ${world.basket[c.id]}`, p.x + 120, y, 12, '#ffd94d', 'left', true);
    text(ctx, `picked ${world.harvest[c.id]}`, p.x + p.w - 12, y, 10, '#a8c898', 'right');
    y += 21;
  }
  const value = basketValue(world);
  const hovSell = hover === 'sell';
  ctx.fillStyle = value > 0 ? (hovSell ? '#e8a83a' : '#d99414') : '#5a6a50';
  rr(ctx, p.x + 10, y + 4, p.w - 20, 34, 7);
  ctx.fill();
  text(ctx, value > 0 ? `Sell basket — ${value} coins` : 'Sell basket — empty', p.x + p.w / 2, y + 21, 13, '#ffffff', 'center', true);
  y += 46;
  // goal bar
  const score = totalScore(world);
  text(ctx, `Festival goal: ${score} / ${GOAL_COINS} coins`, p.x + 12, y + 8, 12, '#ffffff', 'left', true);
  ctx.fillStyle = 'rgba(255,255,255,0.2)';
  rr(ctx, p.x + 12, y + 20, p.w - 24, 10, 5);
  ctx.fill();
  ctx.fillStyle = '#ffd94d';
  rr(ctx, p.x + 12, y + 20, Math.max(10, (p.w - 24) * Math.min(1, score / GOAL_COINS)), 10, 5);
  ctx.fill();
  y += 40;
  // end day button
  const hovDay = hover === 'endday';
  ctx.fillStyle = hovDay ? '#6fae4a' : '#4e8f33';
  rr(ctx, p.x + 10, y + 4, p.w - 20, 40, 8);
  ctx.fill();
  text(ctx, 'End day  [N]', p.x + p.w / 2, y + 24, 15, '#ffffff', 'center', true);
  y += 52;
  // message
  text(ctx, 'GARDEN NOTE', p.x + 12, y + 8, 11, '#cfe8b8', 'left', true);
  y += 20;
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  rr(ctx, p.x + 10, y, p.w - 20, 52, 7);
  ctx.fill();
  wrapText(ctx, world.message, p.x + 18, y + 10, p.w - 36, 12, '#fff8e0');
  y += 62;
  text(ctx, 'Move: WASD / arrows · Use tool: Space', p.x + 12, y + 6, 10, '#a8c898', 'left');
  text(ctx, 'Pause [P] · Sound [M]', p.x + 12, y + 20, 10, '#a8c898', 'left');
}

function wrapText(ctx, s, x, y, maxW, size, color) {
  ctx.font = `${size}px "Trebuchet MS", "Segoe UI", sans-serif`;
  ctx.fillStyle = color;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  const words = s.split(' ');
  let line = '';
  let ly = y;
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxW && line) {
      ctx.fillText(line, x, ly);
      line = w;
      ly += size + 4;
    } else {
      line = test;
    }
  }
  if (line) ctx.fillText(line, x, ly);
}

// ---- screens -------------------------------------------------------------------

function drawTitle(ctx, demoWorld, t) {
  drawBackground(ctx, demoWorld);
  drawGarden(ctx, demoWorld, -1);
  ctx.fillStyle = 'rgba(10, 26, 10, 0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  text(ctx, 'Sprout & Spade', VIEW.width / 2, 118, 58, '#fff8e0', 'center', true);
  text(ctx, 'A cozy little gardening game — grow it, water it, sell it at the Harvest Festival.', VIEW.width / 2, 162, 17, '#d8e8c8', 'center');
  text(ctx, 'Till the grass  ·  Plant seeds  ·  Water every day  ·  Harvest ripe crops  ·  Reach 300 coins', VIEW.width / 2, 196, 15, '#ffffff', 'center');
  const pulse = 0.75 + Math.sin(t * 3) * 0.25;
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#ffd94d';
  rr(ctx, VIEW.width / 2 - 130, 232, 260, 54, 12);
  ctx.fill();
  ctx.globalAlpha = 1;
  text(ctx, 'START GARDENING', VIEW.width / 2, 260, 20, '#3a2a00', 'center', true);
  text(ctx, 'Mouse: click plots and buttons  ·  Keys: 1-3 tools, 4-9 seeds, Space use, N end day', VIEW.width / 2, 322, 13, '#d8e8c8', 'center');
  text(ctx, 'In season crops grow twice as fast — watch the calendar. Rain waters for free.', VIEW.width / 2, 346, 13, '#d8e8c8', 'center');
  text(ctx, 'Snails steal a day of growth. Click them to shoo them away.', VIEW.width / 2, 370, 13, '#d8e8c8', 'center');
}

function drawPause(ctx) {
  ctx.fillStyle = 'rgba(10, 26, 10, 0.6)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  text(ctx, 'Paused', VIEW.width / 2, 210, 44, '#fff8e0', 'center', true);
  text(ctx, 'Press P or click anywhere to keep gardening', VIEW.width / 2, 258, 16, '#d8e8c8', 'center');
}

function drawOver(ctx, world) {
  ctx.fillStyle = 'rgba(10, 26, 10, 0.72)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const score = totalScore(world);
  text(ctx, 'Harvest Festival!', VIEW.width / 2, 108, 46, '#ffd94d', 'center', true);
  text(ctx, `Grade ${world.grade}  ·  ${score} coins in the purse`, VIEW.width / 2, 158, 20, '#ffffff', 'center', true);
  const rows = [
    ['Crops planted', `${world.stats.planted}`],
    ['Crops harvested', `${world.stats.harvested}`],
    ['Coins earned selling', `${world.stats.earned}`],
    ['Plots watered', `${world.stats.watered}`],
    ['Snails shooed', `${world.stats.snails}`],
  ];
  let y = 200;
  for (const [label, value] of rows) {
    text(ctx, label, VIEW.width / 2 - 130, y, 15, '#d8e8c8', 'left');
    text(ctx, value, VIEW.width / 2 + 130, y, 15, '#ffffff', 'right', true);
    y += 28;
  }
  text(ctx, score >= GOAL_COINS ? 'The blue ribbon is yours — a festival champion!' : `The ${GOAL_COINS}-coin ribbon waits for another season.`, VIEW.width / 2, y + 12, 15, '#fff8e0', 'center');
  ctx.fillStyle = '#ffd94d';
  rr(ctx, VIEW.width / 2 - 110, y + 44, 220, 48, 10);
  ctx.fill();
  text(ctx, 'GARDEN AGAIN', VIEW.width / 2, y + 68, 17, '#3a2a00', 'center', true);
}

// ---- zones (clickable regions) ---------------------------------------------------

export function zones(world, screen) {
  const list = [];
  if (screen === SCREEN_TITLE) {
    list.push({ id: 'start', x: VIEW.width / 2 - 130, y: 232, w: 260, h: 54 });
    return list;
  }
  if (screen === SCREEN_OVER) {
    // drawOver: rows start at y=200, 5 rows of 28, button at y+44.
    const y = 200 + 5 * 28 + 44;
    list.push({ id: 'restart', x: VIEW.width / 2 - 110, y, w: 220, h: 48 });
    return list;
  }
  if (screen === SCREEN_PAUSE) return [{ id: 'resume', x: 0, y: 0, w: VIEW.width, h: VIEW.height }];
  // play screen
  const tb = LAYOUT.toolbar;
  const tools = ['hoe', 'can', 'basket'];
  let y = tb.y + 26;
  for (const id of tools) {
    list.push({ id: `tool:${id}`, x: tb.x + 6, y, w: tb.w - 12, h: tb.toolH });
    y += tb.toolH + 5;
  }
  y += 24;
  for (const c of CROPS) {
    list.push({ id: `seed:${c.id}`, x: tb.x + 6, y, w: tb.w - 12, h: tb.seedH });
    y += tb.seedH + 4;
  }
  const p = LAYOUT.panel;
  // sell button: recompute its y the same way drawPanel does
  let py = p.y + 14 + 22 + CROPS.length * 21;
  list.push({ id: 'sell', x: p.x + 10, y: py + 4, w: p.w - 20, h: 34 });
  py += 46 + 40;
  list.push({ id: 'endday', x: p.x + 10, y: py + 4, w: p.w - 20, h: 40 });
  for (let i = 0; i < world.plots.length; i += 1) {
    const col = i % LAYOUT.garden.cols;
    const row = Math.floor(i / LAYOUT.garden.cols);
    const r = plotRect(col, row);
    list.push({ id: `plot:${i}`, x: r.x, y: r.y, w: r.w, h: r.h });
  }
  return list;
}

export function zoneAt(list, x, y) {
  for (const z of list) {
    if (x >= z.x && x < z.x + z.w && y >= z.y && y < z.y + z.h) return z.id;
  }
  return null;
}

// ---- frame -----------------------------------------------------------------------

export function draw(ctx, world, screen, demoWorld, hoverId, t) {
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);
  if (screen === SCREEN_TITLE) {
    drawTitle(ctx, demoWorld, t);
    return;
  }
  drawBackground(ctx, world);
  drawTopBar(ctx, world);
  const hoverPlot = hoverId && hoverId.startsWith('plot:') ? Number(hoverId.slice(5)) : -1;
  drawGarden(ctx, world, hoverPlot);
  drawToolbar(ctx, world, hoverId);
  drawPanel(ctx, world, hoverId);
  drawGardener(ctx, world, t);
  drawFx(ctx);
  if (screen === SCREEN_PAUSE) drawPause(ctx);
  if (screen === SCREEN_OVER) drawOver(ctx, world);
  void plotAt;
  void seasonDay;
}
