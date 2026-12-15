// differences.js — how the right-hand picture is quietly changed. Eleven
// forgery kinds (V2 adds rotate, glow, pattern and count): each difference
// mutates one prop and remembers where to accept a click. Differences are
// spaced apart and sized to be fair: hidden by design, never by being tiny.

import { mulberry32 } from './rng.js';

export const KINDS = ['color', 'vanish', 'appear', 'grow', 'shift', 'flip',
  'detail', 'rotate', 'glow', 'pattern', 'count'];
export const KIND_SHORT = {
  color: 'colour', vanish: 'vanish', appear: 'appear', grow: 'size',
  shift: 'moved', flip: 'flip', detail: 'detail', rotate: 'rotate',
  glow: 'glow', pattern: 'pattern', count: 'extra one',
};
const FLIPPABLE = new Set(['bird', 'boat', 'cat', 'duck', 'fish', 'turtle', 'camel', 'teapot', 'kite', 'flag', 'anchor']);
const SWAP_COLORS = ['#e63946', '#4361ee', '#ffb703', '#06d6a0', '#f72585', '#f6f1e7', '#9b5de5', '#f4842c'];

// Build the twin: returns {rightProps, diffs}. diffs carry the click target
// in panel coordinates plus the kind, for scoring flavour text.
export function makeDifferences(leftProps, count, seed) {
  const rng = mulberry32(seed >>> 0);
  const rightProps = leftProps.map(p => ({ ...p }));
  const candidates = leftProps
    .filter(p => p.s >= 15)
    .map(p => ({ p, key: rng() }))
    .sort((a, b) => a.key - b.key)
    .map(c => c.p);

  const diffs = [];
  const used = new Set();
  // Denser boards (Master / finale) pack a little tighter, still fair.
  const minDist = count >= 11 ? 82 : count >= 9 ? 94 : 108;
  for (const prop of candidates) {
    if (diffs.length >= count) break;
    if (used.has(prop.id)) continue;
    // Keep differences spread out so one marker never covers another.
    if (diffs.some(d => Math.hypot(d.x - prop.x, d.y - prop.y) < minDist)) continue;
    let kind = KINDS[(rng() * KINDS.length) | 0];
    if (kind === 'flip' && !FLIPPABLE.has(prop.type)) kind = 'rotate';
    if (kind === 'appear') kind = rng() < 0.5 ? 'glow' : 'pattern'; // extra props below
    const target = rightProps.find(p => p.id === prop.id);
    const diff = {
      id: diffs.length, propId: prop.id, kind,
      x: prop.x, y: prop.y,
      radius: Math.max(36, prop.s * 1.55),
      found: false, foundAt: 0,
    };
    if (kind === 'color') {
      let next = SWAP_COLORS[(rng() * SWAP_COLORS.length) | 0];
      if (next === target.color) next = SWAP_COLORS[(SWAP_COLORS.indexOf(next) + 3) % SWAP_COLORS.length];
      target.color = next;
    } else if (kind === 'vanish') {
      target.vanished = true;
    } else if (kind === 'grow') {
      target.s = Math.round(prop.s * (rng() < 0.5 ? 1.55 : 0.62));
      diff.radius = Math.max(38, prop.s * 1.8);
    } else if (kind === 'shift') {
      const a = rng() * Math.PI * 2;
      const dist = 40 + rng() * 16;
      target.x = Math.round(Math.min(556, Math.max(44, prop.x + Math.cos(a) * dist)));
      target.y = Math.round(Math.min(500, Math.max(44, prop.y + Math.sin(a) * dist * 0.7)));
      diff.x = Math.round((prop.x + target.x) / 2);
      diff.y = Math.round((prop.y + target.y) / 2);
      diff.radius = Math.max(48, dist * 0.85);
    } else if (kind === 'flip') {
      target.flip = !target.flip;
    } else if (kind === 'detail') {
      target.variant = target.variant ? 0 : 1;
    } else if (kind === 'rotate') {
      target.rot = (rng() < 0.5 ? -1 : 1) * (0.55 + rng() * 0.5);
      diff.radius = Math.max(40, prop.s * 1.7);
    } else if (kind === 'glow') {
      target.glow = true;
      diff.radius = Math.max(42, prop.s * 1.8);
    } else if (kind === 'pattern') {
      target.pattern = 1 + ((rng() * 2) | 0); // stripes or dots overlay
      diff.radius = Math.max(40, prop.s * 1.7);
    } else if (kind === 'count') {
      target.extra = true; // a mini twin appears beside the prop
      diff.x = Math.round(prop.x + prop.s * 0.55);
      diff.radius = Math.max(46, prop.s * 1.9);
    }
    used.add(prop.id);
    diffs.push(diff);
  }

  // One "appear" difference if room remains: a prop that exists only on
  // the right, cloned from a left prop but placed in a quiet spot.
  if (diffs.length < count) {
    for (let attempt = 0; attempt < 400 && diffs.length < count; attempt++) {
      const donors = leftProps.filter(p => p.s >= 16 && !p.filler);
      const donor = donors[(rng() * donors.length) | 0];
      const x = 60 + rng() * 480;
      const y = 70 + rng() * 420;
      if (leftProps.some(p => !p.filler && Math.hypot(p.x - x, p.y - y) < 62)) continue;
      if (diffs.some(d => Math.hypot(d.x - x, d.y - y) < minDist)) continue;
      const extra = { ...donor, id: 1000 + diffs.length, x: Math.round(x), y: Math.round(y) };
      rightProps.push(extra);
      rightProps.sort((a, b) => a.y - b.y);
      diffs.push({
        id: diffs.length, propId: extra.id, kind: 'appear',
        x: extra.x, y: extra.y, radius: Math.max(38, extra.s * 1.6),
        found: false, foundAt: 0,
      });
    }
  }
  return { rightProps, diffs };
}

export const KIND_LABEL = {
  color: 'Changed colour!',
  vanish: 'It vanished!',
  appear: 'Something appeared!',
  grow: 'Wrong size!',
  shift: 'It moved!',
  flip: 'Facing the other way!',
  detail: 'A detail changed!',
  rotate: 'It tilted!',
  glow: 'It glows now!',
  pattern: 'Wrong pattern!',
  count: 'One extra!',
};
