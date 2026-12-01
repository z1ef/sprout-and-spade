// Sprout & Spade — tiny synthesized sounds, WebAudio only, no audio files.
// Every sound is built from oscillators and filtered noise at play time.

let ctx = null;
let muted = false;

export function setMuted(value) {
  muted = value;
}

export function isMuted() {
  return muted;
}

function audio() {
  if (muted) return null;
  try {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function tone(freq, dur, type, gain, when = 0) {
  const ac = audio();
  if (!ac) return;
  const t0 = ac.currentTime + when;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  amp.gain.setValueAtTime(0.0001, t0);
  amp.gain.exponentialRampToValueAtTime(gain, t0 + 0.015);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp);
  amp.connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noise(dur, filterFreq, gain, when = 0) {
  const ac = audio();
  if (!ac) return;
  const t0 = ac.currentTime + when;
  const len = Math.max(1, Math.floor(ac.sampleRate * dur));
  const buffer = ac.createBuffer(1, len, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = filterFreq;
  const amp = ac.createGain();
  amp.gain.value = gain;
  src.connect(filter);
  filter.connect(amp);
  amp.connect(ac.destination);
  src.start(t0);
}

export const sfx = {
  till() { noise(0.12, 500, 0.25); tone(140, 0.1, 'triangle', 0.12); },
  plant() { tone(520, 0.09, 'sine', 0.2); tone(780, 0.12, 'sine', 0.16, 0.07); },
  water() { noise(0.35, 1800, 0.18); noise(0.25, 900, 0.12, 0.08); },
  harvest() { tone(660, 0.1, 'sine', 0.2); tone(880, 0.14, 'sine', 0.2, 0.08); tone(1320, 0.18, 'sine', 0.14, 0.16); },
  coin() { tone(988, 0.08, 'square', 0.08); tone(1319, 0.16, 'square', 0.08, 0.07); },
  buy() { tone(740, 0.08, 'triangle', 0.18); tone(988, 0.12, 'triangle', 0.18, 0.06); },
  error() { tone(160, 0.16, 'sawtooth', 0.1); },
  day() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.14, 'triangle', 0.14, i * 0.09)); },
  snail() { tone(300, 0.12, 'sine', 0.14); tone(240, 0.16, 'sine', 0.12, 0.09); },
  click() { tone(700, 0.05, 'sine', 0.1); },
  festival() { [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => tone(f, 0.16, 'triangle', 0.16, i * 0.11)); },
};
