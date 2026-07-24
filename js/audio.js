// Synthesized SFX via Web Audio — no asset files needed. Covers the PRD's
// audio cues: water hammer thud, cavitation rumble, vibration alarm, success chimes.
import { get } from './state.js';

let ctx;
function ac() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { /* no audio */ } }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}
const on = () => get().settings.sound !== false;

function tone(freq, dur, { type = 'sine', gain = 0.2, slideTo = null, delay = 0 } = {}) {
  const a = ac(); if (!a || !on()) return;
  const t0 = a.currentTime + delay;
  const osc = a.createOscillator();
  const g = a.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain, t0 + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(a.destination);
  osc.start(t0); osc.stop(t0 + dur + 0.02);
}

function noise(dur, { gain = 0.15, filter = 800, delay = 0 } = {}) {
  const a = ac(); if (!a || !on()) return;
  const t0 = a.currentTime + delay;
  const buf = a.createBuffer(1, a.sampleRate * dur, a.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1);
  const src = a.createBufferSource(); src.buffer = buf;
  const lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = filter;
  const g = a.createGain();
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(lp).connect(g).connect(a.destination);
  src.start(t0); src.stop(t0 + dur);
}

export const sfx = {
  click:   () => tone(520, 0.06, { type: 'triangle', gain: 0.12 }),
  place:   () => { tone(440, 0.08, { type: 'sine', gain: 0.18 }); tone(660, 0.09, { type: 'sine', gain: 0.14, delay: 0.06 }); },
  good:    () => { [523, 659, 784].forEach((f, i) => tone(f, 0.14, { type: 'triangle', gain: 0.16, delay: i * 0.08 })); },
  win:     () => { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.2, { type: 'triangle', gain: 0.18, delay: i * 0.1 })); },
  error:   () => { tone(200, 0.18, { type: 'sawtooth', gain: 0.16, slideTo: 120 }); },
  hammer:  () => { noise(0.25, { gain: 0.4, filter: 400 }); tone(90, 0.4, { type: 'sine', gain: 0.35, slideTo: 40 }); },
  cavitation: () => { noise(1.4, { gain: 0.2, filter: 1200 }); tone(70, 1.4, { type: 'sawtooth', gain: 0.08 }); },
  alarm:   () => { for (let i = 0; i < 3; i++) { tone(880, 0.15, { type: 'square', gain: 0.12, delay: i * 0.3 }); tone(660, 0.15, { type: 'square', gain: 0.12, delay: i * 0.3 + 0.15 }); } },
  relay:   () => { noise(0.05, { gain: 0.25, filter: 2500 }); },
  beep:    () => tone(1200, 0.05, { type: 'square', gain: 0.08 }),
};

// call once on first user gesture to unlock audio
export function unlockAudio() { ac(); }
