// soundtrack.js — an adaptive procedural score, one theme per world.
// Where audio.js plays a single gentle pluck loop everywhere, this
// module listens to where you are: Dawn Coast wakes in major
// pentatonic at a walking pace, Lantern Towns bustles a little faster,
// Wild Places thins out into minor and space, and the Grand Tour opens
// up bright and wide. Walking between worlds crossfades the themes
// over a couple of seconds instead of cutting, and the arrangement
// thickens with the hunt — pad and bass while you scan, melody once
// you are moving, arpeggio sparkle as the combo climbs or the clock
// runs low.
//
// Design notes:
//   * Everything is synthesized with WebAudio; no audio assets, no
//     network. Notes are scheduled a beat ahead from the frame loop,
//     so timing stays steady even if a frame hitches.
//   * It owns its own AudioContext but obeys the same mute toggle as
//     audio.js (key M): the master gain follows isMuted() every frame.
//   * Deterministic where it matters: themes are pure data and the
//     melody walker is seeded per theme, so a world always hums the
//     same tune. Screenshot/self-test modes never start the context.

import { isMuted } from './audio.js';
import { mulberry32, hashSeed, clamp } from './rng.js';

// ---------------------------------------------------------------------------
// Themes. `scale` is semitone offsets from the root; `chords` is the
// four-bar progression as scale degrees for the pad/bass roots.
// `density` is how often the melody speaks; `arp` turns on the eighth-
// note sparkle layer at high intensity. Waveforms keep each world
// timbrally distinct even at thumbnail volume.
// ---------------------------------------------------------------------------
export const THEMES = {
  'Dawn Coast': {
    root: 261.63, // C4
    scale: [0, 2, 4, 7, 9, 12, 14, 16],
    chords: [0, 4, 5, 3],
    bpm: 72, density: 0.55, arp: false,
    melodyWave: 'triangle', padWave: 'sine', bassWave: 'sine',
    brightness: 0.5,
  },
  'Lantern Towns': {
    root: 293.66, // D4
    scale: [0, 2, 4, 5, 7, 9, 10, 12],
    chords: [0, 3, 4, 4],
    bpm: 86, density: 0.72, arp: true,
    melodyWave: 'triangle', padWave: 'triangle', bassWave: 'triangle',
    brightness: 0.65,
  },
  'Wild Places': {
    root: 220.0, // A3
    scale: [0, 3, 5, 7, 10, 12, 15, 17],
    chords: [0, 5, 2, 6],
    bpm: 63, density: 0.38, arp: false,
    melodyWave: 'sine', padWave: 'sine', bassWave: 'sine',
    brightness: 0.35,
  },
  'Grand Tour': {
    root: 329.63, // E4
    scale: [0, 2, 4, 6, 7, 9, 11, 12],
    chords: [0, 1, 4, 3],
    bpm: 96, density: 0.8, arp: true,
    melodyWave: 'triangle', padWave: 'triangle', bassWave: 'triangle',
    brightness: 0.8,
  },
};
const DEFAULT_THEME = 'Dawn Coast';

const semi = (root, steps) => root * Math.pow(2, steps / 12);

// ---------------------------------------------------------------------------
// Engine state. Two theme buses (A/B) so a world change can crossfade:
// notes for the incoming theme route to the idle bus while its gain
// ramps up and the outgoing bus ramps down, then the buses swap roles.
// ---------------------------------------------------------------------------
let ctx = null;
let master = null;
let buses = [];
let activeBus = 0;
let currentWorld = DEFAULT_THEME;
let pendingWorld = null;
let fadeEndsAt = 0;

let nextBeatAt = 0;      // ctx time of the next scheduled beat
let beat = 0;            // beats since the current theme took over
let melodyDegree = 4;    // walker position in the scale
let rng = mulberry32(hashSeed('soundtrack:' + DEFAULT_THEME));
let intensity = 0;       // smoothed 0..1 arrangement thickness
let started = false;

export function ensureSoundtrack() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return true;
  }
  const AC = typeof window !== 'undefined'
    && (window.AudioContext || window.webkitAudioContext);
  if (!AC) return false;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = isMuted() ? 0 : 0.42;
  // A gentle lowpass keeps the synth plucks soft under the SFX.
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 4200;
  filter.Q.value = 0.4;
  master.connect(filter).connect(ctx.destination);
  buses = [0, 1].map(i => {
    const gain = ctx.createGain();
    gain.gain.value = i === 0 ? 1 : 0;
    gain.connect(master);
    return gain;
  });
  nextBeatAt = ctx.currentTime + 0.1;
  started = true;
  return true;
}

export function soundtrackWorld() { return currentWorld; }

// Ask for a world's theme. The switch happens on the next bar line so
// the crossfade lands musically, not mid-phrase.
export function soundtrackSetWorld(world) {
  if (!THEMES[world] || world === currentWorld) return;
  pendingWorld = world;
}

function beginCrossfade() {
  const from = buses[activeBus];
  activeBus = 1 - activeBus;
  const to = buses[activeBus];
  const now = ctx.currentTime;
  const fade = 2.4;
  from.gain.cancelScheduledValues(now);
  to.gain.cancelScheduledValues(now);
  from.gain.setValueAtTime(from.gain.value, now);
  to.gain.setValueAtTime(to.gain.value, now);
  from.gain.linearRampToValueAtTime(0, now + fade);
  to.gain.linearRampToValueAtTime(1, now + fade);
  fadeEndsAt = now + fade;
  currentWorld = pendingWorld;
  pendingWorld = null;
  beat = 0;
  melodyDegree = 4;
  rng = mulberry32(hashSeed('soundtrack:' + currentWorld));
}

// One synthesized voice: oscillator + gain envelope into a theme bus.
function voice(bus, freq, at, dur, type, vol, attack = 0.015) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, at);
  gain.gain.setValueAtTime(0, at);
  gain.gain.linearRampToValueAtTime(vol, at + attack);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  osc.connect(gain).connect(bus);
  osc.start(at);
  osc.stop(at + dur + 0.05);
}

// A soft pad chord: root, third-ish and fifth-ish scale tones, slow
// attack, held for the whole bar underneath everything else.
function padChord(bus, theme, degree, at, barDur) {
  const tones = [0, 2, 4].map(step =>
    theme.scale[(degree + step) % theme.scale.length]
      + 12 * Math.floor((degree + step) / theme.scale.length));
  for (const steps of tones)
    voice(bus, semi(theme.root / 2, steps), at, barDur * 1.05,
      theme.padWave, 0.028, barDur * 0.3);
}

// The melody walker: mostly stepwise motion around the middle of the
// scale, occasional leaps, rests governed by the theme's density. The
// seeded rng means each world hums its own repeatable tune.
function nextMelodyNote(theme) {
  if (rng() > theme.density) return null;
  const move = rng();
  if (move < 0.55) melodyDegree += rng() < 0.5 ? -1 : 1;
  else if (move < 0.8) melodyDegree += rng() < 0.5 ? -2 : 2;
  else if (move < 0.92) melodyDegree += rng() < 0.5 ? -3 : 3;
  else melodyDegree = 2 + ((rng() * 4) | 0);
  melodyDegree = clamp(melodyDegree, 0, theme.scale.length - 1);
  return semi(theme.root, theme.scale[melodyDegree]);
}

// Schedule one beat of the active theme at ctx time `at`. Layers gate
// on intensity: pad+bass always, melody above a murmur, the eighth-
// note arpeggio and octave sparkle only when the hunt is hot.
function scheduleBeat(at) {
  const theme = THEMES[currentWorld];
  const bus = buses[activeBus];
  const beatDur = 60 / theme.bpm;
  const bar = (beat / 4) | 0;
  const inBar = beat % 4;
  const chordDegree = theme.chords[bar % theme.chords.length];

  if (inBar === 0) {
    padChord(bus, theme, chordDegree, at, beatDur * 4);
    voice(bus, semi(theme.root / 2, theme.scale[chordDegree % theme.scale.length]),
      at, beatDur * 3.4, theme.bassWave, 0.075, 0.03);
  }
  if (inBar === 2 && intensity > 0.25) {
    const fifth = theme.scale[(chordDegree + 4) % theme.scale.length];
    voice(bus, semi(theme.root / 2, fifth), at, beatDur * 1.8,
      theme.bassWave, 0.05, 0.03);
  }

  if (intensity > 0.12) {
    const note = nextMelodyNote(theme);
    if (note)
      voice(bus, note, at, beatDur * 1.6, theme.melodyWave,
        0.045 + theme.brightness * 0.03);
  }

  if (theme.arp && intensity > 0.55) {
    // Eighth-note arpeggio climbing the chord, quiet and bright.
    for (let eighth = 0; eighth < 2; eighth++) {
      const degree = chordDegree + [0, 2, 4, 7][(beat * 2 + eighth) % 4];
      const steps = theme.scale[degree % theme.scale.length]
        + 12 * Math.floor(degree / theme.scale.length);
      voice(bus, semi(theme.root, steps), at + eighth * beatDur / 2,
        beatDur * 0.7, 'sine', 0.026);
    }
  }
  if (intensity > 0.8 && inBar === 3) {
    // A high sparkle on the last beat of the bar when things are hot.
    voice(bus, semi(theme.root * 2, theme.scale[melodyDegree]),
      at + beatDur / 2, beatDur, 'sine', 0.02);
  }
}

// Frame-loop driver. `playing` gates scheduling (map and hunt both
// count; pause/help freeze the score), `heat` is 0..1 from combo and
// clock pressure. Mute follows audio.js's toggle immediately.
export function updateSoundtrack(dt, playing, heat = 0) {
  if (!started || !ctx) return;
  master.gain.value = isMuted() ? 0 : 0.42;
  if (!playing || isMuted()) {
    // Keep the schedule anchored so unpausing does not burst-schedule
    // a backlog of beats that "should" have played while frozen.
    nextBeatAt = Math.max(nextBeatAt, ctx.currentTime + 0.08);
    return;
  }
  intensity += (clamp(heat, 0, 1) - intensity) * Math.min(1, dt * 1.6);

  const theme = THEMES[currentWorld];
  const beatDur = 60 / theme.bpm;
  // Schedule up to ~0.35s ahead; a bar line is where pending world
  // changes crossfade in.
  while (nextBeatAt < ctx.currentTime + 0.35) {
    if (pendingWorld && beat % 4 === 0 && ctx.currentTime >= fadeEndsAt - 2.4)
      beginCrossfade();
    scheduleBeat(Math.max(nextBeatAt, ctx.currentTime + 0.02));
    nextBeatAt += 60 / THEMES[currentWorld].bpm;
    beat += 1;
    if (nextBeatAt < ctx.currentTime - beatDur)
      nextBeatAt = ctx.currentTime + 0.05; // tab was asleep; resync
  }
}

// Harmonized stingers: short accents pitched from the live theme's
// scale, so a find in Wild Places chimes in Wild Places' key. Called
// alongside (not instead of) the audio.js SFX.
export function soundtrackStinger(kind) {
  if (!started || !ctx || isMuted()) return;
  const theme = THEMES[currentWorld];
  const bus = buses[activeBus];
  const now = ctx.currentTime + 0.01;
  const deg = d => semi(theme.root,
    theme.scale[clamp(d, 0, theme.scale.length - 1)] + 12);
  if (kind === 'find') {
    voice(bus, deg(melodyDegree), now, 0.5, 'sine', 0.05);
    voice(bus, deg(melodyDegree + 2), now + 0.07, 0.6, 'sine', 0.04);
  } else if (kind === 'win') {
    [0, 2, 4, 7].forEach((d, i) =>
      voice(bus, deg(d), now + i * 0.11, 0.9, theme.melodyWave, 0.055));
  } else if (kind === 'drop') {
    // Lantern-drop shimmer: a quick rising arpeggio to the octave.
    [4, 5, 6, 7].forEach((d, i) =>
      voice(bus, deg(d), now + i * 0.06, 0.7, 'sine', 0.04));
  } else if (kind === 'wrong') {
    voice(bus, semi(theme.root / 2, theme.scale[1]), now, 0.35,
      'sine', 0.045, 0.01);
  }
}

// Test/diagnostic surface: which theme is live, whether a crossfade is
// queued, and the current arrangement intensity.
export function soundtrackState() {
  return {
    started, world: currentWorld, pending: pendingWorld,
    intensity: Math.round(intensity * 100) / 100, beat,
  };
}
