// Every sound is synthesised on the spot with WebAudio: a splash, the nibble tick, the bite bell,
// reel clicks, the line's snap, and a little fanfare for a catch. M mutes.
let ctx = null;
let muted = false;

function audio() {
  if (!ctx) {
    const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.15, slide = 0) {
  const a = audio();
  if (!a || muted) return;
  const o = a.createOscillator();
  const g = a.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, a.currentTime);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), a.currentTime + dur);
  g.gain.setValueAtTime(gain, a.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + dur);
  o.connect(g).connect(a.destination);
  o.start();
  o.stop(a.currentTime + dur);
}

function noise(dur, gain = 0.2, freq = 900) {
  const a = audio();
  if (!a || muted) return;
  const buffer = a.createBuffer(1, Math.floor(a.sampleRate * dur), a.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  const src = a.createBufferSource();
  const filter = a.createBiquadFilter();
  const g = a.createGain();
  filter.type = 'lowpass';
  filter.frequency.value = freq;
  g.gain.value = gain;
  src.buffer = buffer;
  src.connect(filter).connect(g).connect(a.destination);
  src.start();
}

const SOUNDS = {
  splash: () => noise(0.4, 0.25, 1200),
  nibble: () => tone(660, 0.06, 'square', 0.05),
  'boss-near': () => tone(90, 0.8, 'sawtooth', 0.12, -40),
  bite: () => { tone(880, 0.12, 'triangle', 0.2); setTimeout(() => tone(1320, 0.18, 'triangle', 0.18), 90); },
  hook: () => tone(300, 0.2, 'square', 0.12, 200),
  run: () => noise(0.2, 0.1, 500),
  snap: () => { noise(0.25, 0.35, 3000); tone(1800, 0.2, 'sawtooth', 0.1, -1500); },
  escape: () => tone(400, 0.4, 'sine', 0.12, -250),
  spook: () => tone(500, 0.2, 'sine', 0.08, -200),
  'reel-up': () => noise(0.5, 0.15, 700),
  catch: () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.22, 'triangle', 0.16), i * 110)),
  'boss-catch': () => [392, 523, 659, 784, 1046, 1318].forEach((f, i) => setTimeout(() => tone(f, 0.3, 'triangle', 0.18), i * 140)),
  quest: () => [784, 988].forEach((f, i) => setTimeout(() => tone(f, 0.18, 'sine', 0.14), i * 100)),
  buy: () => tone(1046, 0.12, 'triangle', 0.12),
  deny: () => tone(180, 0.18, 'square', 0.08),
};

export function play(name) {
  SOUNDS[name]?.();
}

let reelClock = 0;
/** A soft reel click while reeling, faster the harder the line pulls. */
export function reelTick(dt, tension) {
  reelClock += dt * (8 + tension * 14);
  if (reelClock > 1) {
    reelClock = 0;
    tone(1400 + tension * 400, 0.02, 'square', 0.03);
  }
}

let waves = null;
/** The sea under everything: a soft looped wash of filtered noise that swells and falls. */
export function startWaves() {
  const a = audio();
  if (!a || waves) return;
  const seconds = 4;
  const buffer = a.createBuffer(1, a.sampleRate * seconds, a.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < data.length; i += 1) {
    const swell = 0.5 - 0.5 * Math.cos((i / data.length) * Math.PI * 2);
    last = last * 0.985 + (Math.random() * 2 - 1) * 0.015;
    data[i] = last * (0.4 + swell) * 6;
  }
  const src = a.createBufferSource();
  const filter = a.createBiquadFilter();
  const gain = a.createGain();
  src.buffer = buffer;
  src.loop = true;
  filter.type = 'lowpass';
  filter.frequency.value = 700;
  gain.gain.value = muted ? 0 : 0.18;
  src.connect(filter).connect(gain).connect(a.destination);
  src.start();
  waves = gain;
}

export function toggleMute() {
  muted = !muted;
  if (waves) waves.gain.value = muted ? 0 : 0.18;
  return muted;
}
