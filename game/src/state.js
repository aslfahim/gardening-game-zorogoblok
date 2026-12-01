// ROOTBOUND HOLLOW — game state: crops, seasons, layout and a fresh game.
// The hollow is a root cellar far underground. Beds of cave crops grow by
// lantern light; each season of the hollow favours one crop above the rest.

export const VIEW_W = 1280;
export const VIEW_H = 800;

// Five cave crops. days = days of watering to reach maturity; price = coins
// a harvested crop sells for; seedCost = coins for one seed.
export const CROPS = [
  { id: 'glowcap', name: 'Glowcap', short: 'Glowcap Mushroom', days: 2, price: 6, seedCost: 2, cap: '#b678ff', stem: '#e8d9ff', glow: '#c99aff' },
  { id: 'carrot', name: 'Cave Carrot', short: 'Cave Carrot', days: 3, price: 12, seedCost: 4, cap: '#ff7a2e', stem: '#7ec850', glow: '#ffa25e' },
  { id: 'berry', name: 'Sporeberry', short: 'Sporeberry Bush', days: 4, price: 22, seedCost: 7, cap: '#ff7ad9', stem: '#4d8a3a', glow: '#ff9fe4' },
  { id: 'squash', name: 'Lantern Squash', short: 'Lantern Squash', days: 4, price: 26, seedCost: 8, cap: '#ff9f2e', stem: '#5d9c46', glow: '#ffc46b' },
  { id: 'truffle', name: 'Deep Truffle', short: 'Deep Truffle', days: 5, price: 45, seedCost: 14, cap: '#e8c15a', stem: '#8a6a3a', glow: '#f2d98a' },
];

export function cropById(id) {
  return CROPS.find((c) => c.id === id) || null;
}

// Four seasons of the hollow, seven days each. bonus is the crop id that
// grows twice as fast while its season lasts.
export const SEASONS = [
  { name: 'Sporefall', bonus: 'glowcap', note: 'Glowcaps surge' },
  { name: 'Emberdeep', bonus: 'squash', note: 'Squash surge' },
  { name: 'Duskharvest', bonus: 'berry', note: 'Sporeberries surge' },
  { name: 'Frostmelt', bonus: 'truffle', note: 'Truffles surge' },
];

export const DAYS_PER_SEASON = 7;
export const COLS = 6;
export const ROWS = 4;
export const DAY_SECONDS = 90;
export const WATER_MAX = 100;
export const WATER_PER_WATERING = 10;
export const GOAL_COINS = 400;
export const GOAL_DAY = 14;

// Screen layout, in canvas pixels. The beds are the hero in the middle;
// seed and harvest inventories live left, the season calendar right.
export const LAYOUT = {
  hud: { x: 0, y: 0, w: 1280, h: 58 },
  left: { x: 8, y: 66, w: 192, h: 616 },
  beds: { x: 212, y: 74, w: 852, h: 600 },
  right: { x: 1076, y: 66, w: 196, h: 616 },
  bottom: { x: 8, y: 690, w: 1264, h: 102 },
  plot: { w: 132, h: 140, gapX: 10, gapY: 12 },
};

export function plotRect(col, row) {
  const p = LAYOUT.plot;
  return {
    x: LAYOUT.beds.x + col * (p.w + p.gapX),
    y: LAYOUT.beds.y + row * (p.h + p.gapY),
    w: p.w,
    h: p.h,
  };
}

export function plotIndexAt(x, y) {
  const p = LAYOUT.plot;
  for (let row = 0; row < ROWS; row += 1) {
    for (let col = 0; col < COLS; col += 1) {
      const r = plotRect(col, row);
      if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) return row * COLS + col;
    }
  }
  return -1;
}

/** Deterministic RNG (mulberry32) so screenshot scenes replay exactly. */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function freshState(seed) {
  const rng = mulberry32(seed || 20261201);
  const plots = [];
  for (let i = 0; i < COLS * ROWS; i += 1) {
    plots.push({ crop: null, progress: 0, moisture: 0, dry: 0, mite: false, withered: false });
  }
  const seeds = {};
  const basket = {};
  for (const c of CROPS) {
    seeds[c.id] = 5;
    basket[c.id] = 0;
  }
  return {
    seed,
    rng,
    screen: 'title', // title | play | dayend | seasonend
    paused: false,
    frozen: false, // screenshot staging: the day timer does not run
    plots,
    seeds,
    basket,
    coins: 30,
    water: WATER_MAX,
    cisternUsed: false,
    day: 1,
    seasonIndex: 0,
    dayInSeason: 1,
    timeLeft: DAY_SECONDS,
    tool: 'can', // can | hands
    selectedSeed: 'glowcap',
    mouse: { x: 640, y: 400, inside: false },
    message: 'Welcome to the Hollow, keeper. Plant a seed, water it, harvest it.',
    stats: {
      harvestedToday: 0,
      earnedToday: 0,
      wateredToday: 0,
      squashedToday: 0,
      seasonHarvested: 0,
      seasonEarned: 0,
      totalEarned: 0,
      totalHarvested: 0,
      daysPlayed: 0,
    },
    daySummary: null,
    seasonSummary: null,
    goalMet: false,
    flashes: [], // {x, y, text, color, t} floating feedback
    waterFx: [], // {x, y, t} watering droplets
  };
}

export function seasonOf(state) {
  return SEASONS[state.seasonIndex % SEASONS.length];
}

export function seasonDayLabel(state) {
  return `Day ${state.day} · ${seasonOf(state).name} ${state.dayInSeason}/${DAYS_PER_SEASON}`;
}

export function basketCount(state) {
  return CROPS.reduce((sum, c) => sum + (state.basket[c.id] || 0), 0);
}

export function basketValue(state) {
  return CROPS.reduce((sum, c) => sum + (state.basket[c.id] || 0) * c.price, 0);
}
