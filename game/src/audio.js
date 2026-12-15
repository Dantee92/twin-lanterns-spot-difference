// audio.js — all sound is synthesized with WebAudio: a gentle pentatonic
// pluck loop under the hunt, chimes that climb with your combo, a soft buzz
// for a wrong guess, and a small fanfare when a scene is cleared.

let ctx = null;
let master = null;
let muted = false;
let musicTimer = 0;
let step = 0;

const SCALE = [262, 294, 330, 392, 440, 523, 587, 659, 784, 880];
const MELODY = [4, -1, 5, 7, -1, 5, 4, 2, -1, 4, 5, -1, 7, 8, 7, 5,
                4, -1, 2, 4, -1, 1, 2, -1, 0, -1, 2, 4, -1, -1, -1, -1];
const BASS = [131, 98, 110, 98];

export function ensureAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.5;
  master.connect(ctx.destination);
}

export function setMuted(value) {
  muted = value;
  if (master) master.gain.value = muted ? 0 : 0.5;
}
export const isMuted = () => muted;

function tone(freq, dur, type, vol, when = 0, slideTo = null) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + when;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  gain.gain.setValueAtTime(0, t0);
  gain.gain.linearRampToValueAtTime(vol, t0 + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

export const sfx = {
  click() { tone(660, 0.07, 'triangle', 0.12); },
  find(combo = 1) {
    const base = 523 * Math.pow(1.122, Math.min(combo - 1, 8));
    tone(base, 0.35, 'sine', 0.22);
    tone(base * 1.25, 0.4, 'sine', 0.18, 0.07);
    tone(base * 1.5, 0.55, 'triangle', 0.16, 0.14);
  },
  wrong() { tone(160, 0.28, 'sawtooth', 0.10, 0, 90); },
  hint() { [880, 1175, 1568].forEach((f, i) => tone(f, 0.5, 'sine', 0.10, i * 0.09)); },
  tick() { tone(1180, 0.05, 'square', 0.05); },
  win() { [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, 0.5, 'triangle', 0.18, i * 0.13)); },
  lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.45, 'triangle', 0.16, i * 0.18)); },
  star(i) { tone(784 * Math.pow(1.26, i), 0.6, 'sine', 0.2); },
};

// Called every frame; schedules the next pluck when its time comes.
export function updateMusic(dt, playing) {
  if (!ctx || muted || !playing) return;
  musicTimer -= dt;
  if (musicTimer > 0) return;
  musicTimer = 0.42;
  const note = MELODY[step % MELODY.length];
  if (note >= 0) tone(SCALE[note], 0.9, 'triangle', 0.055);
  if (step % 8 === 0) tone(BASS[(step / 8 | 0) % BASS.length], 2.6, 'sine', 0.07);
  step++;
}
