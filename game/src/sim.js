// ROOTBOUND HOLLOW — simulation: planting, watering, harvest, pests,
// the day timer, and day / season turns. Water and soil moisture carry
// between days: a watered bed stays moist into the next morning.

import {
  CROPS, DAYS_PER_SEASON, DAY_SECONDS, WATER_MAX, WATER_PER_WATERING,
  basketValue, cropById, freshState, seasonOf,
} from './state.js';

export function stageOf(plot) {
  if (!plot.crop) return -1;
  const crop = cropById(plot.crop);
  if (plot.withered) return -1;
  if (plot.progress >= crop.days) return 3;
  return Math.floor((plot.progress / crop.days) * 3);
}

export function isMature(plot) {
  return plot.crop !== null && !plot.withered && stageOf(plot) === 3;
}

export function flash(state, x, y, text, color) {
  state.flashes.push({ x, y, text, color: color || '#ffe9b8', t: 0 });
  if (state.flashes.length > 12) state.flashes.shift();
}

export function setMessage(state, text) {
  state.message = text;
}

export function plant(state, index) {
  const plot = state.plots[index];
  if (!plot || plot.crop) return false;
  const crop = cropById(state.selectedSeed);
  if (!crop) return false;
  if ((state.seeds[crop.id] || 0) <= 0) {
    setMessage(state, `No ${crop.name} seeds left — buy more in the seed pouch.`);
    return 'noseed';
  }
  state.seeds[crop.id] -= 1;
  plot.crop = crop.id;
  plot.progress = 0;
  plot.moisture = 0;
  plot.dry = 0;
  plot.withered = false;
  setMessage(state, `Planted ${crop.name}. Water it so it grows by morning.`);
  return true;
}

export function waterPlot(state, index) {
  const plot = state.plots[index];
  if (!plot || !plot.crop || plot.withered) return false;
  if (plot.moisture >= 2) {
    setMessage(state, 'That bed is already soaked — save the water.');
    return 'soaked';
  }
  if (state.water < WATER_PER_WATERING) {
    setMessage(state, 'The tank is empty! Refill at the cistern or wait for morning.');
    return 'dry';
  }
  state.water -= WATER_PER_WATERING;
  plot.moisture += 1;
  plot.dry = 0;
  state.stats.wateredToday += 1;
  return true;
}

export function harvestPlot(state, index) {
  const plot = state.plots[index];
  if (!plot) return false;
  if (plot.withered) {
    plot.crop = null;
    plot.progress = 0;
    plot.moisture = 0;
    plot.dry = 0;
    plot.withered = false;
    setMessage(state, 'Cleared a withered bed. The soil is ready again.');
    return 'cleared';
  }
  if (!isMature(plot)) return false;
  const crop = cropById(plot.crop);
  state.basket[crop.id] = (state.basket[crop.id] || 0) + 1;
  state.stats.harvestedToday += 1;
  state.stats.totalHarvested += 1;
  plot.crop = null;
  plot.progress = 0;
  plot.moisture = 0;
  plot.dry = 0;
  setMessage(state, `Harvested a ${crop.name} (+${crop.price}c when sold).`);
  return true;
}

export function squashMite(state, index) {
  const plot = state.plots[index];
  if (!plot || !plot.mite) return false;
  plot.mite = false;
  state.stats.squashedToday += 1;
  setMessage(state, 'Squashed a root mite before it could chew the crop.');
  return true;
}

export function buySeeds(state, cropId) {
  const crop = cropById(cropId);
  if (!crop) return false;
  const cost = crop.seedCost * 3;
  if (state.coins < cost) {
    setMessage(state, `Need ${cost}c for 3 ${crop.name} seeds — sell a harvest first.`);
    return 'poor';
  }
  state.coins -= cost;
  state.seeds[cropId] = (state.seeds[cropId] || 0) + 3;
  setMessage(state, `Bought 3 ${crop.name} seeds for ${cost}c.`);
  return true;
}

export function sellBasket(state) {
  const value = basketValue(state);
  const count = CROPS.reduce((s, c) => s + (state.basket[c.id] || 0), 0);
  if (count === 0) return 0;
  for (const c of CROPS) state.basket[c.id] = 0;
  state.coins += value;
  state.stats.earnedToday += value;
  state.stats.seasonEarned += value;
  state.stats.totalEarned += value;
  return value;
}

export function refillCistern(state) {
  if (state.cisternUsed) {
    setMessage(state, 'The cistern is dry until morning — one free refill a day.');
    return false;
  }
  state.cisternUsed = true;
  state.water = WATER_MAX;
  setMessage(state, 'Cistern opened — tank refilled to full.');
  return true;
}

function spawnMites(state) {
  const growing = state.plots
    .map((p, i) => ({ p, i }))
    .filter(({ p }) => p.crop && !p.withered && !isMature(p) && !p.mite);
  const count = state.rng() < 0.45 ? 1 : (state.rng() < 0.35 ? 2 : 0);
  for (let n = 0; n < count && growing.length > 0; n += 1) {
    const pick = Math.floor(state.rng() * growing.length);
    const [taken] = growing.splice(pick, 1);
    taken.p.mite = true;
  }
  if (count > 0) setMessage(state, `Root mites! ${count} crept onto the beds — click them to squash.`);
}

/**
 * End the day: grow every watered bed, sell the harvest basket, turn the
 * calendar. Returns a summary for the day-end screen; when the season
 * turns, state.screen becomes 'seasonend' instead of 'dayend'.
 */
export function endDay(state) {
  const season = seasonOf(state);
  let grew = 0;
  let withered = 0;
  for (const plot of state.plots) {
    if (!plot.crop) continue;
    if (plot.mite) {
      // A mite left overnight chews the crop back and then leaves.
      plot.progress = Math.max(0, plot.progress - 1);
      plot.mite = false;
      continue;
    }
    if (plot.moisture > 0) {
      plot.progress += plot.crop === season.bonus ? 2 : 1;
      plot.moisture -= 1;
      plot.dry = 0;
      grew += 1;
    } else {
      plot.dry += 1;
      if (plot.dry >= 2) {
        plot.withered = true;
        withered += 1;
      }
    }
  }
  const soldCount = CROPS.reduce((s, c) => s + (state.basket[c.id] || 0), 0);
  const soldValue = sellBasket(state);
  const summary = {
    day: state.day,
    season: season.name,
    harvested: state.stats.harvestedToday,
    soldCount,
    soldValue,
    grew,
    withered,
    watered: state.stats.wateredToday,
    squashed: state.stats.squashedToday,
    coins: state.coins,
    seasonHarvested: state.stats.seasonHarvested + state.stats.harvestedToday,
    seasonEarned: state.stats.seasonEarned,
  };
  state.stats.seasonHarvested += state.stats.harvestedToday;
  state.stats.daysPlayed += 1;
  state.stats.harvestedToday = 0;
  state.stats.earnedToday = 0;
  state.stats.wateredToday = 0;
  state.stats.squashedToday = 0;

  const seasonEnds = state.dayInSeason >= DAYS_PER_SEASON;
  if (seasonEnds) {
    state.seasonSummary = summary;
    state.seasonIndex += 1;
    state.dayInSeason = 1;
    state.stats.seasonHarvested = 0;
    state.stats.seasonEarned = 0;
  } else {
    state.dayInSeason += 1;
  }
  state.day += 1;
  state.water = Math.min(WATER_MAX, state.water + 40);
  state.cisternUsed = false;
  state.timeLeft = DAY_SECONDS;
  spawnMites(state);
  if (seasonEnds) {
    state.screen = 'seasonend';
    const next = seasonOf(state);
    setMessage(state, `${season.name} ends — ${next.name} begins, and ${cropById(next.bonus).name} surges now.`);
  } else {
    state.daySummary = summary;
    state.screen = 'dayend';
    setMessage(state, `Day ${summary.day} done — ${summary.soldCount} sold for ${summary.soldValue}c, ${grew} beds grew.`);
  }
  return summary;
}

export function nextDay(state) {
  state.daySummary = null;
  state.seasonSummary = null;
  state.screen = 'play';
}

export function startGame(state) {
  state.screen = 'play';
  setMessage(state, 'Plant a seed, water it, harvest it. The hollow rewards patience.');
}

export function restartGame(seed) {
  return freshState(seed);
}

/** Advance the day timer; returns true when the day runs out. */
export function tick(state, dt) {
  if (state.screen !== 'play' || state.paused || state.frozen) return false;
  state.timeLeft -= dt;
  if (state.timeLeft <= 0) {
    state.timeLeft = 0;
    endDay(state);
    return true;
  }
  return false;
}
