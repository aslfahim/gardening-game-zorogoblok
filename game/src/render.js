// ROOTBOUND HOLLOW — all drawing: cave, beds, HUD, seed and harvest
// inventories, season calendar, tools, title and day/season-end screens.
// Everything is canvas-drawn from the game state; no images are loaded.

import {
  CROPS, DAYS_PER_SEASON, DAY_SECONDS, GOAL_COINS, LAYOUT, SEASONS, VIEW_H, VIEW_W,
  basketCount, basketValue, cropById, plotIndexAt, plotRect, seasonOf,
} from './state.js';
import { isMature, stageOf } from './sim.js';
import { drawCrop, drawLantern, drawMite, drawSeedIcon, drawWateringCan } from './sprites.js';

const INK = '#ffe9b8';
const MUTED = '#c9a68a';
const PANEL = '#241a12';
const PANEL_EDGE = '#4a3421';
const AMBER = '#ffb347';
const GOLD = '#ffd76b';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = PANEL;
  rr(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = PANEL_EDGE;
  ctx.lineWidth = 2;
  ctx.stroke();
}

function header(ctx, text, x, y) {
  ctx.fillStyle = AMBER;
  ctx.font = 'bold 15px Verdana, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(text, x, y);
}

function text(ctx, str, x, y, font, color, align) {
  ctx.fillStyle = color || INK;
  ctx.font = font;
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(str, x, y);
}

/** Every clickable rectangle, so input can hit-test against the same boxes. */
export function uiRects(state) {
  const left = LAYOUT.left;
  const right = LAYOUT.right;
  const seedRows = CROPS.map((c, i) => {
    const y = 100 + i * 64;
    return {
      id: c.id,
      rect: { x: left.x + 6, y, w: left.w - 12, h: 58 },
      buy: { x: left.x + left.w - 66, y: y + 30, w: 58, h: 22 },
    };
  });
  const basketY = 448;
  return {
    seedRows,
    sell: { x: left.x + 8, y: 592, w: left.w - 16, h: 36 },
    can: { x: right.x + 8, y: 246, w: right.w - 16, h: 44 },
    hands: { x: right.x + 8, y: 298, w: right.w - 16, h: 44 },
    cistern: { x: right.x + 8, y: 358, w: right.w - 16, h: 40 },
    endDay: { x: right.x + 8, y: 414, w: right.w - 16, h: 48 },
    pause: { x: right.x + 8, y: 474, w: 86, h: 34 },
    restart: { x: right.x + 102, y: 474, w: 86, h: 34 },
    modalNext: { x: VIEW_W / 2 - 110, y: 556, w: 220, h: 46 },
    titleStart: { x: 0, y: 0, w: VIEW_W, h: VIEW_H },
    basketY,
  };
}

function inside(r, x, y) {
  return x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;
}

/** What the point (x, y) hits, or null. Buttons first, then seeds, then beds. */
export function hitTest(state, x, y) {
  const u = uiRects(state);
  if (state.screen === 'title') return { kind: 'start' };
  if (state.screen === 'dayend' || state.screen === 'seasonend') {
    if (inside(u.modalNext, x, y)) return { kind: 'next' };
    return { kind: 'modal' };
  }
  if (state.screen !== 'play') return null;
  if (inside(u.sell, x, y)) return { kind: 'sell' };
  if (inside(u.can, x, y)) return { kind: 'tool', tool: 'can' };
  if (inside(u.hands, x, y)) return { kind: 'tool', tool: 'hands' };
  if (inside(u.cistern, x, y)) return { kind: 'cistern' };
  if (inside(u.endDay, x, y)) return { kind: 'endday' };
  if (inside(u.pause, x, y)) return { kind: 'pause' };
  if (inside(u.restart, x, y)) return { kind: 'restart' };
  for (const row of u.seedRows) {
    if (inside(row.buy, x, y)) return { kind: 'buy', id: row.id };
    if (inside(row.rect, x, y)) return { kind: 'seed', id: row.id };
  }
  const plot = plotIndexAt(x, y);
  if (plot >= 0) return { kind: 'plot', index: plot };
  return null;
}

function drawCave(ctx, state, time) {
  // Stone walls, floor speckles and hanging roots.
  const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  g.addColorStop(0, '#1d130c');
  g.addColorStop(0.55, '#17100b');
  g.addColorStop(1, '#100a07');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = 'rgba(255,255,255,0.03)';
  for (let i = 0; i < 90; i += 1) {
    const sx = ((i * 137.5) % VIEW_W);
    const sy = ((i * 89.3) % VIEW_H);
    ctx.beginPath();
    ctx.arc(sx, sy, 2 + (i % 4), 0, Math.PI * 2);
    ctx.fill();
  }
  // Hanging roots from the ceiling.
  ctx.strokeStyle = 'rgba(90,64,38,0.8)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 14; i += 1) {
    const rx = 40 + i * 92 + ((i * 37) % 40);
    const len = 26 + ((i * 53) % 46);
    ctx.beginPath();
    ctx.moveTo(rx, 0);
    ctx.quadraticCurveTo(rx + 8, len * 0.5, rx - 6, len);
    ctx.stroke();
  }
}

function drawHud(ctx, state) {
  const h = LAYOUT.hud;
  ctx.fillStyle = '#120b06';
  ctx.fillRect(h.x, h.y, h.w, h.h);
  ctx.fillStyle = '#4a3421';
  ctx.fillRect(0, h.h - 2, VIEW_W, 2);
  text(ctx, 'ROOTBOUND HOLLOW', 16, 36, 'bold 22px Georgia, serif', AMBER);
  // Coins.
  ctx.fillStyle = GOLD;
  ctx.beginPath();
  ctx.arc(352, 29, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8a6a1a';
  text(ctx, 'c', 352, 34, 'bold 15px Verdana, sans-serif', '#8a6a1a', 'center');
  text(ctx, `${state.coins}c`, 372, 36, 'bold 22px Verdana, sans-serif', GOLD);
  // Day and season.
  const season = seasonOf(state);
  text(ctx, `Day ${state.day} · ${season.name}`, 500, 36, 'bold 20px Verdana, sans-serif', INK);
  text(ctx, `Goal ${GOAL_COINS}c by Day 14`, 700, 36, '15px Verdana, sans-serif', state.coins >= GOAL_COINS ? '#8fd45f' : MUTED);
  // Water tank.
  text(ctx, 'WATER', 900, 24, 'bold 13px Verdana, sans-serif', MUTED);
  ctx.fillStyle = '#0f0a06';
  rr(ctx, 900, 30, 170, 16, 8);
  ctx.fill();
  ctx.fillStyle = state.water < 20 ? '#ff5a3c' : '#4fa8e8';
  const wfrac = state.water / 100;
  if (wfrac > 0) {
    rr(ctx, 900, 30, 170 * wfrac, 16, 8);
    ctx.fill();
  }
  text(ctx, `${state.water}/100`, 1078, 44, 'bold 14px Verdana, sans-serif', INK);
  // Day timer.
  const mins = Math.floor(state.timeLeft / 60);
  const secs = Math.floor(state.timeLeft % 60);
  text(ctx, `day ends ${mins}:${String(secs).padStart(2, '0')}`, 1150, 36, '14px Verdana, sans-serif', MUTED, 'left');
  ctx.fillStyle = '#0f0a06';
  rr(ctx, 1150, 42, 110, 6, 3);
  ctx.fill();
  ctx.fillStyle = AMBER;
  rr(ctx, 1150, 42, 110 * (state.timeLeft / DAY_SECONDS), 6, 3);
  ctx.fill();
}

function drawLeftPanel(ctx, state) {
  const L = LAYOUT.left;
  const u = uiRects(state);
  panel(ctx, L.x, L.y, L.w, L.h);
  header(ctx, 'SEED POUCH  (1–5)', L.x + 12, 92);
  CROPS.forEach((c, i) => {
    const row = u.seedRows[i];
    const selected = state.selectedSeed === c.id;
    if (selected) {
      ctx.fillStyle = 'rgba(255,179,71,0.16)';
      rr(ctx, row.rect.x, row.rect.y, row.rect.w, row.rect.h, 8);
      ctx.fill();
      ctx.strokeStyle = AMBER;
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    drawSeedIcon(ctx, c.id, L.x + 28, row.rect.y + 22, 26);
    text(ctx, c.name, L.x + 48, row.rect.y + 20, 'bold 15px Verdana, sans-serif', selected ? GOLD : INK);
    text(ctx, `×${state.seeds[c.id]} seeds · ${c.days}d · ${c.price}c`, L.x + 48, row.rect.y + 40, '12px Verdana, sans-serif', MUTED);
    const afford = state.coins >= c.seedCost * 3;
    ctx.fillStyle = afford ? '#3a5a2c' : '#3a2a22';
    rr(ctx, row.buy.x, row.buy.y, row.buy.w, row.buy.h, 6);
    ctx.fill();
    ctx.strokeStyle = afford ? '#6db844' : '#5a4636';
    ctx.lineWidth = 1;
    ctx.stroke();
    text(ctx, `+3 · ${c.seedCost * 3}c`, row.buy.x + 29, row.buy.y + 16, 'bold 12px Verdana, sans-serif', afford ? '#c9f0a8' : MUTED, 'center');
  });
  // Harvest basket.
  const by = u.basketY;
  ctx.fillStyle = '#4a3421';
  ctx.fillRect(L.x + 12, by - 18, L.w - 24, 2);
  header(ctx, 'HARVEST BASKET', L.x + 12, by + 6);
  CROPS.forEach((c, i) => {
    const y = by + 30 + i * 24;
    const n = state.basket[c.id] || 0;
    drawSeedIcon(ctx, c.id, L.x + 24, y - 4, 16);
    text(ctx, c.name, L.x + 38, y + 2, '13px Verdana, sans-serif', n > 0 ? INK : MUTED);
    text(ctx, n > 0 ? `×${n}  =  ${n * c.price}c` : '—', L.x + L.w - 14, y + 2, '13px Verdana, sans-serif', n > 0 ? GOLD : MUTED, 'right');
  });
  const value = basketValue(state);
  const has = basketCount(state) > 0;
  ctx.fillStyle = has ? '#7a5a1a' : '#3a2a22';
  rr(ctx, u.sell.x, u.sell.y, u.sell.w, u.sell.h, 8);
  ctx.fill();
  ctx.strokeStyle = has ? GOLD : '#5a4636';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  text(ctx, has ? `SELL BASKET · ${value}c` : 'BASKET EMPTY', u.sell.x + u.sell.w / 2, u.sell.y + 24, 'bold 15px Verdana, sans-serif', has ? GOLD : MUTED, 'center');
}

function drawRightPanel(ctx, state, time) {
  const R = LAYOUT.right;
  const u = uiRects(state);
  const season = seasonOf(state);
  panel(ctx, R.x, R.y, R.w, R.h);
  header(ctx, 'SEASON CALENDAR', R.x + 12, 92);
  text(ctx, season.name, R.x + R.w / 2, 122, 'bold 22px Georgia, serif', GOLD, 'center');
  const bonus = cropById(season.bonus);
  text(ctx, `${bonus.name} grows ×2`, R.x + R.w / 2, 142, '13px Verdana, sans-serif', bonus.glow, 'center');
  // Seven day boxes.
  const boxW = 22;
  const gap = 3;
  const startX = R.x + (R.w - (7 * boxW + 6 * gap)) / 2;
  for (let d = 1; d <= DAYS_PER_SEASON; d += 1) {
    const bx = startX + (d - 1) * (boxW + gap);
    const by = 152;
    const past = d < state.dayInSeason;
    const current = d === state.dayInSeason;
    ctx.fillStyle = current ? AMBER : past ? '#3a5a2c' : '#1d130c';
    rr(ctx, bx, by, boxW, 28, 5);
    ctx.fill();
    if (current) {
      ctx.strokeStyle = GOLD;
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    text(ctx, String(d), bx + boxW / 2, by + 19, 'bold 14px Verdana, sans-serif', current ? '#1d130c' : past ? '#c9f0a8' : MUTED, 'center');
  }
  const nextSeason = SEASONS[(state.seasonIndex + 1) % SEASONS.length];
  text(ctx, `Next: ${nextSeason.name}`, R.x + R.w / 2, 202, '13px Verdana, sans-serif', MUTED, 'center');
  text(ctx, `${cropById(nextSeason.bonus).name} will surge`, R.x + R.w / 2, 220, '12px Verdana, sans-serif', MUTED, 'center');

  header(ctx, 'TOOLS', R.x + 12, 244);
  const toolBtn = (rect, label, active) => {
    ctx.fillStyle = active ? 'rgba(255,179,71,0.2)' : '#1d130c';
    rr(ctx, rect.x, rect.y, rect.w, rect.h, 8);
    ctx.fill();
    ctx.strokeStyle = active ? AMBER : '#4a3421';
    ctx.lineWidth = active ? 2 : 1;
    ctx.stroke();
    text(ctx, label, rect.x + rect.w / 2, rect.y + 28, 'bold 15px Verdana, sans-serif', active ? GOLD : INK, 'center');
  };
  toolBtn(u.can, '🪣  Watering Can  [W]', state.tool === 'can');
  toolBtn(u.hands, '✋  Hands — Harvest  [H]', state.tool === 'hands');

  const cistern = u.cistern;
  ctx.fillStyle = state.cisternUsed ? '#3a2a22' : '#1d3a4a';
  rr(ctx, cistern.x, cistern.y, cistern.w, cistern.h, 8);
  ctx.fill();
  ctx.strokeStyle = state.cisternUsed ? '#5a4636' : '#4fa8e8';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  text(ctx, state.cisternUsed ? 'Cistern used today' : 'Cistern — refill water', cistern.x + cistern.w / 2, cistern.y + 26, 'bold 14px Verdana, sans-serif', state.cisternUsed ? MUTED : '#a8d8f0', 'center');

  const end = u.endDay;
  const pulse = 0.85 + 0.15 * Math.sin(time * 2);
  ctx.fillStyle = `rgba(122,90,26,${pulse})`;
  rr(ctx, end.x, end.y, end.w, end.h, 10);
  ctx.fill();
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, 'END DAY  [Space]', end.x + end.w / 2, end.y + 31, 'bold 16px Verdana, sans-serif', GOLD, 'center');

  const smallBtn = (rect, label) => {
    ctx.fillStyle = '#1d130c';
    rr(ctx, rect.x, rect.y, rect.w, rect.h, 8);
    ctx.fill();
    ctx.strokeStyle = '#4a3421';
    ctx.lineWidth = 1;
    ctx.stroke();
    text(ctx, label, rect.x + rect.w / 2, rect.y + 22, 'bold 13px Verdana, sans-serif', INK, 'center');
  };
  smallBtn(u.pause, 'Pause  [P]');
  smallBtn(u.restart, 'Restart  [R]');

  text(ctx, 'Watered beds grow', R.x + 12, 540, '12px Verdana, sans-serif', MUTED);
  text(ctx, 'overnight. Mites chew', R.x + 12, 558, '12px Verdana, sans-serif', MUTED);
  text(ctx, 'crops — squash them!', R.x + 12, 576, '12px Verdana, sans-serif', MUTED);
  text(ctx, 'Dry beds wither after', R.x + 12, 600, '12px Verdana, sans-serif', MUTED);
  text(ctx, '2 dry days.', R.x + 12, 618, '12px Verdana, sans-serif', MUTED);
  drawLantern(ctx, R.x + R.w - 24, 656, 14, time);
}

function drawPlot(ctx, state, index, time) {
  const col = index % 6;
  const row = Math.floor(index / 6);
  const r = plotRect(col, row);
  const plot = state.plots[index];
  // Wooden frame.
  ctx.fillStyle = '#6b4a2a';
  rr(ctx, r.x, r.y, r.w, r.h, 8);
  ctx.fill();
  ctx.fillStyle = '#54341e';
  rr(ctx, r.x + 5, r.y + 5, r.w - 10, r.h - 10, 6);
  ctx.fill();
  // Soil: darker when dry, rich when moist.
  const soil = plot.moisture === 0 ? '#3a2417' : plot.moisture === 1 ? '#54341e' : '#6b4426';
  ctx.fillStyle = soil;
  rr(ctx, r.x + 9, r.y + 9, r.w - 18, r.h - 18, 5);
  ctx.fill();
  // Furrows.
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  ctx.lineWidth = 2;
  for (let f = 1; f <= 2; f += 1) {
    const fy = r.y + 12 + f * ((r.h - 24) / 3);
    ctx.beginPath();
    ctx.moveTo(r.x + 14, fy);
    ctx.lineTo(r.x + r.w - 14, fy);
    ctx.stroke();
  }
  const cx = r.x + r.w / 2;
  const baseY = r.y + r.h - 30;
  if (plot.withered) {
    ctx.strokeStyle = '#8a7a5a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx - 12, baseY);
    ctx.lineTo(cx - 4, baseY - 26);
    ctx.moveTo(cx + 10, baseY);
    ctx.lineTo(cx + 2, baseY - 22);
    ctx.moveTo(cx, baseY);
    ctx.lineTo(cx + 8, baseY - 28);
    ctx.stroke();
    text(ctx, 'WITHERED', cx, r.y + 22, 'bold 11px Verdana, sans-serif', '#c9a68a', 'center');
    text(ctx, 'click to clear', cx, r.y + 36, '10px Verdana, sans-serif', MUTED, 'center');
    return;
  }
  if (!plot.crop) {
    if (plot.moisture > 0) {
      ctx.fillStyle = 'rgba(79,168,232,0.25)';
      ellipseFill(ctx, cx, baseY - 8, 34, 10);
    }
    text(ctx, '+', cx, baseY - 6, 'bold 26px Verdana, sans-serif', 'rgba(255,233,184,0.35)', 'center');
    return;
  }
  const crop = cropById(plot.crop);
  const stage = stageOf(plot);
  const mature = isMature(plot);
  if (mature) {
    const pulse = 0.6 + 0.4 * Math.sin(time * 3);
    ctx.strokeStyle = `rgba(255,215,107,${pulse})`;
    ctx.lineWidth = 3;
    rr(ctx, r.x + 7, r.y + 7, r.w - 14, r.h - 14, 6);
    ctx.stroke();
  }
  drawCrop(ctx, plot.crop, stage, cx, baseY, 62, time);
  // Moisture drops.
  if (plot.moisture > 0) {
    ctx.fillStyle = '#4fa8e8';
    for (let d = 0; d < plot.moisture; d += 1) {
      ellipseFill(ctx, r.x + 20 + d * 12, r.y + r.h - 14, 4, 6);
    }
  }
  // Growth pips: progress / days.
  const pips = crop.days;
  const filled = Math.min(plot.progress, pips);
  for (let i = 0; i < pips; i += 1) {
    ctx.fillStyle = i < filled ? '#8fd45f' : 'rgba(255,255,255,0.18)';
    ctx.beginPath();
    ctx.arc(r.x + r.w / 2 - ((pips - 1) * 9) / 2 + i * 9, r.y + r.h - 16, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
  if (mature) {
    ctx.fillStyle = GOLD;
    rr(ctx, cx - 30, r.y + 12, 60, 18, 9);
    ctx.fill();
    text(ctx, 'READY', cx, r.y + 25, 'bold 11px Verdana, sans-serif', '#1d130c', 'center');
  } else {
    text(ctx, crop.name, cx, r.y + 22, 'bold 12px Verdana, sans-serif', 'rgba(255,233,184,0.75)', 'center');
  }
  if (plot.mite) drawMite(ctx, r.x + r.w - 22, r.y + 24, 22, time);
}

function ellipseFill(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawBeds(ctx, state, time) {
  const b = LAYOUT.beds;
  ctx.fillStyle = '#1a120b';
  rr(ctx, b.x - 8, b.y - 8, b.w + 16, b.h + 16, 12);
  ctx.fill();
  for (let i = 0; i < 24; i += 1) drawPlot(ctx, state, i, time);
  drawLantern(ctx, b.x - 2, b.y - 2, 13, time);
  drawLantern(ctx, b.x + b.w + 2, b.y + b.h + 2, 13, time + 2);
}

function drawBottom(ctx, state) {
  const b = LAYOUT.bottom;
  panel(ctx, b.x, b.y, b.w, b.h);
  text(ctx, state.message, b.x + 16, b.y + 30, '16px Verdana, sans-serif', INK);
  text(ctx, '1–5 seeds · W watering can · H hands · Click a bed to plant / water / harvest · Space end day · P pause · R restart', b.x + 16, b.y + 62, '13px Verdana, sans-serif', MUTED);
  text(ctx, 'Plant with the season: the season’s crop grows twice as fast. Dry beds wither after 2 dry days.', b.x + 16, b.y + 86, '13px Verdana, sans-serif', MUTED);
}

function drawLight(ctx, state, time) {
  // Lantern light follows the keeper's hand (the mouse), warm over the beds.
  const m = state.mouse;
  const g = ctx.createRadialGradient(m.x, m.y, 40, m.x, m.y, 320);
  g.addColorStop(0, 'rgba(255,190,90,0.10)');
  g.addColorStop(1, 'rgba(255,190,90,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // Vignette: the hollow is dark at the edges.
  const v = ctx.createRadialGradient(640, 400, 300, 640, 400, 760);
  v.addColorStop(0, 'rgba(0,0,0,0)');
  v.addColorStop(1, 'rgba(0,0,0,0.42)');
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
}

function drawCursor(ctx, state, time) {
  if (state.screen !== 'play' || state.paused) return;
  const m = state.mouse;
  if (!m.inside) return;
  if (state.tool === 'can') {
    drawWateringCan(ctx, m.x, m.y - 10, 46, -0.3);
    // Droplets while watering.
    for (const fx of state.waterFx) {
      const a = 1 - fx.t / 0.5;
      ctx.fillStyle = `rgba(120,190,255,${a})`;
      ellipseFill(ctx, fx.x + 26, fx.y + 14, 3, 5);
      ellipseFill(ctx, fx.x + 34, fx.y + 20, 2.5, 4);
      ellipseFill(ctx, fx.x + 20, fx.y + 22, 2.5, 4);
    }
  } else {
    ctx.strokeStyle = '#ffe9b8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(m.x, m.y, 12, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(m.x, m.y, 4, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawFlashes(ctx, state) {
  for (const f of state.flashes) {
    const a = Math.max(0, 1 - f.t / 1.2);
    ctx.globalAlpha = a;
    text(ctx, f.text, f.x, f.y - f.t * 30, 'bold 15px Verdana, sans-serif', f.color, 'center');
    ctx.globalAlpha = 1;
  }
}

function drawTitle(ctx, state, time) {
  ctx.fillStyle = 'rgba(10,6,4,0.88)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  drawLantern(ctx, 180, 150, 26, time);
  drawLantern(ctx, 1100, 150, 26, time + 3);
  drawLantern(ctx, 180, 640, 20, time + 1);
  drawLantern(ctx, 1100, 640, 20, time + 4);
  text(ctx, 'ROOTBOUND HOLLOW', 640, 190, 'bold 64px Georgia, serif', AMBER, 'center');
  text(ctx, 'a gardening game in the root cellar below the world', 640, 232, 'italic 22px Georgia, serif', INK, 'center');
  // Crop parade.
  const names = ['glowcap', 'carrot', 'berry', 'squash', 'truffle'];
  names.forEach((id, i) => {
    const x = 340 + i * 150;
    drawCrop(ctx, id, 3, x, 400, 70, time);
    text(ctx, cropById(id).name, x, 440, 'bold 15px Verdana, sans-serif', INK, 'center');
  });
  text(ctx, 'Plant seeds · Water the beds · Squash root mites · Harvest · Sell before the season turns', 640, 500, '17px Verdana, sans-serif', INK, 'center');
  text(ctx, 'Each season favours one crop — it grows twice as fast. Dry beds wither after 2 dry days.', 640, 530, '15px Verdana, sans-serif', MUTED, 'center');
  text(ctx, 'Keys: 1–5 seeds · W can · H hands · Space end day · P pause · R restart', 640, 560, '15px Verdana, sans-serif', MUTED, 'center');
  const blink = 0.6 + 0.4 * Math.sin(time * 3);
  ctx.globalAlpha = blink;
  text(ctx, 'CLICK OR PRESS ENTER TO BEGIN', 640, 626, 'bold 24px Verdana, sans-serif', GOLD, 'center');
  ctx.globalAlpha = 1;
}

function summaryRows(ctx, rows, cx, y0) {
  rows.forEach(([label, value], i) => {
    const y = y0 + i * 34;
    text(ctx, label, cx - 200, y, '16px Verdana, sans-serif', MUTED);
    text(ctx, value, cx + 200, y, 'bold 16px Verdana, sans-serif', INK, 'right');
  });
}

function drawDayEnd(ctx, state, time) {
  const s = state.daySummary;
  if (!s) return;
  ctx.fillStyle = 'rgba(10,6,4,0.78)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const cx = VIEW_W / 2;
  panel(ctx, cx - 280, 130, 560, 470);
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 2;
  rr(ctx, cx - 280, 130, 560, 470, 12);
  ctx.stroke();
  text(ctx, `DAY ${s.day} COMPLETE`, cx, 182, 'bold 30px Georgia, serif', AMBER, 'center');
  text(ctx, `${s.season} · the hollow sleeps, the beds grow`, cx, 212, '15px Verdana, sans-serif', MUTED, 'center');
  summaryRows(ctx, [
    ['Crops harvested', `${s.harvested}`],
    ['Harvest sold', `${s.soldCount} crops · ${s.soldValue}c`],
    ['Beds that grew', `${s.grew}`],
    ['Beds watered', `${s.watered}`],
    ['Root mites squashed', `${s.squashed}`],
    ['Beds withered', `${s.withered}`],
    ['Coins now', `${s.coins}c`],
  ], cx, 262);
  const u = uiRects(state);
  const b = u.modalNext;
  ctx.fillStyle = '#7a5a1a';
  rr(ctx, b.x, b.y, b.w, b.h, 10);
  ctx.fill();
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 2;
  ctx.stroke();
  const blink = 0.75 + 0.25 * Math.sin(time * 3);
  ctx.globalAlpha = blink;
  text(ctx, 'NEXT DAY  [Space]', cx, b.y + 30, 'bold 17px Verdana, sans-serif', GOLD, 'center');
  ctx.globalAlpha = 1;
}

function drawSeasonEnd(ctx, state, time) {
  const s = state.seasonSummary;
  if (!s) return;
  ctx.fillStyle = 'rgba(10,6,4,0.82)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const cx = VIEW_W / 2;
  panel(ctx, cx - 300, 110, 600, 500);
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 2;
  rr(ctx, cx - 300, 110, 600, 500, 12);
  ctx.stroke();
  text(ctx, `${s.season.toUpperCase()} ENDS`, cx, 162, 'bold 32px Georgia, serif', AMBER, 'center');
  const next = seasonOf(state);
  text(ctx, `${next.name} begins — ${cropById(next.bonus).name} grows ×2 now`, cx, 192, '16px Verdana, sans-serif', cropById(next.bonus).glow, 'center');
  summaryRows(ctx, [
    ['Season harvest', `${s.seasonHarvested} crops`],
    ['Season earnings', `${s.seasonEarned}c`],
    ['Harvest sold today', `${s.soldCount} crops · ${s.soldValue}c`],
    ['Beds that grew', `${s.grew}`],
    ['Beds withered', `${s.withered}`],
    ['Coins now', `${s.coins}c`],
    ['Goal', state.coins >= GOAL_COINS ? `${GOAL_COINS}c REACHED — Hollow Master!` : `${state.coins}c / ${GOAL_COINS}c by Day 14`],
  ], cx, 240);
  const u = uiRects(state);
  const b = u.modalNext;
  ctx.fillStyle = '#7a5a1a';
  rr(ctx, b.x, b.y, b.w, b.h, 10);
  ctx.fill();
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 2;
  ctx.stroke();
  const blink = 0.75 + 0.25 * Math.sin(time * 3);
  ctx.globalAlpha = blink;
  text(ctx, 'NEXT SEASON  [Space]', cx, b.y + 30, 'bold 17px Verdana, sans-serif', GOLD, 'center');
  ctx.globalAlpha = 1;
}

function drawPaused(ctx, state) {
  ctx.fillStyle = 'rgba(10,6,4,0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  text(ctx, 'PAUSED', 640, 360, 'bold 52px Georgia, serif', AMBER, 'center');
  text(ctx, 'P to resume · R to restart · Space to end the day', 640, 410, '17px Verdana, sans-serif', INK, 'center');
}

export function render(ctx, state, time) {
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  drawCave(ctx, state, time);
  drawHud(ctx, state);
  drawLeftPanel(ctx, state);
  drawBeds(ctx, state, time);
  drawRightPanel(ctx, state, time);
  drawBottom(ctx, state);
  drawLight(ctx, state, time);
  drawFlashes(ctx, state);
  drawCursor(ctx, state, time);
  if (state.screen === 'title') drawTitle(ctx, state, time);
  else if (state.screen === 'dayend') drawDayEnd(ctx, state, time);
  else if (state.screen === 'seasonend') drawSeasonEnd(ctx, state, time);
  if (state.paused && state.screen === 'play') drawPaused(ctx, state);
}
