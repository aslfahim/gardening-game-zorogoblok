// ROOTBOUND HOLLOW — synthesized sound effects. WebAudio only, no audio
// files: every sound is built from oscillators and filtered noise.

let ctx = null;
let muted = false;

function audioCtx() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

/** Call from the first user gesture so the browser unlocks audio. */
export function unlockAudio() {
  audioCtx();
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

function tone(freq, dur, type, vol, when, slideTo) {
  const ac = audioCtx();
  if (!ac || muted) return;
  const t0 = ac.currentTime + (when || 0);
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type || 'sine';
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(vol || 0.15, t0 + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain);
  gain.connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noiseBurst(dur, filterFreq, vol, when) {
  const ac = audioCtx();
  if (!ac || muted) return;
  const t0 = ac.currentTime + (when || 0);
  const len = Math.max(1, Math.floor(ac.sampleRate * dur));
  const buffer = ac.createBuffer(1, len, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = filterFreq || 1200;
  const gain = ac.createGain();
  gain.gain.setValueAtTime(vol || 0.2, t0);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter);
  filter.connect(gain);
  gain.connect(ac.destination);
  src.start(t0);
}

export const sfx = {
  click() { tone(660, 0.06, 'triangle', 0.1); },
  plant() { tone(320, 0.12, 'sine', 0.16, 0, 180); noiseBurst(0.08, 900, 0.08); },
  water() {
    noiseBurst(0.28, 2400, 0.16);
    tone(520, 0.18, 'sine', 0.05, 0.05, 260);
  },
  harvest() { tone(523, 0.1, 'triangle', 0.14); tone(784, 0.14, 'triangle', 0.14, 0.08); },
  coin() { tone(988, 0.08, 'square', 0.06); tone(1319, 0.16, 'square', 0.06, 0.07); },
  squash() { noiseBurst(0.09, 500, 0.22); tone(180, 0.1, 'sine', 0.16, 0, 70); },
  error() { tone(160, 0.16, 'sawtooth', 0.08, 0, 110); },
  buy() { tone(880, 0.07, 'triangle', 0.12); tone(1175, 0.1, 'triangle', 0.12, 0.06); },
  dayEnd() {
    tone(392, 0.16, 'triangle', 0.14);
    tone(523, 0.16, 'triangle', 0.14, 0.14);
    tone(659, 0.24, 'triangle', 0.14, 0.28);
  },
  seasonEnd() {
    tone(392, 0.18, 'triangle', 0.14);
    tone(523, 0.18, 'triangle', 0.14, 0.16);
    tone(659, 0.18, 'triangle', 0.14, 0.32);
    tone(784, 0.3, 'triangle', 0.16, 0.48);
  },
  wither() { tone(220, 0.3, 'sawtooth', 0.07, 0, 90); },
};
