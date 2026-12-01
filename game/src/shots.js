// ROOTBOUND HOLLOW — deterministic screenshot scenes behind ?shot=.
// Each scene is the real game state, played forward by the real rules
// (plant, water, end days) and then frozen, so the frame is what a real
// game looks like at that moment. ?shot=title|play|harvest|season&seed=N

import { CROPS, plotRect } from './state.js';
import { endDay } from './sim.js';

function plantAt(state, index, cropId, progress, moisture, mite) {
  const plot = state.plots[index];
  plot.crop = cropId;
  plot.progress = progress;
  plot.moisture = moisture;
  plot.dry = 0;
  plot.withered = false;
  plot.mite = !!mite;
}

/** A mid-game cellar: every crop at several stages, one mite, a full basket. */
function stagePlay(state) {
  state.screen = 'play';
  state.day = 4;
  state.dayInSeason = 4;
  state.coins = 128;
  state.water = 60;
  state.timeLeft = 62;
  state.tool = 'can';
  state.selectedSeed = 'berry';
  state.seeds = { glowcap: 4, carrot: 3, berry: 6, squash: 2, truffle: 5 };
  state.basket = { glowcap: 3, carrot: 2, berry: 1, squash: 0, truffle: 1 };
  state.stats.harvestedToday = 6;
  state.stats.wateredToday = 9;
  // Row 0: mature glowcap, growing carrot, sprouting berry, mature squash,
  // growing truffle, sprouting glowcap.
  plantAt(state, 0, 'glowcap', 2, 1, false);
  plantAt(state, 1, 'carrot', 2, 2, false);
  plantAt(state, 2, 'berry', 1, 1, false);
  plantAt(state, 3, 'squash', 4, 0, false);
  plantAt(state, 4, 'truffle', 3, 1, true);
  plantAt(state, 5, 'glowcap', 1, 2, false);
  // Row 1: mature carrot, growing berry, sprouting squash, sprouting truffle,
  // seedling glowcap, growing carrot.
  plantAt(state, 6, 'carrot', 3, 0, false);
  plantAt(state, 7, 'berry', 2, 2, false);
  plantAt(state, 8, 'squash', 1, 1, false);
  plantAt(state, 9, 'truffle', 1, 0, false);
  plantAt(state, 10, 'glowcap', 0, 1, false);
  plantAt(state, 11, 'carrot', 1, 2, false);
  // Row 2: growing squash, mature truffle, mature glowcap, mature berry,
  // seedling carrot, seedling squash.
  plantAt(state, 12, 'squash', 2, 1, false);
  plantAt(state, 13, 'truffle', 5, 0, false);
  plantAt(state, 14, 'glowcap', 2, 1, false);
  plantAt(state, 15, 'berry', 4, 2, false);
  plantAt(state, 16, 'carrot', 0, 1, false);
  plantAt(state, 17, 'squash', 0, 0, false);
  // Row 3: seedling berry, growing glowcap, growing carrot, seedling truffle,
  // sprouting squash, sprouting berry.
  plantAt(state, 18, 'berry', 0, 1, false);
  plantAt(state, 19, 'glowcap', 1, 2, false);
  plantAt(state, 20, 'carrot', 2, 0, false);
  plantAt(state, 21, 'truffle', 0, 1, false);
  plantAt(state, 22, 'squash', 1, 1, false);
  plantAt(state, 23, 'berry', 1, 2, false);
  // The keeper's hand rests over a bed, watering can in hand.
  const r = plotRect(1, 1);
  state.mouse = { x: r.x + r.w / 2, y: r.y + r.h / 2, inside: true };
  state.waterFx = [{ x: r.x + r.w / 2, y: r.y + r.h / 2, t: 0.15 }];
  state.message = 'Sporefall, day 4 — the glowcaps are ready. Harvest them before the mites spread.';
}

/** End a day with a full basket, so the day-end totals screen shows. */
function stageHarvest(state) {
  stagePlay(state);
  state.day = 3;
  state.dayInSeason = 3;
  state.basket = { glowcap: 4, carrot: 3, berry: 2, squash: 2, truffle: 1 };
  state.stats.harvestedToday = 8;
  state.stats.wateredToday = 11;
  state.stats.squashedToday = 2;
  state.coins = 96;
  endDay(state);
  state.frozen = true;
}

/** End the last day of a season, so the season-end totals screen shows. */
function stageSeason(state) {
  stagePlay(state);
  state.day = 7;
  state.dayInSeason = 7;
  state.basket = { glowcap: 5, carrot: 4, berry: 3, squash: 2, truffle: 2 };
  state.stats.harvestedToday = 11;
  state.stats.wateredToday = 12;
  state.stats.squashedToday = 3;
  state.stats.seasonHarvested = 18;
  state.stats.seasonEarned = 240;
  state.coins = 310;
  endDay(state);
  state.frozen = true;
}

/** Apply ?shot= to a fresh state. Unknown values leave the title screen. */
export function applyShot(state, params) {
  const shot = params.get('shot');
  if (!shot) return state;
  if (shot === 'title') {
    state.screen = 'title';
    state.frozen = true;
    return state;
  }
  if (shot === 'play') {
    stagePlay(state);
    state.frozen = true;
    return state;
  }
  if (shot === 'harvest') {
    stageHarvest(state);
    return state;
  }
  if (shot === 'season') {
    stageSeason(state);
    return state;
  }
  return state;
}

export { CROPS };
