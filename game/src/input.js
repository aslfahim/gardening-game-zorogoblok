// ROOTBOUND HOLLOW — keyboard and mouse input. Clicks are hit-tested
// against the same rectangles render.js draws, then dispatched to the sim.

import { CROPS, plotRect } from './state.js';
import { hitTest } from './render.js';
import {
  buySeeds, endDay, flash, harvestPlot, nextDay, plant, refillCistern,
  sellBasket, setMessage, squashMite, startGame, waterPlot,
} from './sim.js';
import { sfx, toggleMute, unlockAudio } from './audio.js';

function plotCentre(index) {
  const col = index % 6;
  const row = Math.floor(index / 6);
  const r = plotRect(col, row);
  return { x: r.x + r.w / 2, y: r.y + r.h / 2 };
}

/** Handle one click at canvas coordinates. Returns true when it acted. */
export function handleClick(state, x, y) {
  unlockAudio();
  const hit = hitTest(state, x, y);
  if (!hit) return false;
  if (hit.kind === 'start') {
    startGame(state);
    sfx.dayEnd();
    return true;
  }
  if (hit.kind === 'next') {
    nextDay(state);
    sfx.click();
    return true;
  }
  if (hit.kind === 'modal') return true;
  if (state.paused) return true;
  switch (hit.kind) {
    case 'seed': {
      state.selectedSeed = hit.id;
      state.tool = 'hands';
      const crop = CROPS.find((c) => c.id === hit.id);
      setMessage(state, `${crop.name} selected — click an empty bed to plant.`);
      sfx.click();
      return true;
    }
    case 'buy': {
      const ok = buySeeds(state, hit.id);
      if (ok === true) sfx.buy();
      else sfx.error();
      return true;
    }
    case 'sell': {
      const value = sellBasket(state);
      if (value > 0) {
        setMessage(state, `Sold the basket for ${value}c.`);
        sfx.coin();
      } else {
        setMessage(state, 'The basket is empty — harvest a ripe crop first.');
        sfx.error();
      }
      return true;
    }
    case 'tool': {
      state.tool = hit.tool;
      setMessage(state, hit.tool === 'can' ? 'Watering can in hand — click a bed to water it.' : 'Hands ready — click a ripe crop to harvest it.');
      sfx.click();
      return true;
    }
    case 'cistern': {
      if (refillCistern(state)) sfx.water();
      else sfx.error();
      return true;
    }
    case 'endday': {
      endDay(state);
      sfx.dayEnd();
      return true;
    }
    case 'pause': {
      state.paused = !state.paused;
      sfx.click();
      return true;
    }
    case 'restart': {
      return 'restart';
    }
    case 'plot': {
      const plot = state.plots[hit.index];
      const centre = plotCentre(hit.index);
      if (plot.mite) {
        squashMite(state, hit.index);
        flash(state, centre.x, centre.y - 20, 'SQUASHED!', '#ff8a6b');
        sfx.squash();
        return true;
      }
      if (plot.withered) {
        harvestPlot(state, hit.index);
        sfx.click();
        return true;
      }
      if (!plot.crop) {
        const ok = plant(state, hit.index);
        if (ok === true) {
          flash(state, centre.x, centre.y - 20, 'PLANTED', '#c9f0a8');
          sfx.plant();
        } else sfx.error();
        return true;
      }
      if (state.tool === 'can') {
        const ok = waterPlot(state, hit.index);
        if (ok === true) {
          state.waterFx.push({ x: centre.x, y: centre.y, t: 0 });
          flash(state, centre.x, centre.y - 20, 'WATERED', '#a8d8f0');
          sfx.water();
        } else sfx.error();
        return true;
      }
      const ok = harvestPlot(state, hit.index);
      if (ok === true) {
        flash(state, centre.x, centre.y - 20, 'HARVESTED', '#ffd76b');
        sfx.harvest();
      } else {
        setMessage(state, 'Not ripe yet — watered beds grow overnight. Press W for the can, H for hands.');
        sfx.error();
      }
      return true;
    }
    default:
      return false;
  }
}

/** Handle one key press. Returns 'restart' when the game must reset. */
export function handleKey(state, key) {
  unlockAudio();
  const k = key.toLowerCase();
  if (state.screen === 'title') {
    if (k === 'enter' || k === ' ') {
      startGame(state);
      sfx.dayEnd();
    }
    return false;
  }
  if (state.screen === 'dayend' || state.screen === 'seasonend') {
    if (k === 'enter' || k === ' ') {
      nextDay(state);
      sfx.click();
    }
    return false;
  }
  if (k === 'p' || k === 'escape') {
    state.paused = !state.paused;
    sfx.click();
    return false;
  }
  if (k === 'r') return 'restart';
  if (state.paused) return false;
  if (k >= '1' && k <= '5') {
    const crop = CROPS[Number(k) - 1];
    state.selectedSeed = crop.id;
    state.tool = 'hands';
    setMessage(state, `${crop.name} selected — click an empty bed to plant.`);
    sfx.click();
    return false;
  }
  if (k === 'w') {
    state.tool = 'can';
    setMessage(state, 'Watering can in hand — click a bed to water it.');
    sfx.click();
    return false;
  }
  if (k === 'h') {
    state.tool = 'hands';
    setMessage(state, 'Hands ready — click a ripe crop to harvest it.');
    sfx.click();
    return false;
  }
  if (k === ' ') {
    endDay(state);
    sfx.dayEnd();
    return false;
  }
  if (k === 'm') {
    // Mute is handled by main.js (it owns the audio module state).
    return 'mute';
  }
  return false;
}

/** Attach canvas + keyboard listeners; returns a detach function. */
export function attachInput(canvas, state, onRestart) {
  const toCanvas = (e) => {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return { x: (e.clientX - rect.left) * scaleX, y: (e.clientY - rect.top) * scaleY };
  };
  const onMove = (e) => {
    const p = toCanvas(e);
    state.mouse.x = p.x;
    state.mouse.y = p.y;
    state.mouse.inside = true;
  };
  const onLeave = () => { state.mouse.inside = false; };
  const onClick = (e) => {
    const p = toCanvas(e);
    state.mouse.x = p.x;
    state.mouse.y = p.y;
    state.mouse.inside = true;
    if (handleClick(state, p.x, p.y) === 'restart') onRestart();
  };
  const onKey = (e) => {
    if ([' ', 'arrowup', 'arrowdown'].includes(e.key.toLowerCase())) e.preventDefault();
    const r = handleKey(state, e.key);
    if (r === 'restart') onRestart();
    else if (r === 'mute') toggleMute();
  };
  canvas.addEventListener('mousemove', onMove);
  canvas.addEventListener('mouseleave', onLeave);
  canvas.addEventListener('click', onClick);
  window.addEventListener('keydown', onKey);
  return () => {
    canvas.removeEventListener('mousemove', onMove);
    canvas.removeEventListener('mouseleave', onLeave);
    canvas.removeEventListener('click', onClick);
    window.removeEventListener('keydown', onKey);
  };
}
