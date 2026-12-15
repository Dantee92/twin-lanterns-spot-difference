// scenes.js — the twelve places of the Twin Lanterns campaign. Each scene
// is a palette, a backdrop kind and a recipe of props; props are scattered
// deterministically from the scene seed with breathing room between them,
// so a difference is always fair to spot and never buried in clutter.

import { mulberry32, hashSeed } from './rng.js';

// Colours that suit each prop kind; the scene accent is mixed in as `alt`.
const TYPE_COLORS = {
  lantern: ['#e63946', '#f4842c', '#ffd166', '#ef476f', '#06d6a0'],
  tree: ['#3f8f4f', '#57a773', '#2e7d5b', '#e5989b', '#f2a65a'],
  pine: ['#2e6b4f', '#35705a', '#28594a', '#3f7d5c'],
  flower: ['#ef476f', '#ffd166', '#ff8fab', '#c77dff', '#ff9770'],
  mushroom: ['#e63946', '#f4842c', '#9b5de5', '#00b4d8'],
  bird: ['#4cc9f0', '#ef476f', '#ffd166', '#80ed99', '#f6f1e7'],
  kite: ['#e63946', '#4361ee', '#f72585', '#ffb703'],
  balloon: ['#e63946', '#4361ee', '#06d6a0', '#f72585', '#ffb703'],
  boat: ['#f6f1e7', '#ffd166', '#ff8fab', '#8ecae6'],
  umbrella: ['#e63946', '#4361ee', '#ffb703', '#06d6a0'],
  barrel: ['#a9744f', '#8a5a33', '#b08968'],
  crate: ['#c49a6c', '#b08968', '#a9744f'],
  sign: ['#f2d5a0', '#e9c46a', '#f6e3c5'],
  star: ['#ffd166', '#ffe9a8', '#fff3b0'],
  cloud: ['#ffffff', '#f1f5fb', '#ffe9f0'],
  fish: ['#f4842c', '#ef476f', '#ffd166', '#4cc9f0', '#f6f1e7'],
  coral: ['#ff7b9c', '#f4842c', '#c77dff', '#ff9770'],
  shell: ['#ffb4a2', '#ffcdb2', '#e5989b', '#f6e3c5'],
  snowman: ['#e63946', '#4361ee', '#06d6a0', '#f72585'],
  tent: ['#f4842c', '#4361ee', '#06d6a0', '#e63946'],
  cactus: ['#3f8f4f', '#4c9445', '#35705a'],
  pumpkin: ['#f4842c', '#e76f51', '#f2a65a'],
  cupcake: ['#ff8fab', '#c77dff', '#8ecae6', '#ffd166', '#b8f1cc'],
  jar: ['#e63946', '#ffb703', '#06d6a0', '#f72585'],
  lamp: ['#2c2f4a', '#c0392b', '#35705a'],
  bench: ['#8a5a33', '#a9744f', '#35705a'],
  cat: ['#f2a65a', '#8d99b8', '#4a4e69', '#f6f1e7', '#2b2d42'],
  duck: ['#ffd166', '#f6f1e7', '#ffb703'],
  house: ['#f6e3c5', '#f2d5a0', '#e8ddc8', '#ffd9c0'],
  gift: ['#e63946', '#4361ee', '#06d6a0', '#9b5de5'],
  flag: ['#e63946', '#4361ee', '#ffb703', '#06d6a0'],
  anchor: ['#4a4e69', '#5b5f77', '#8a5a33'],
  buoy: ['#e63946', '#f4842c', '#ffd166'],
  teapot: ['#4cc9f0', '#ef476f', '#06d6a0', '#f6f1e7'],
  book: ['#c0392b', '#4361ee', '#35705a', '#9b5de5', '#e76f51'],
  candle: ['#f6f1e7', '#ffd9c0', '#e5989b'],
  ornament: ['#e63946', '#4361ee', '#06d6a0', '#ffb703', '#9b5de5'],
  snowflake: ['#ffffff', '#dff3ff', '#bfe8ff'],
  butterfly: ['#f72585', '#4361ee', '#ffb703', '#9b5de5'],
  crab: ['#e63946', '#f4842c', '#e76f51'],
  turtle: ['#57a773', '#3f8f4f', '#2e7d5b'],
  clock: ['#c0392b', '#4361ee', '#8a5a33'],
  telescope: ['#c9a227', '#4361ee', '#8a5a33'],
  rocket: ['#f6f1e7', '#ffd166', '#8ecae6'],
  camel: ['#d9a05b', '#c98f45', '#e0b070'],
  cart: ['#a9744f', '#8a5a33', '#c0392b'],
};

// recipe entries: [type, count, yMin, yMax, sizeMin, sizeMax]
export const SCENES = [
  {
    name: 'Dawn Harbor', sub: 'First light on the water', kind: 'harbor',
    sky: ['#7fb2e5', '#f7c8a0', '#ffd9a8'], far: '#8d9cc4', mid: '#5f6fa8',
    ground: '#2e7fa8', accent: '#e63946', sun: [478, 92], diffs: 5, time: 150,
    props: [['cloud', 3, 46, 130, 24, 34], ['bird', 3, 60, 190, 17, 23],
      ['boat', 3, 300, 392, 26, 36], ['buoy', 2, 372, 428, 17, 22],
      ['barrel', 2, 408, 446, 19, 24], ['crate', 2, 410, 446, 19, 24],
      ['lantern', 2, 372, 420, 17, 22], ['anchor', 1, 404, 440, 21, 26],
      ['cat', 1, 416, 448, 20, 24], ['flag', 2, 330, 400, 19, 24]],
  },
  {
    name: 'Lantern Market', sub: 'Spice and string lights', kind: 'market',
    sky: ['#3b2d63', '#7b4b94', '#c86b8a'], far: '#4a3a75', mid: '#5d478a',
    ground: '#6d4c5e', accent: '#e63946', sun: [86, 76], night: true, diffs: 6, time: 150,
    props: [['lantern', 5, 150, 300, 19, 27], ['crate', 3, 436, 492, 20, 27],
      ['barrel', 2, 440, 494, 20, 26], ['jar', 3, 396, 452, 18, 24],
      ['sign', 2, 300, 372, 20, 26], ['cat', 1, 462, 500, 20, 25],
      ['umbrella', 2, 330, 400, 24, 30], ['gift', 2, 448, 496, 19, 24],
      ['balloon', 2, 170, 260, 20, 26]],
  },
  {
    name: 'Forest Shrine', sub: 'Quiet pines, red gate', kind: 'shrine',
    sky: ['#a8d8ea', '#dff3e4', '#f6f1d3'], far: '#7fb08e', mid: '#3f7050',
    ground: '#5d9c59', accent: '#c0392b', sun: [96, 84], diffs: 6, time: 145,
    avoid: [[176, 176, 248, 240]],
    props: [['cloud', 2, 44, 110, 23, 31], ['bird', 2, 70, 170, 16, 21],
      ['pine', 3, 330, 420, 26, 36], ['tree', 2, 340, 430, 27, 36],
      ['lantern', 3, 356, 452, 18, 24], ['mushroom', 3, 448, 502, 17, 23],
      ['flower', 4, 452, 508, 15, 20], ['butterfly', 2, 240, 350, 16, 21],
      ['cat', 1, 460, 500, 20, 24]],
  },
  {
    name: 'Bakery Window', sub: 'Warm bread, sweet traps', kind: 'bakery',
    sky: ['#f2d5a0', '#f7e3bc', '#f9edd4'], far: '#e0b98a', mid: '#c98f5f',
    ground: '#8a5a33', accent: '#e76f51', sun: [540, 84], diffs: 6, time: 145,
    avoid: [[440, 28, 584, 222]],
    props: [['cupcake', 4, 356, 404, 20, 27], ['jar', 3, 352, 400, 18, 24],
      ['teapot', 2, 360, 402, 21, 27], ['candle', 2, 358, 400, 17, 22],
      ['book', 2, 352, 398, 18, 23], ['gift', 2, 446, 492, 20, 26],
      ['cat', 1, 452, 494, 21, 26], ['sign', 1, 452, 492, 20, 25],
      ['lantern', 2, 120, 220, 17, 22], ['flower', 2, 452, 500, 15, 19]],
  },
  {
    name: 'Koi Garden', sub: 'Slow water, quick eyes', kind: 'koi',
    sky: ['#9fd8e8', '#d8f3dc', '#fef9e7'], far: '#74a57f', mid: '#3f7050',
    ground: '#2e8b8b', accent: '#e63946', sun: [500, 80], diffs: 7, time: 150,
    props: [['cloud', 2, 42, 104, 22, 30], ['bird', 2, 64, 150, 16, 21],
      ['fish', 5, 356, 492, 20, 28], ['duck', 2, 360, 440, 20, 26],
      ['lantern', 2, 330, 420, 18, 23], ['flower', 3, 452, 506, 15, 20],
      ['butterfly', 2, 210, 320, 16, 21], ['turtle', 1, 440, 494, 22, 27],
      ['tree', 2, 300, 380, 26, 34]],
  },
  {
    name: 'Observatory Hill', sub: 'Counting stars, twice', kind: 'observatory',
    sky: ['#141b3d', '#2b2d5c', '#4a3a75'], far: '#2e3560', mid: '#3d4470',
    ground: '#33415e', accent: '#ffd166', sun: [104, 88], night: true, diffs: 7, time: 150,
    avoid: [[366, 168, 530, 400]],
    props: [['star', 5, 46, 220, 13, 19], ['rocket', 1, 110, 210, 22, 28],
      ['telescope', 2, 420, 480, 24, 31], ['pine', 3, 380, 460, 25, 34],
      ['lantern', 2, 428, 486, 17, 22], ['cat', 1, 462, 502, 20, 24],
      ['book', 1, 456, 496, 18, 22], ['mushroom', 2, 466, 508, 15, 20],
      ['candle', 1, 452, 492, 16, 20]],
  },
  {
    name: 'Lighthouse Coast', sub: 'One beam, two pictures', kind: 'lighthouse',
    sky: ['#2b2d5c', '#6d4c7d', '#e88ca0'], far: '#4a4e7a', mid: '#5b5f8a',
    ground: '#27567d', accent: '#e63946', sun: [110, 96], dusk: true, diffs: 7, time: 150,
    avoid: [[414, 24, 570, 380]],
    props: [['star', 3, 44, 150, 12, 17], ['cloud', 2, 60, 150, 22, 29],
      ['boat', 2, 330, 410, 25, 34], ['buoy', 2, 386, 446, 17, 22],
      ['bird', 3, 90, 230, 16, 22], ['anchor', 1, 452, 496, 21, 26],
      ['barrel', 2, 452, 498, 19, 24], ['crate', 1, 456, 496, 19, 24],
      ['lantern', 2, 400, 452, 17, 22], ['flag', 1, 380, 440, 19, 23]],
  },
  {
    name: 'Desert Caravan', sub: 'Dunes and one oasis', kind: 'desert',
    sky: ['#f7b267', '#f4845f', '#f27059'], far: '#e8a06a', mid: '#dd8f52',
    ground: '#eec27f', accent: '#4361ee', sun: [492, 96], diffs: 8, time: 155,
    props: [['cloud', 2, 46, 120, 22, 30], ['bird', 2, 80, 180, 16, 21],
      ['camel', 2, 384, 452, 27, 35], ['tent', 2, 396, 460, 26, 34],
      ['cactus', 3, 400, 478, 20, 28], ['cart', 1, 436, 486, 25, 31],
      ['jar', 2, 452, 500, 17, 22], ['lantern', 2, 380, 450, 17, 22],
      ['flag', 1, 360, 420, 19, 24], ['cat', 1, 466, 504, 19, 23]],
  },
  {
    name: 'Snow Village', sub: 'Hush, and look closer', kind: 'snow',
    sky: ['#8fb6d9', '#cfe4f5', '#f2f8fd'], far: '#a8c4de', mid: '#4a6b8a',
    ground: '#eef6fc', accent: '#e63946', sun: [508, 82], diffs: 8, time: 155,
    props: [['cloud', 2, 44, 112, 23, 31], ['snowflake', 4, 70, 260, 13, 19],
      ['house', 2, 348, 424, 27, 35], ['snowman', 2, 420, 486, 24, 31],
      ['pine', 3, 368, 452, 25, 34], ['lamp', 2, 392, 462, 20, 26],
      ['gift', 2, 458, 502, 18, 23], ['cat', 1, 466, 502, 19, 23],
      ['ornament', 2, 300, 380, 17, 22]],
  },
  {
    name: 'Coral Reef', sub: 'Everything glows', kind: 'reef',
    sky: ['#57b8d9', '#2e7fa8', '#1d4e6e'], far: '#2a6b8f', mid: '#357a9c',
    ground: '#e8d8a8', accent: '#ff7b9c', sun: [300, 40], diffs: 8, time: 155,
    props: [['fish', 6, 90, 380, 19, 27], ['coral', 4, 420, 492, 23, 32],
      ['shell', 3, 458, 506, 17, 23], ['crab', 2, 452, 500, 20, 26],
      ['turtle', 1, 180, 280, 24, 30], ['star', 2, 452, 500, 15, 20],
      ['anchor', 1, 428, 480, 20, 25], ['jar', 1, 446, 492, 17, 21]],
  },
  {
    name: 'Night Festival', sub: 'Ferris lights', kind: 'festival',
    sky: ['#1b1f4b', '#3b2d63', '#6d3b6e'], far: '#2e2a5e', mid: '#3d3575',
    ground: '#4a3560', accent: '#ffd166', sun: [92, 84], night: true, diffs: 9, time: 160,
    avoid: [[368, 134, 600, 368]],
    props: [['star', 3, 44, 140, 12, 17], ['lantern', 4, 210, 340, 18, 25],
      ['balloon', 3, 190, 320, 20, 27], ['kite', 1, 130, 220, 21, 27],
      ['crate', 2, 448, 496, 19, 25], ['gift', 2, 452, 498, 18, 23],
      ['cat', 1, 464, 502, 19, 23], ['sign', 2, 380, 448, 19, 25],
      ['cupcake', 2, 448, 492, 18, 23], ['flag', 2, 340, 420, 18, 23]],
  },
  {
    name: 'Clocktower Square', sub: 'The final tick-tock', kind: 'clocktower',
    sky: ['#5c4a7d', '#9b6b9e', '#e8a0a8'], far: '#55477d', mid: '#6d5a8a',
    ground: '#7d6a8a', accent: '#ffd166', sun: [96, 92], dusk: true, diffs: 10, time: 170,
    avoid: [[230, 16, 370, 428]],
    props: [['star', 3, 44, 140, 12, 17], ['cloud', 2, 52, 126, 22, 29],
      ['lamp', 3, 380, 462, 20, 26], ['bench', 2, 438, 492, 24, 30],
      ['clock', 2, 330, 420, 20, 26], ['bird', 3, 90, 230, 16, 21],
      ['flower', 3, 458, 508, 15, 20], ['cat', 1, 462, 500, 19, 23],
      ['book', 1, 456, 496, 17, 21], ['umbrella', 1, 396, 456, 23, 28],
      ['lantern', 2, 300, 390, 17, 22]],
  },
];

SCENES.forEach((scene, i) => {
  scene.index = i;
  scene.seed = hashSeed('twin-lanterns:' + scene.name);
});

// Scatter a scene's props. `variantSeed` reshuffles colours/variants per
// playthrough while positions stay hand-tuned by the scene seed.
export function buildProps(scene, variantSeed) {
  const rng = mulberry32(scene.seed);
  const vrng = mulberry32(variantSeed >>> 0);
  const props = [];
  for (const [type, count, yMin, yMax, sMin, sMax] of scene.props) {
    for (let n = 0; n < count; n++) {
      let best = null;
      for (let attempt = 0; attempt < 60; attempt++) {
        const x = 46 + rng() * 508;
        const y = yMin + rng() * (yMax - yMin);
        const s = sMin + rng() * (sMax - sMin);
        if (scene.avoid && scene.avoid.some(([ax, ay, bx, by]) =>
          x > ax - 26 && x < bx + 26 && y > ay - 26 && y < by + 26)) continue;
        let nearest = Infinity;
        for (const p of props) {
          const d = Math.hypot(p.x - x, p.y - y) - (p.s + s) * 0.72;
          if (d < nearest) nearest = d;
        }
        if (!best || nearest > best.nearest) best = { x, y, s, nearest };
        if (nearest > 26) break;
      }
      if (!best) continue;
      const colors = TYPE_COLORS[type] || ['#e63946'];
      const color = colors[(vrng() * colors.length) | 0];
      let alt = colors[(vrng() * colors.length) | 0];
      if (alt === color) alt = scene.accent;
      props.push({
        id: props.length, type,
        x: Math.round(best.x), y: Math.round(best.y), s: Math.round(best.s),
        color, alt,
        variant: vrng() < 0.5 ? 1 : 0,
        flip: vrng() < 0.5,
      });
    }
  }
  // Painter's order: higher (further) props first.
  props.sort((a, b) => a.y - b.y);
  props.forEach((p, i) => { p.id = i; });
  return props;
}
