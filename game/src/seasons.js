// seasons.js — Seasonal Events + the Lantern Collection. The calendar
// turns four festivals a year (Bloom, Ember, Harvest, Frost); whichever
// one is live lends every hunt its modifier — richer season points,
// kinder drop odds — and pays out reward tiers as your festival score
// climbs. Finds and clears can drop collectible lanterns: forty of them,
// ten per festival, from paper commons to one legendary per season.
// The collection panel (key C, or the Seasons button on the map) shows
// the live festival, your progress toward its next reward, and the
// whole glowing grid — silhouettes for the lanterns still out there.
//
// Design notes:
//   * Purely observational, like the Ledger: nothing here changes the
//     hunt itself. Season points and lanterns are a parallel chase.
//   * Drops are rolled on finds (small chance, combo helps) and
//     guaranteed on a clear, with rarity tilted by difficulty. The
//     live festival's lanterns drop far more often than off-season
//     ones, so the collection fills with the turning year.
//   * State lives in its own localStorage key; a corrupt save simply
//     starts a fresh collection instead of breaking the game.

import { game } from './state.js';
import { W, H, BOTTOM_Y } from './layout.js';
import { text, roundPanel, drawButton } from './hud.js';
import { TAU, clamp } from './rng.js';

const STORE_KEY = 'twin-lanterns-seasons-v1';

// ---------------------------------------------------------------------------
// The four festivals. `months` are 0-based calendar months; the live
// festival is whichever one contains today. Each modifier bends the
// parallel chase: season points per find, drop luck, and the clear
// bonus. Reward tiers are season-point thresholds within one festival
// year; claiming is automatic and stamps the tier as earned.
// ---------------------------------------------------------------------------
export const SEASONS = [
  {
    id: 'bloom', name: 'Bloom Festival', icon: '🌸', months: [2, 3, 4],
    tagline: 'Petals on the wind, lies in the blossom',
    colors: { main: '#ff8fab', deep: '#7a2e4d', glow: '#ffd6e0' },
    modifier: { name: 'Petal Luck', desc: 'Finds drop lanterns twice as often',
      pointsMul: 1, dropMul: 2, clearBonus: 40 },
    tiers: [150, 400, 900, 1800, 3200],
  },
  {
    id: 'ember', name: 'Ember Nights', icon: '🔥', months: [5, 6, 7],
    tagline: 'Long dusk, hot combos, hotter forgeries',
    colors: { main: '#ff9f43', deep: '#7a3b12', glow: '#ffe3b3' },
    modifier: { name: 'Combo Ember', desc: 'Season points scale with your combo',
      pointsMul: 1.5, dropMul: 1, clearBonus: 60 },
    tiers: [180, 480, 1080, 2160, 3840],
  },
  {
    id: 'harvest', name: 'Harvest Glow', icon: '🍂', months: [8, 9, 10],
    tagline: 'Gather every last difference before dark',
    colors: { main: '#e8b04b', deep: '#6e4a12', glow: '#f7e3ae' },
    modifier: { name: 'Bountiful Clear', desc: 'Clears pay triple season points',
      pointsMul: 1, dropMul: 1.25, clearBonus: 180 },
    tiers: [160, 440, 1000, 2000, 3600],
  },
  {
    id: 'frost', name: 'Frost Lanterns', icon: '❄️', months: [11, 0, 1],
    tagline: 'Cold air, clear eyes, bright glass',
    colors: { main: '#7fd4ff', deep: '#1d4e6e', glow: '#d8f2ff' },
    modifier: { name: 'Crystal Clarity', desc: 'Rare lanterns surface far more often',
      pointsMul: 1.25, dropMul: 1, clearBonus: 80 },
    tiers: [170, 460, 1040, 2080, 3680],
  },
];

export function seasonForMonth(month) {
  return SEASONS.find(s => s.months.includes(month)) || SEASONS[0];
}
export function currentSeason(date = new Date()) {
  return seasonForMonth(date.getMonth());
}

// Days until the live festival hands over to the next one, for the
// panel header ("Frost Lanterns · 23 days left").
export function seasonDaysLeft(date = new Date()) {
  const season = currentSeason(date);
  let cursor = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  for (let i = 1; i <= 366; i++) {
    cursor = new Date(cursor.getTime() + 86400000);
    if (seasonForMonth(cursor.getMonth()).id !== season.id) return i;
  }
  return 0;
}

// ---------------------------------------------------------------------------
// The collection: forty lanterns, ten per festival. Rarity climbs with
// the slot — five commons, three rares, one epic, one legendary — and
// each lantern carries its own hue so the grid reads as a rainbow even
// before you own them all. Names are hand-picked per festival.
// ---------------------------------------------------------------------------
export const RARITIES = {
  common:    { label: 'Common',    color: '#c9b8f0', weight: 62 },
  rare:      { label: 'Rare',      color: '#4cc9f0', weight: 26 },
  epic:      { label: 'Epic',      color: '#c77dff', weight: 9 },
  legendary: { label: 'Legendary', color: '#ffd166', weight: 3 },
};
const RARITY_BY_SLOT = ['common', 'common', 'common', 'common', 'common',
  'rare', 'rare', 'rare', 'epic', 'legendary'];

const LANTERN_NAMES = {
  bloom: ['Petal Paper', 'Sakura Round', 'Plum Blossom', 'Rain Garden',
    'First Sprout', 'Butterfly Wing', 'Cherry Drift', 'Wisteria Fall',
    'Moonlit Bloom', 'The Thousand Petals'],
  ember: ['Cinder Dot', 'Campfire Glow', 'Firefly Jar', 'Sunset Stripes',
    'Charcoal Spark', 'Festival Flame', 'Dragon Breath', 'Phoenix Tail',
    'Solar Corona', 'Heart of the Forge'],
  harvest: ['Wheat Sheaf', 'Pumpkin Grin', 'Cider Amber', 'Maple Leaf',
    'Orchard Basket', 'Harvest Moon', 'Golden Grain', 'Autumn Bonfire',
    'Cornucopia', 'The Last Sheaf'],
  frost: ['Snowflake Etch', 'Icicle Drop', 'Pine Frost', 'Winter Star',
    'Frozen Pond', 'Aurora Veil', 'Crystal Bell', 'Midwinter Sun',
    'Glacier Heart', 'The Eternal Flame'],
};
const LANTERN_SHAPES = ['round', 'oval', 'diamond', 'tall', 'round',
  'star', 'oval', 'diamond', 'tall', 'crown'];

export const LANTERNS = SEASONS.flatMap((season, si) =>
  LANTERN_NAMES[season.id].map((name, slot) => ({
    id: `${season.id}-${slot}`,
    name,
    season: season.id,
    slot,
    rarity: RARITY_BY_SLOT[slot],
    shape: LANTERN_SHAPES[slot],
    hue: (si * 90 + slot * 33 + 18) % 360,
  })));
const LANTERN_BY_ID = Object.fromEntries(LANTERNS.map(l => [l.id, l]));

// ---------------------------------------------------------------------------
// Persistent state: owned lanterns (count + first-found date), per-
// festival progress for the current year, and lifetime drop counters.
// ---------------------------------------------------------------------------
function freshState() {
  return {
    owned: {},            // lanternId -> { count, first }
    progress: {},         // `${seasonId}:${year}` -> { points, finds, clears, tiers }
    totalDrops: 0,
    totalFinds: 0,
    totalClears: 0,
  };
}

let state = null;
export function loadSeasons() {
  if (state) return state;
  state = freshState();
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) {
      const data = JSON.parse(raw);
      if (data && typeof data === 'object') {
        state.owned = data.owned && typeof data.owned === 'object' ? data.owned : {};
        state.progress = data.progress && typeof data.progress === 'object' ? data.progress : {};
        state.totalDrops = data.totalDrops | 0;
        state.totalFinds = data.totalFinds | 0;
        state.totalClears = data.totalClears | 0;
      }
    }
  } catch { /* corrupt save: fresh collection, never a crash */ }
  return state;
}

function saveSeasons() {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch { /* private mode */ }
}

function progressKey(season, date = new Date()) {
  // Frost spans the year boundary; anchor it to the December it began.
  const year = season.id === 'frost' && date.getMonth() < 11
    ? date.getFullYear() - 1 : date.getFullYear();
  return `${season.id}:${year}`;
}

export function seasonProgress(season = currentSeason(), date = new Date()) {
  const s = loadSeasons();
  const key = progressKey(season, date);
  if (!s.progress[key])
    s.progress[key] = { points: 0, finds: 0, clears: 0, tiers: 0 };
  return s.progress[key];
}

export function ownedCount() {
  return Object.keys(loadSeasons().owned).length;
}
export function lanternOwned(id) {
  return loadSeasons().owned[id] || null;
}

// Next reward tier for the live festival, or null when all are claimed.
export function nextTier(season = currentSeason()) {
  const p = seasonProgress(season);
  const idx = season.tiers.findIndex(t => p.points < t);
  return idx === -1 ? null
    : { index: idx, goal: season.tiers[idx], points: p.points };
}

// ---------------------------------------------------------------------------
// Drops. A find rolls a small chance (combo and the festival modifier
// help); a clear always drops one, with rarity tilted by difficulty.
// The live festival's lanterns carry most of the weight, duplicates
// still count (they melt down into season points), and every drop
// queues a toast so the moment is celebrated, not buried in a panel.
// ---------------------------------------------------------------------------
const toastQueue = [];
let toastShownAt = 0;
const TOAST_LIFE = 3.4;

function pickRarity(luck = 1) {
  const entries = Object.entries(RARITIES).map(([id, r]) => [
    id, id === 'common' ? r.weight : r.weight * luck,
  ]);
  const total = entries.reduce((a, [, w]) => a + w, 0);
  let roll = Math.random() * total;
  for (const [id, w] of entries) {
    roll -= w;
    if (roll <= 0) return id;
  }
  return 'common';
}

function rollLantern(luck = 1) {
  const season = currentSeason();
  const rarity = pickRarity(season.id === 'frost' ? luck * 1.8 : luck);
  const pool = LANTERNS.filter(l => l.rarity === rarity);
  // In-season lanterns are five times as likely as off-season ones.
  const weighted = pool.flatMap(l =>
    Array(l.season === season.id ? 5 : 1).fill(l));
  return weighted[(Math.random() * weighted.length) | 0];
}

function awardLantern(lantern) {
  const s = loadSeasons();
  const season = currentSeason();
  const p = seasonProgress(season);
  const existing = s.owned[lantern.id];
  const isNew = !existing;
  if (isNew) {
    s.owned[lantern.id] = {
      count: 1, first: new Date().toISOString().slice(0, 10),
    };
  } else {
    existing.count += 1;
    // Duplicates melt down into season points by rarity.
    p.points += { common: 5, rare: 15, epic: 40, legendary: 120 }[lantern.rarity];
  }
  s.totalDrops += 1;
  toastQueue.push({ lantern, isNew });
  if (toastQueue.length === 1) toastShownAt = game.now;
  checkTiers(season, p);
  saveSeasons();
  return isNew;
}

function checkTiers(season, p) {
  const earned = season.tiers.filter(t => p.points >= t).length;
  if (earned > p.tiers) {
    p.tiers = earned;
    toastQueue.push({ tier: earned, season });
    if (toastQueue.length === 1) toastShownAt = game.now;
  }
}

// Hook: every confirmed find. Season points mirror the hunt score at a
// gentler rate; Ember Nights multiplies by the live combo.
export function seasonFind(diff, gained) {
  const s = loadSeasons();
  const season = currentSeason();
  const p = seasonProgress(season);
  s.totalFinds += 1;
  p.finds += 1;
  const comboMul = season.id === 'ember' ? Math.max(1, game.combo) : 1;
  p.points += Math.round(
    (6 + gained / 25) * season.modifier.pointsMul * comboMul);
  checkTiers(season, p);
  const dropChance = (0.10 + Math.min(game.combo, 8) * 0.012)
    * season.modifier.dropMul;
  if (Math.random() < dropChance) awardLantern(rollLantern());
  else saveSeasons();
  void diff;
}

// Hook: a scene ended. Clears pay the festival bonus and always drop a
// lantern; harder difficulties tilt the rarity roll upward.
export function seasonSceneEnded(won, seconds) {
  const s = loadSeasons();
  const season = currentSeason();
  const p = seasonProgress(season);
  if (!won) { saveSeasons(); return; }
  s.totalClears += 1;
  p.clears += 1;
  p.points += season.modifier.clearBonus
    + Math.max(0, 60 - Math.round(seconds));
  checkTiers(season, p);
  const luck = [0.8, 1, 1.6, 2.4][game.difficulty] || 1;
  awardLantern(rollLantern(luck));
}

// ---------------------------------------------------------------------------
// Drawing: a procedurally painted lantern per shape, so the collection
// needs no image assets. Locked lanterns render as dark silhouettes
// with a question mark; owned ones glow in their own hue.
// ---------------------------------------------------------------------------
function drawLantern(ctx, x, y, r, lantern, owned, t) {
  const sway = Math.sin(t * 1.6 + lantern.slot * 1.3) * 0.05;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(sway);
  // hanging string + cap
  ctx.strokeStyle = 'rgba(255,248,236,0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0, -r * 1.55); ctx.lineTo(0, -r * 0.92); ctx.stroke();
  ctx.fillStyle = owned ? '#8a5a33' : 'rgba(255,248,236,0.25)';
  ctx.fillRect(-r * 0.34, -r * 1.02, r * 0.68, r * 0.18);
  ctx.fillRect(-r * 0.34, r * 0.86, r * 0.68, r * 0.18);
  // tassel
  ctx.strokeStyle = owned ? `hsl(${lantern.hue} 85% 62%)` : 'rgba(255,248,236,0.3)';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(0, r * 1.04); ctx.lineTo(0, r * 1.34); ctx.stroke();

  if (owned) {
    const glow = ctx.createRadialGradient(0, 0, r * 0.2, 0, 0, r * 1.9);
    glow.addColorStop(0, `hsla(${lantern.hue}, 95%, 68%, 0.5)`);
    glow.addColorStop(1, `hsla(${lantern.hue}, 95%, 68%, 0)`);
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(0, 0, r * 1.9, 0, TAU); ctx.fill();
  }

  // body by shape
  ctx.beginPath();
  const w = r * (lantern.shape === 'tall' ? 0.62 : lantern.shape === 'oval' ? 0.92 : 0.8);
  const h = r * (lantern.shape === 'tall' ? 1.0 : lantern.shape === 'oval' ? 0.72 : 0.88);
  if (lantern.shape === 'diamond') {
    ctx.moveTo(0, -h); ctx.lineTo(w, 0); ctx.lineTo(0, h); ctx.lineTo(-w, 0);
    ctx.closePath();
  } else if (lantern.shape === 'star') {
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + i * Math.PI / 5;
      const rad = i % 2 ? r * 0.55 : r * 0.95;
      const px = Math.cos(a) * rad, py = Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
  } else if (lantern.shape === 'crown') {
    ctx.moveTo(-w, h * 0.8); ctx.lineTo(-w, -h * 0.4); ctx.lineTo(-w * 0.45, h * 0.05);
    ctx.lineTo(0, -h); ctx.lineTo(w * 0.45, h * 0.05); ctx.lineTo(w, -h * 0.4);
    ctx.lineTo(w, h * 0.8); ctx.closePath();
  } else {
    ctx.ellipse(0, 0, w, h, 0, 0, TAU);
  }
  ctx.fillStyle = owned
    ? `hsl(${lantern.hue} 88% ${lantern.rarity === 'legendary' ? 62 : 56}%)`
    : 'rgba(30,22,54,0.92)';
  ctx.fill();
  ctx.strokeStyle = owned
    ? RARITIES[lantern.rarity].color : 'rgba(255,248,236,0.28)';
  ctx.lineWidth = lantern.rarity === 'legendary' && owned ? 3.5 : 2;
  ctx.stroke();

  // ribs
  ctx.save();
  ctx.clip();
  ctx.strokeStyle = owned ? 'rgba(90,40,10,0.35)' : 'rgba(255,248,236,0.12)';
  ctx.lineWidth = 1.6;
  for (const fx of [-0.55, -0.28, 0, 0.28, 0.55]) {
    ctx.beginPath();
    ctx.ellipse(0, 0, Math.max(2, w * Math.abs(fx) * 1.6), h, 0, 0, TAU);
    ctx.stroke();
  }
  if (owned) { // warm core
    const core = ctx.createRadialGradient(0, 0, 1, 0, 0, r * 0.75);
    core.addColorStop(0, 'rgba(255,248,214,0.95)');
    core.addColorStop(1, 'rgba(255,248,214,0)');
    ctx.fillStyle = core;
    ctx.fillRect(-r, -r, r * 2, r * 2);
  }
  ctx.restore();

  if (!owned) text(ctx, '?', 0, 1, r * 0.85, 'rgba(255,248,236,0.5)');
  ctx.restore();
}

function drawBar(ctx, x, y, w, frac, color) {
  roundPanel(ctx, x, y, w, 10, 5, 'rgba(255,248,236,0.14)');
  if (frac > 0)
    roundPanel(ctx, x, y, Math.max(10, w * clamp(frac, 0, 1)), 10, 5, color);
}

// ---------------------------------------------------------------------------
// Panel: live festival header with modifier + next reward, a row of the
// four festival cards, then the 10x4 collection grid grouped by season.
// ---------------------------------------------------------------------------
let panelOpen = false;
export const seasonsPanelOpen = () => panelOpen;
export function toggleSeasonsPanel(force) {
  panelOpen = typeof force === 'boolean' ? force : !panelOpen;
  return panelOpen;
}

export function drawSeasonsPanel(ctx) {
  if (!panelOpen) return;
  const s = loadSeasons();
  const season = currentSeason();
  const p = seasonProgress(season);
  const tier = nextTier(season);
  const t = game.now;

  ctx.save();
  ctx.fillStyle = 'rgba(16,10,32,0.88)';
  ctx.fillRect(0, 0, W, H);
  roundPanel(ctx, 36, 24, W - 72, H - 48, 22, 'rgba(46,32,84,0.97)',
    season.colors.main);

  text(ctx, `${season.icon} ${season.name.toUpperCase()} · LANTERN COLLECTION`,
    W / 2, 56, 31, season.colors.main);
  text(ctx, `${season.tagline} · ${seasonDaysLeft()} days left · ` +
    `${ownedCount()}/${LANTERNS.length} lanterns · ${s.totalDrops} drops`,
    W / 2, 84, 16, '#c9b8f0', 'center', 700);
  text(ctx, `Modifier — ${season.modifier.name}: ${season.modifier.desc}`,
    W / 2, 106, 16.5, season.colors.glow, 'center', 800);

  // Festival progress toward the next reward tier.
  const barW = 620;
  if (tier) {
    const prev = tier.index ? season.tiers[tier.index - 1] : 0;
    drawBar(ctx, W / 2 - barW / 2, 120, barW,
      (p.points - prev) / (tier.goal - prev), season.colors.main);
    text(ctx, `${p.points} season points · reward ${tier.index + 1}/` +
      `${season.tiers.length} at ${tier.goal}`,
      W / 2, 146, 15, '#fff8ec', 'center', 800);
  } else {
    drawBar(ctx, W / 2 - barW / 2, 120, barW, 1, '#ffd166');
    text(ctx, `${p.points} season points · every festival reward claimed!`,
      W / 2, 146, 15, '#ffd166', 'center', 800);
  }

  // Collection grid: one row per festival, ten lanterns across.
  const cols = 10, cellW = 112, cellH = 104;
  const originX = (W - cols * cellW) / 2;
  const originY = 164;
  SEASONS.forEach((fest, row) => {
    const y = originY + row * cellH;
    const live = fest.id === season.id;
    roundPanel(ctx, originX - 8, y - 6, cols * cellW + 16, cellH - 4, 14,
      live ? 'rgba(84,56,143,0.55)' : 'rgba(40,30,70,0.45)',
      live ? fest.colors.main : 'rgba(255,248,236,0.14)');
    text(ctx, `${fest.icon} ${fest.name}`, originX + 4, y + 8, 14,
      fest.colors.main, 'left', 900);
    LANTERNS.filter(l => l.season === fest.id).forEach((lantern, col) => {
      const cx = originX + col * cellW + cellW / 2;
      const owned = lanternOwned(lantern.id);
      drawLantern(ctx, cx, y + 48, 26, lantern, Boolean(owned), t);
      text(ctx, owned ? lantern.name : '· · ·', cx, y + cellH - 16, 11,
        owned ? '#fff8ec' : 'rgba(255,248,236,0.45)', 'center', 700);
      if (owned && owned.count > 1)
        text(ctx, `x${owned.count}`, cx + 34, y + 26, 13, '#ffd166',
          'center', 900);
      if (lantern.rarity === 'legendary')
        text(ctx, '★', cx - 36, y + 26, 15,
          owned ? '#ffd166' : 'rgba(255,209,102,0.4)');
    });
  });

  drawButton(ctx, W / 2 - 120, H - 58, 240, 40, 'Close Collection (C)',
    'seasons', { fill: '#1d7a55', size: 17 });
  ctx.restore();
}

// Drop / tier toasts, stacked under the Ledger toast corner.
export function drawSeasonToasts(ctx) {
  if (!toastQueue.length || panelOpen) return;
  const age = game.now - toastShownAt;
  if (age > TOAST_LIFE) {
    toastQueue.shift();
    toastShownAt = game.now;
    return;
  }
  const item = toastQueue[0];
  const slide = age < 0.35 ? age / 0.35
    : age > TOAST_LIFE - 0.4 ? Math.max(0, (TOAST_LIFE - age) / 0.4) : 1;
  const ease = 1 - Math.pow(1 - slide, 3);
  const cardW = 348, cardH = 88;
  const x = W - cardW - 24 + (1 - ease) * (cardW + 40);
  const y = 204;

  ctx.save();
  ctx.globalAlpha = ease;
  ctx.shadowColor = 'rgba(0,0,0,0.5)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 6;
  if (item.lantern) {
    const { lantern, isNew } = item;
    const rarity = RARITIES[lantern.rarity];
    roundPanel(ctx, x, y, cardW, cardH, 16, 'rgba(46,32,84,0.97)', rarity.color);
    ctx.shadowBlur = 0;
    drawLantern(ctx, x + 46, y + cardH / 2, 27, lantern, true, game.now);
    text(ctx, isNew ? 'NEW LANTERN!' : 'LANTERN DROP', x + 92, y + 25, 15,
      rarity.color, 'left', 900);
    text(ctx, lantern.name, x + 92, y + 50, 20, '#fff8ec', 'left');
    text(ctx, `${rarity.label} · ${ownedCount()}/${LANTERNS.length} collected`,
      x + 92, y + 72, 13.5, '#c9b8f0', 'left', 700);
  } else {
    roundPanel(ctx, x, y, cardW, cardH, 16, 'rgba(46,32,84,0.97)',
      item.season.colors.main);
    ctx.shadowBlur = 0;
    text(ctx, item.season.icon, x + 46, y + cardH / 2, 38, '#fff8ec');
    text(ctx, 'FESTIVAL REWARD!', x + 92, y + 25, 15,
      item.season.colors.main, 'left', 900);
    text(ctx, `${item.season.name} tier ${item.tier}`, x + 92, y + 50, 20,
      '#fff8ec', 'left');
    text(ctx, 'Claimed automatically — keep hunting', x + 92, y + 72, 13.5,
      '#c9b8f0', 'left', 700);
  }
  if (toastQueue.length > 1)
    text(ctx, `+${toastQueue.length - 1} more`, x + cardW - 14, y + 20, 13,
      '#ffd166', 'right', 800);
  ctx.restore();
}

// Map entry button (left of Guide/Ledger/Almanac) with the live
// festival icon and collection count.
export function drawSeasonsMapButton(ctx) {
  if (game.screen !== 'map' || panelOpen) return;
  const season = currentSeason();
  drawButton(ctx, 596, BOTTOM_Y + 11, 168, 38,
    `${season.icon} Seasons ${ownedCount()}/${LANTERNS.length}`,
    'seasons', { fill: season.colors.deep, size: 16 });
}
