// ROOTBOUND HOLLOW — original canvas-drawn sprites. Every plant is drawn
// from code: no image files, no borrowed art. Each crop is recognisable at
// every stage: seedling, sprout, growing, mature.

import { cropById } from './state.js';

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function leaf(ctx, x, y, len, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, -len / 2, len * 0.22, len / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Draw one crop at growth stage 0..3, centred at (cx, baseY), sized ~s. */
export function drawCrop(ctx, cropId, stage, cx, baseY, s, time) {
  const crop = cropById(cropId);
  if (!crop) return;
  const wobble = Math.sin(time * 1.6 + cx * 0.05) * 1.5;
  ctx.save();
  ctx.translate(wobble, 0);
  if (cropId === 'glowcap') drawGlowcap(ctx, crop, stage, cx, baseY, s, time);
  else if (cropId === 'carrot') drawCarrot(ctx, crop, stage, cx, baseY, s);
  else if (cropId === 'berry') drawBerry(ctx, crop, stage, cx, baseY, s, time);
  else if (cropId === 'squash') drawSquash(ctx, crop, stage, cx, baseY, s, time);
  else if (cropId === 'truffle') drawTruffle(ctx, crop, stage, cx, baseY, s);
  ctx.restore();
}

function drawGlowcap(ctx, crop, stage, cx, baseY, s, time) {
  // Stem grows taller, then the cap opens and starts to glow.
  const stemH = s * (0.22 + stage * 0.16);
  ctx.fillStyle = crop.stem;
  ctx.fillRect(cx - s * 0.07, baseY - stemH, s * 0.14, stemH);
  if (stage === 0) {
    ellipse(ctx, cx, baseY - stemH - s * 0.05, s * 0.07, s * 0.07);
    return;
  }
  const capR = s * (0.16 + stage * 0.13);
  const capY = baseY - stemH - capR * 0.45;
  if (stage === 3) {
    const pulse = 0.5 + 0.2 * Math.sin(time * 2.2);
    const glow = ctx.createRadialGradient(cx, capY, 2, cx, capY, capR * 2.2);
    glow.addColorStop(0, `rgba(182,120,255,${pulse})`);
    glow.addColorStop(1, 'rgba(182,120,255,0)');
    ctx.fillStyle = glow;
    ellipse(ctx, cx, capY, capR * 2.2, capR * 2.2);
  }
  ctx.fillStyle = crop.cap;
  ctx.beginPath();
  ctx.arc(cx, capY, capR, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ellipse(ctx, cx - capR * 0.4, capY - capR * 0.35, capR * 0.16, capR * 0.12);
  ellipse(ctx, cx + capR * 0.35, capY - capR * 0.2, capR * 0.12, capR * 0.1);
  ellipse(ctx, cx + capR * 0.05, capY - capR * 0.55, capR * 0.1, capR * 0.08);
}

function drawCarrot(ctx, crop, stage, cx, baseY, s) {
  const leafLen = s * (0.3 + stage * 0.18);
  leaf(ctx, cx - s * 0.06, baseY - s * 0.05, leafLen, -0.5, crop.stem);
  leaf(ctx, cx + s * 0.05, baseY - s * 0.05, leafLen, 0.15, '#8fd45f');
  leaf(ctx, cx, baseY - s * 0.05, leafLen * 1.1, -0.12, '#6db844');
  if (stage >= 2) {
    // The orange root shoulders out of the soil as it grows.
    ctx.fillStyle = crop.cap;
    ctx.beginPath();
    ctx.moveTo(cx - s * 0.16, baseY - s * 0.06);
    ctx.lineTo(cx + s * 0.16, baseY - s * 0.06);
    ctx.lineTo(cx + s * 0.05, baseY + s * (stage === 3 ? 0.34 : 0.18));
    ctx.lineTo(cx - s * 0.05, baseY + s * (stage === 3 ? 0.34 : 0.18));
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(120,40,0,0.5)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cx - s * 0.1, baseY + s * 0.02);
    ctx.lineTo(cx + s * 0.1, baseY + s * 0.02);
    ctx.stroke();
  }
}

function drawBerry(ctx, crop, stage, cx, baseY, s, time) {
  const bushR = s * (0.2 + stage * 0.13);
  ctx.fillStyle = crop.stem;
  ellipse(ctx, cx, baseY - bushR * 0.7, bushR, bushR * 0.75);
  ctx.fillStyle = '#3a6e2c';
  ellipse(ctx, cx - bushR * 0.5, baseY - bushR * 0.45, bushR * 0.55, bushR * 0.45);
  ellipse(ctx, cx + bushR * 0.5, baseY - bushR * 0.45, bushR * 0.55, bushR * 0.45);
  if (stage >= 1) {
    // Buds, then glowing berries.
    const n = stage === 1 ? 2 : stage === 2 ? 4 : 7;
    for (let i = 0; i < n; i += 1) {
      const a = (i / n) * Math.PI * 2 + 0.4;
      const bx = cx + Math.cos(a) * bushR * 0.7;
      const by = baseY - bushR * 0.7 + Math.sin(a) * bushR * 0.5;
      if (stage === 3) {
        const pulse = 0.45 + 0.2 * Math.sin(time * 2 + i);
        ctx.fillStyle = `rgba(255,122,217,${pulse})`;
        ellipse(ctx, bx, by, s * 0.16, s * 0.16);
      }
      ctx.fillStyle = stage === 3 ? crop.cap : '#d8b8d0';
      ellipse(ctx, bx, by, s * 0.09, s * 0.09);
      ctx.fillStyle = 'rgba(255,255,255,0.7)';
      ellipse(ctx, bx - s * 0.03, by - s * 0.03, s * 0.03, s * 0.03);
    }
  }
}

function drawSquash(ctx, crop, stage, cx, baseY, s, time) {
  // A vine that sprawls, then a lantern squash that glows amber.
  ctx.strokeStyle = crop.stem;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx, baseY);
  ctx.quadraticCurveTo(cx - s * 0.3, baseY - s * 0.25, cx - s * (0.2 + stage * 0.14), baseY - s * (0.15 + stage * 0.12));
  ctx.moveTo(cx, baseY);
  ctx.quadraticCurveTo(cx + s * 0.3, baseY - s * 0.2, cx + s * (0.2 + stage * 0.12), baseY - s * (0.12 + stage * 0.1));
  ctx.stroke();
  leaf(ctx, cx - s * 0.25, baseY - s * 0.2, s * 0.3, -0.8, '#6db844');
  leaf(ctx, cx + s * 0.25, baseY - s * 0.18, s * 0.3, 0.8, '#5d9c46');
  if (stage >= 2) {
    const r = s * (stage === 2 ? 0.2 : 0.34);
    const sy = baseY - r * 0.9;
    if (stage === 3) {
      const pulse = 0.4 + 0.15 * Math.sin(time * 1.8);
      const glow = ctx.createRadialGradient(cx, sy, 2, cx, sy, r * 2.4);
      glow.addColorStop(0, `rgba(255,159,46,${pulse})`);
      glow.addColorStop(1, 'rgba(255,159,46,0)');
      ctx.fillStyle = glow;
      ellipse(ctx, cx, sy, r * 2.4, r * 2.4);
    }
    ctx.fillStyle = crop.cap;
    ellipse(ctx, cx, sy, r, r * 0.85);
    ctx.strokeStyle = 'rgba(150,70,0,0.55)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(cx, sy, r * 0.45, r * 0.85, 0, -Math.PI / 2, Math.PI / 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(cx, sy, r * 0.45, r * 0.85, 0, Math.PI / 2, Math.PI * 1.5);
    ctx.stroke();
  }
}

function drawTruffle(ctx, crop, stage, cx, baseY, s) {
  // A dark mound that cracks open to show gold-flecked truffle.
  ctx.fillStyle = '#2e2013';
  ellipse(ctx, cx, baseY - s * 0.08, s * (0.3 + stage * 0.08), s * (0.14 + stage * 0.05));
  if (stage >= 1) {
    ctx.strokeStyle = '#5a4026';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx - s * 0.2, baseY - s * 0.14);
    ctx.lineTo(cx, baseY - s * 0.05);
    ctx.lineTo(cx + s * 0.22, baseY - s * 0.15);
    ctx.stroke();
  }
  if (stage >= 2) {
    ctx.fillStyle = '#4a2f1c';
    ellipse(ctx, cx, baseY - s * 0.2, s * (0.2 + stage * 0.05), s * (0.14 + stage * 0.04));
  }
  if (stage === 3) {
    ctx.fillStyle = crop.cap;
    ellipse(ctx, cx, baseY - s * 0.26, s * 0.26, s * 0.18);
    ctx.fillStyle = '#fff3c4';
    ellipse(ctx, cx - s * 0.1, baseY - s * 0.3, s * 0.05, s * 0.04);
    ellipse(ctx, cx + s * 0.08, baseY - s * 0.24, s * 0.04, s * 0.03);
    ellipse(ctx, cx + s * 0.02, baseY - s * 0.34, s * 0.035, s * 0.03);
  }
}

/** A root mite pest: a small dark beetle with legs, drawn on the bed. */
export function drawMite(ctx, x, y, s, time) {
  const bob = Math.sin(time * 6 + x) * 1.5;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.strokeStyle = '#1c0f08';
  ctx.lineWidth = 2;
  for (const side of [-1, 1]) {
    for (let leg = -1; leg <= 1; leg += 1) {
      ctx.beginPath();
      ctx.moveTo(side * s * 0.2, leg * s * 0.12);
      ctx.lineTo(side * s * 0.5, leg * s * 0.22 + s * 0.1);
      ctx.stroke();
    }
  }
  ctx.fillStyle = '#3a1c10';
  ellipse(ctx, 0, 0, s * 0.28, s * 0.2);
  ctx.fillStyle = '#ff5a3c';
  ellipse(ctx, -s * 0.08, -s * 0.05, s * 0.05, s * 0.05);
  ellipse(ctx, s * 0.08, -s * 0.05, s * 0.05, s * 0.05);
  ctx.restore();
}

/** The watering can, drawn at the cursor while the can is the active tool. */
export function drawWateringCan(ctx, x, y, s, tilt) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt || -0.25);
  ctx.fillStyle = '#7d8a99';
  ctx.beginPath();
  ctx.roundRect(-s * 0.5, -s * 0.35, s, s * 0.7, s * 0.12);
  ctx.fill();
  ctx.fillStyle = '#5d6b7a';
  ctx.beginPath();
  ctx.roundRect(-s * 0.5, -s * 0.35, s * 0.22, s * 0.7, s * 0.08);
  ctx.fill();
  // Spout with droplets.
  ctx.strokeStyle = '#7d8a99';
  ctx.lineWidth = s * 0.14;
  ctx.beginPath();
  ctx.moveTo(s * 0.45, -s * 0.1);
  ctx.lineTo(s * 0.95, s * 0.15);
  ctx.stroke();
  ctx.fillStyle = '#9fb4c8';
  ellipse(ctx, s * 1.0, s * 0.18, s * 0.14, s * 0.1);
  // Handle.
  ctx.strokeStyle = '#5d6b7a';
  ctx.lineWidth = s * 0.1;
  ctx.beginPath();
  ctx.arc(-s * 0.62, 0, s * 0.28, -Math.PI / 2, Math.PI / 2);
  ctx.stroke();
  ctx.restore();
}

/** A tiny seed icon for the inventory rows. */
export function drawSeedIcon(ctx, cropId, x, y, s) {
  const crop = cropById(cropId);
  if (!crop) return;
  ctx.fillStyle = crop.cap;
  ctx.beginPath();
  ctx.ellipse(x, y, s * 0.32, s * 0.42, 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath();
  ctx.ellipse(x - s * 0.08, y - s * 0.14, s * 0.1, s * 0.16, 0.3, 0, Math.PI * 2);
  ctx.fill();
}

/** A small lantern, for the corners of the cellar and the title screen. */
export function drawLantern(ctx, x, y, s, time) {
  const flicker = 0.75 + 0.12 * Math.sin(time * 3.1 + x) + 0.08 * Math.sin(time * 7.7);
  const glow = ctx.createRadialGradient(x, y, 2, x, y, s * 2.6);
  glow.addColorStop(0, `rgba(255,190,90,${0.5 * flicker})`);
  glow.addColorStop(1, 'rgba(255,190,90,0)');
  ctx.fillStyle = glow;
  ellipse(ctx, x, y, s * 2.6, s * 2.6);
  ctx.fillStyle = '#3a2a18';
  ctx.fillRect(x - s * 0.32, y - s * 0.75, s * 0.64, s * 0.18);
  ctx.fillStyle = '#ffcf7a';
  ctx.beginPath();
  ctx.roundRect(x - s * 0.3, y - s * 0.6, s * 0.6, s * 1.05, s * 0.08);
  ctx.fill();
  ctx.strokeStyle = '#3a2a18';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x - s * 0.3, y - s * 0.6, s * 0.6, s * 1.05, s * 0.08);
  ctx.stroke();
  ctx.fillStyle = '#3a2a18';
  ctx.fillRect(x - s * 0.36, y + s * 0.42, s * 0.72, s * 0.14);
}
