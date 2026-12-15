// achievements.js — the Lantern Ledger: thirty-six long-term achievements
// layered on top of the twelve in-game badges. Every find, miss, hint and
// clear feeds a persistent counter book; crossing a threshold lights a
// lantern, queues a toast in the corner of the stage, and stamps the date
// into the ledger panel (key G, or the Ledger button on the map).
//
// Design notes:
//   * Counters live in their own localStorage key so the original save
//     format never has to change; a corrupt or missing ledger simply
//     starts fresh instead of breaking the game.
//   * Achievements are pure data: each entry names a counter, a goal and
//     a tier. Adding one is a one-line change, and the panel, the toast
//     and the progress bars all read the same table.
//   * Nothing here touches scoring or difficulty — it only observes.

import { game } from './state.js';
import { KINDS, KIND_SHORT } from './differences.js';
import { W, H, BOTTOM_Y } from './layout.js';
import { text, roundPanel, drawButton } from './hud.js';
import { TAU, clamp } from './rng.js';

const STORE_KEY = 'twin-lanterns-ledger-v1';

// ---------------------------------------------------------------------------
// The counter book. Every field starts at zero and only ever grows, except
// the per-scene scratch fields (sceneFinds, sceneWrongs, sceneHints,
// sceneStartedAt) which reset when a scene begins.
// ---------------------------------------------------------------------------
function freshBook() {
  return {
    finds: 0,          // differences found, lifetime
    wrongs: 0,         // wrong guesses, lifetime
    guesses: 0,        // finds + wrongs, kept for accuracy maths
    hints: 0,          // hints spent, lifetime
    clears: 0,         // scenes cleared, lifetime
    fails: 0,          // scenes lost (hearts or clock)
    perfectClears: 0,  // clears with zero wrong guesses
    noHintClears: 0,   // clears with zero hints spent
    masterClears: 0,   // clears on Master difficulty
    eagleClears: 0,    // clears on Eagle Eye or harder
    dailyClears: 0,    // Daily Lantern clears
    rushClears: 0,     // scenes cleared inside 90s Rush
    endlessClears: 0,  // scenes cleared inside Endless
    bestCombo: 0,      // highest combo ever reached
    bestChain: 0,      // longest rush/endless chain
    fastestClear: 0,   // seconds, 0 = none yet (lower is better)
    totalScore: 0,     // points banked from finds
    scenesStarted: 0,  // scenes entered
    kinds: {},         // kind -> finds of that forgery kind
    kindWrongs: {},    // kind -> wrong guesses near that kind (reserved)
    daysPlayed: [],    // 'YYYY-MM-DD' strings, one per calendar day
    unlocked: {},      // achievement id -> ISO date string
    // scratch, reset per scene:
    sceneFinds: 0,
    sceneWrongs: 0,
    sceneHints: 0,
    sceneStartedAt: 0,
    streak: 0,         // current run of finds without a wrong guess
    bestStreak: 0,     // longest such run
  };
}

let book = freshBook();
let loaded = false;

function todayKey() {
  const d = new Date();
  const pad = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function loadLedger() {
  if (loaded) return book;
  loaded = true;
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) {
      const data = JSON.parse(raw);
      if (data && typeof data === 'object') book = { ...freshBook(), ...data };
    }
  } catch { /* private mode: play with an in-memory ledger */ }
  const today = todayKey();
  if (!book.daysPlayed.includes(today)) {
    book.daysPlayed.push(today);
    saveLedger();
  }
  return book;
}

function saveLedger() {
  try {
    const { sceneFinds, sceneWrongs, sceneHints, sceneStartedAt, streak, ...persist } = book;
    void sceneFinds; void sceneWrongs; void sceneHints; void sceneStartedAt; void streak;
    localStorage.setItem(STORE_KEY, JSON.stringify(persist));
  } catch { /* ignore */ }
}

export const ledger = () => loadLedger();

// ---------------------------------------------------------------------------
// The achievement table. `value(book)` reads the current progress and
// `goal` is the threshold; `lower` marks goals where smaller is better
// (the speedrun lantern). Tiers colour the medal in the panel.
// ---------------------------------------------------------------------------
const TIERS = {
  bronze: { label: 'Bronze', color: '#e09f3e', ring: '#8a5a12' },
  silver: { label: 'Silver', color: '#e8ecf4', ring: '#9aa5b8' },
  gold: { label: 'Gold', color: '#ffd166', ring: '#b8860b' },
  lantern: { label: 'Lantern', color: '#ff8fab', ring: '#c9184a' },
};

function kindGoal(kind, goal, tier, icon) {
  return {
    id: `kind-${kind}-${goal}`,
    icon,
    name: `${KIND_SHORT[kind][0].toUpperCase()}${KIND_SHORT[kind].slice(1)} Hunter ${goal}`,
    desc: `Find ${goal} “${KIND_SHORT[kind]}” forgeries`,
    tier,
    goal,
    value: b => b.kinds[kind] || 0,
  };
}

export const ACHIEVEMENTS = [
  // First steps
  { id: 'find-1', icon: '🏮', name: 'First Light', desc: 'Find your first difference', tier: 'bronze', goal: 1, value: b => b.finds },
  { id: 'find-25', icon: '🔍', name: 'Keen Beginner', desc: 'Find 25 differences', tier: 'bronze', goal: 25, value: b => b.finds },
  { id: 'find-100', icon: '👀', name: 'Sharp Eyes', desc: 'Find 100 differences', tier: 'silver', goal: 100, value: b => b.finds },
  { id: 'find-250', icon: '🦉', name: 'Night Owl', desc: 'Find 250 differences', tier: 'gold', goal: 250, value: b => b.finds },
  { id: 'find-500', icon: '🌕', name: 'Full Moon Hunter', desc: 'Find 500 differences', tier: 'lantern', goal: 500, value: b => b.finds },
  // Clears
  { id: 'clear-1', icon: '🎉', name: 'Scene Swept', desc: 'Clear your first scene', tier: 'bronze', goal: 1, value: b => b.clears },
  { id: 'clear-10', icon: '🧹', name: 'Ten Swept', desc: 'Clear 10 scenes', tier: 'silver', goal: 10, value: b => b.clears },
  { id: 'clear-24', icon: '🗺', name: 'Whole Atlas', desc: 'Clear 24 scenes', tier: 'gold', goal: 24, value: b => b.clears },
  { id: 'clear-50', icon: '👑', name: 'Lantern Royalty', desc: 'Clear 50 scenes', tier: 'lantern', goal: 50, value: b => b.clears },
  // Clean play
  { id: 'perfect-1', icon: '💎', name: 'Flawless Once', desc: 'Clear a scene with no wrong guesses', tier: 'silver', goal: 1, value: b => b.perfectClears },
  { id: 'perfect-5', icon: '💠', name: 'Flawless Five', desc: '5 flawless clears', tier: 'gold', goal: 5, value: b => b.perfectClears },
  { id: 'nohint-5', icon: '🙈', name: 'No Peeking', desc: '5 clears without a hint', tier: 'silver', goal: 5, value: b => b.noHintClears },
  { id: 'nohint-15', icon: '🧘', name: 'Unaided Master', desc: '15 clears without a hint', tier: 'gold', goal: 15, value: b => b.noHintClears },
  // Combo and streaks
  { id: 'combo-5', icon: '🔥', name: 'Combo Flame', desc: 'Reach combo x5', tier: 'bronze', goal: 5, value: b => b.bestCombo },
  { id: 'combo-8', icon: '🌋', name: 'Inferno', desc: 'Reach combo x8', tier: 'silver', goal: 8, value: b => b.bestCombo },
  { id: 'combo-12', icon: '☄', name: 'Meteor Chain', desc: 'Reach combo x12', tier: 'gold', goal: 12, value: b => b.bestCombo },
  { id: 'streak-15', icon: '🎯', name: 'Deadeye Streak', desc: '15 finds in a row, no misses', tier: 'gold', goal: 15, value: b => b.bestStreak },
  { id: 'streak-30', icon: '🏹', name: 'Legendary Aim', desc: '30 finds in a row, no misses', tier: 'lantern', goal: 30, value: b => b.bestStreak },
  // Difficulty
  { id: 'eagle-3', icon: '🦅', name: 'Eagle Apprentice', desc: 'Clear 3 scenes on Eagle Eye+', tier: 'silver', goal: 3, value: b => b.eagleClears },
  { id: 'master-1', icon: '⚔', name: 'Master Slayer', desc: 'Clear a scene on Master', tier: 'gold', goal: 1, value: b => b.masterClears },
  { id: 'master-5', icon: '🛡', name: 'Master of Masters', desc: 'Clear 5 scenes on Master', tier: 'lantern', goal: 5, value: b => b.masterClears },
  // Modes
  { id: 'daily-3', icon: '📅', name: 'Daily Devotee', desc: 'Clear the Daily Lantern 3 times', tier: 'silver', goal: 3, value: b => b.dailyClears },
  { id: 'rush-10', icon: '⏱', name: 'Rush Hour', desc: 'Clear 10 scenes in 90s Rush', tier: 'silver', goal: 10, value: b => b.rushClears },
  { id: 'endless-10', icon: '♾', name: 'Endless Walker', desc: 'Clear 10 scenes in Endless', tier: 'silver', goal: 10, value: b => b.endlessClears },
  { id: 'chain-5', icon: '⛓', name: 'Chain of Five', desc: 'Chain 5 scenes in Rush/Endless', tier: 'gold', goal: 5, value: b => b.bestChain },
  // Score and speed
  { id: 'score-10k', icon: '🪙', name: 'Coin Collector', desc: 'Bank 10,000 points from finds', tier: 'silver', goal: 10000, value: b => b.totalScore },
  { id: 'score-50k', icon: '💰', name: 'Treasure Keeper', desc: 'Bank 50,000 points from finds', tier: 'gold', goal: 50000, value: b => b.totalScore },
  { id: 'speed-45', icon: '⚡', name: 'Lightning Lantern', desc: 'Clear a scene in 45 seconds or less', tier: 'gold', goal: 45, lower: true, value: b => b.fastestClear },
  // Kinds, one lantern per forgery family at two depths
  kindGoal('color', 10, 'bronze', '🎨'),
  kindGoal('vanish', 10, 'bronze', '👻'),
  kindGoal('appear', 10, 'bronze', '✨'),
  kindGoal('shift', 10, 'bronze', '🧭'),
  kindGoal('flip', 10, 'bronze', '🪞'),
  kindGoal('glow', 10, 'silver', '🌟'),
  // Showing up
  { id: 'days-3', icon: '🌅', name: 'Three Dawns', desc: 'Play on 3 different days', tier: 'bronze', goal: 3, value: b => b.daysPlayed.length },
  { id: 'days-7', icon: '🗓', name: 'A Week of Lanterns', desc: 'Play on 7 different days', tier: 'silver', goal: 7, value: b => b.daysPlayed.length },
  { id: 'start-30', icon: '🚪', name: 'Door Opener', desc: 'Enter 30 scenes', tier: 'bronze', goal: 30, value: b => b.scenesStarted },
];

export const ACHIEVEMENT_COUNT = ACHIEVEMENTS.length;

export function achievementProgress(a, b = loadLedger()) {
  const v = a.value(b);
  if (a.lower) {
    if (!v) return 0;
    return clamp(a.goal / v, 0, 1);
  }
  return clamp(v / a.goal, 0, 1);
}

export function isUnlocked(a, b = loadLedger()) {
  return Boolean(b.unlocked[a.id]);
}

export function unlockedCount(b = loadLedger()) {
  return ACHIEVEMENTS.filter(a => b.unlocked[a.id]).length;
}

// The next three lanterns closest to lighting — shown on the map strip
// and at the top of the panel so there is always a near goal in sight.
export function nextAchievements(limit = 3) {
  const b = loadLedger();
  return ACHIEVEMENTS
    .filter(a => !b.unlocked[a.id])
    .map(a => ({ a, p: achievementProgress(a, b) }))
    .sort((x, y) => y.p - x.p)
    .slice(0, limit);
}

// ---------------------------------------------------------------------------
// Toasts. Unlocking queues a card that slides in at the top-right of the
// stage, lingers, then slides away. Several unlocks at once stack in a
// queue and play one after another so none is ever lost off-screen.
// ---------------------------------------------------------------------------
const toastQueue = [];
let toastShownAt = -10;
const TOAST_LIFE = 4.2; // seconds on stage, including slide in/out

function queueToast(achievement) {
  toastQueue.push(achievement);
  if (toastQueue.length === 1) toastShownAt = game.now;
}

function checkUnlocks() {
  const b = loadLedger();
  const fresh = [];
  for (const a of ACHIEVEMENTS) {
    if (b.unlocked[a.id]) continue;
    const v = a.value(b);
    const done = a.lower ? (v > 0 && v <= a.goal) : v >= a.goal;
    if (done) {
      b.unlocked[a.id] = todayKey();
      fresh.push(a);
      queueToast(a);
    }
  }
  if (fresh.length) saveLedger();
  return fresh;
}

// ---------------------------------------------------------------------------
// Event hooks. main.js calls these beside the existing juice/sound hooks;
// each one updates the book, checks for unlocks and persists.
// ---------------------------------------------------------------------------
export function ledgerSceneStarted() {
  const b = loadLedger();
  b.scenesStarted += 1;
  b.sceneFinds = 0;
  b.sceneWrongs = 0;
  b.sceneHints = 0;
  b.sceneStartedAt = game.now;
  checkUnlocks();
  saveLedger();
}

export function ledgerFind(diff, gained) {
  const b = loadLedger();
  b.finds += 1;
  b.guesses += 1;
  b.sceneFinds += 1;
  b.totalScore += gained || 0;
  b.streak += 1;
  b.bestStreak = Math.max(b.bestStreak, b.streak);
  b.bestCombo = Math.max(b.bestCombo, game.combo);
  if (diff && diff.kind) b.kinds[diff.kind] = (b.kinds[diff.kind] || 0) + 1;
  checkUnlocks();
  saveLedger();
}

export function ledgerWrong() {
  const b = loadLedger();
  b.wrongs += 1;
  b.guesses += 1;
  b.sceneWrongs += 1;
  b.streak = 0;
  saveLedger();
}

export function ledgerHint() {
  const b = loadLedger();
  b.hints += 1;
  b.sceneHints += 1;
  saveLedger();
}

// Called when a scene ends either way. `seconds` is the wall time the
// scene took; the caller measures it from the clock it already owns.
export function ledgerSceneEnded(won, seconds) {
  const b = loadLedger();
  if (won) {
    b.clears += 1;
    if (b.sceneWrongs === 0) b.perfectClears += 1;
    if (b.sceneHints === 0) b.noHintClears += 1;
    if (game.difficulty >= 2) b.eagleClears += 1;
    if (game.difficulty >= 3) b.masterClears += 1;
    if (game.mode === 'daily') b.dailyClears += 1;
    if (game.mode === 'rush') b.rushClears += 1;
    if (game.mode === 'endless') b.endlessClears += 1;
    b.bestChain = Math.max(b.bestChain, game.chain);
    if (seconds > 0 && (b.fastestClear === 0 || seconds < b.fastestClear))
      b.fastestClear = Math.round(seconds * 10) / 10;
  } else {
    b.fails += 1;
    b.streak = 0;
  }
  checkUnlocks();
  saveLedger();
}

// ---------------------------------------------------------------------------
// Panel. A full-stage overlay: header with the lit count, then a grid of
// medal cards (6 across). Locked cards show a progress bar toward the
// goal; lit cards show the date they were earned.
// ---------------------------------------------------------------------------
let panelOpen = false;
export const ledgerPanelOpen = () => panelOpen;
export function toggleLedgerPanel(force) {
  panelOpen = typeof force === 'boolean' ? force : !panelOpen;
  return panelOpen;
}

function drawMedal(ctx, x, y, r, achievement, lit) {
  const tier = TIERS[achievement.tier];
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fillStyle = lit ? tier.color : 'rgba(255,248,236,0.10)';
  ctx.fill();
  ctx.strokeStyle = lit ? tier.ring : 'rgba(255,248,236,0.35)';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, y, r - 5, 0, TAU);
  ctx.strokeStyle = lit ? 'rgba(255,255,255,0.55)' : 'rgba(255,248,236,0.18)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.globalAlpha = lit ? 1 : 0.4;
  text(ctx, achievement.icon, x, y + 1, r * 0.95, '#fff8ec');
  ctx.restore();
}

function drawProgressBar(ctx, x, y, w, frac, color) {
  roundPanel(ctx, x, y, w, 9, 4.5, 'rgba(255,248,236,0.14)');
  if (frac > 0)
    roundPanel(ctx, x, y, Math.max(9, w * clamp(frac, 0, 1)), 9, 4.5, color);
}

export function drawLedgerPanel(ctx) {
  if (!panelOpen) return;
  const b = loadLedger();
  const lit = unlockedCount(b);

  ctx.save();
  ctx.fillStyle = 'rgba(16,10,32,0.88)';
  ctx.fillRect(0, 0, W, H);
  roundPanel(ctx, 36, 28, W - 72, H - 56, 22, 'rgba(46,32,84,0.97)',
    'rgba(255,209,102,0.5)');

  text(ctx, '🏮 THE LANTERN LEDGER', W / 2, 66, 34, '#ffd166');
  text(ctx, `${lit} of ${ACHIEVEMENTS.length} lanterns lit · ${b.finds} finds · ${b.clears} clears · best streak ${b.bestStreak}`,
    W / 2, 96, 17, '#c9b8f0', 'center', 700);
  drawProgressBar(ctx, W / 2 - 260, 108, 520, lit / ACHIEVEMENTS.length, '#ffd166');

  const cols = 6;
  const cardW = 186, cardH = 104, gapX = 10, gapY = 10;
  const originX = (W - (cardW * cols + gapX * (cols - 1))) / 2;
  const originY = 128;

  ACHIEVEMENTS.forEach((a, i) => {
    const col = i % cols, row = (i / cols) | 0;
    const x = originX + col * (cardW + gapX);
    const y = originY + row * (cardH + gapY);
    const isLit = Boolean(b.unlocked[a.id]);
    const tier = TIERS[a.tier];

    roundPanel(ctx, x, y, cardW, cardH, 14,
      isLit ? 'rgba(84,56,143,0.95)' : 'rgba(40,30,70,0.92)',
      isLit ? tier.color : 'rgba(255,248,236,0.22)');
    drawMedal(ctx, x + 30, y + 32, 21, a, isLit);
    text(ctx, a.name, x + 58, y + 24, 14.5, isLit ? '#fff8ec' : 'rgba(255,248,236,0.75)', 'left');
    text(ctx, tier.label.toUpperCase(), x + 58, y + 42, 11, tier.color, 'left', 800);

    // Wrap the description to at most two short lines by hand: the card
    // is narrow and canvas has no text layout, so split on word bounds.
    const words = a.desc.split(' ');
    const lines = [''];
    for (const word of words) {
      const trial = lines[lines.length - 1] ? `${lines[lines.length - 1]} ${word}` : word;
      if (trial.length > 27 && lines.length < 2) lines.push(word);
      else lines[lines.length - 1] = trial;
    }
    lines.forEach((line, li) =>
      text(ctx, line, x + 12, y + 64 + li * 15, 12.5, '#c9b8f0', 'left', 700));

    if (isLit) {
      text(ctx, `✓ lit ${b.unlocked[a.id]}`, x + 12, y + cardH - 10, 12, '#b8f1cc', 'left', 800);
    } else {
      const v = a.value(b);
      const label = a.lower
        ? (v ? `best ${v}s / ${a.goal}s` : `goal ≤ ${a.goal}s`)
        : `${Math.min(v, a.goal)} / ${a.goal}`;
      drawProgressBar(ctx, x + 12, y + cardH - 20, cardW - 70,
        achievementProgress(a, b), tier.color);
      text(ctx, label, x + cardW - 10, y + cardH - 15, 11.5, '#fff8ec', 'right', 800);
    }
  });

  drawButton(ctx, W / 2 - 110, H - 62, 220, 40, 'Close Ledger (G)', 'ledger',
    { fill: '#1d7a55', size: 18 });
  ctx.restore();
}

// Toast card, drawn above everything except the ledger panel itself.
export function drawLedgerToasts(ctx) {
  if (!toastQueue.length || panelOpen) return;
  const age = game.now - toastShownAt;
  if (age > TOAST_LIFE) {
    toastQueue.shift();
    toastShownAt = game.now;
    return;
  }
  const a = toastQueue[0];
  const tier = TIERS[a.tier];
  // Slide in over 0.35s, hold, slide out over the last 0.4s.
  const slide = age < 0.35 ? age / 0.35
    : age > TOAST_LIFE - 0.4 ? Math.max(0, (TOAST_LIFE - age) / 0.4) : 1;
  const ease = 1 - Math.pow(1 - slide, 3);
  const cardW = 340, cardH = 84;
  const x = W - cardW - 24 + (1 - ease) * (cardW + 40);
  const y = 108;

  ctx.save();
  ctx.globalAlpha = ease;
  ctx.shadowColor = 'rgba(0,0,0,0.5)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 6;
  roundPanel(ctx, x, y, cardW, cardH, 16, 'rgba(46,32,84,0.97)', tier.color);
  ctx.shadowBlur = 0;
  drawMedal(ctx, x + 44, y + cardH / 2, 30, a, true);
  text(ctx, 'LANTERN LIT!', x + 88, y + 26, 15, tier.color, 'left', 900);
  text(ctx, a.name, x + 88, y + 50, 21, '#fff8ec', 'left');
  text(ctx, a.desc, x + 88, y + 70, 13.5, '#c9b8f0', 'left', 700);
  if (toastQueue.length > 1)
    text(ctx, `+${toastQueue.length - 1} more`, x + cardW - 14, y + 20, 13, '#ffd166', 'right', 800);
  ctx.restore();
}

// Small entry button row drawn over the bottom-right of the map, plus the
// "next lantern" teaser so the goal is visible before opening the panel.
export function drawLedgerMapButton(ctx) {
  if (game.screen !== 'map' || panelOpen) return;
  const next = nextAchievements(1)[0];
  if (next) {
    const label = `Next lantern: ${next.a.icon} ${next.a.name} (${Math.round(next.p * 100)}%)`;
    text(ctx, label, W - 40, BOTTOM_Y - 14, 15, 'rgba(255,209,102,0.9)', 'right', 800);
  }
  drawButton(ctx, 940, BOTTOM_Y + 11, 150, 38, `🏮 Ledger ${unlockedCount()}/${ACHIEVEMENTS.length}`,
    'ledger', { fill: '#8a5a12', size: 17 });
}

// Every kind the ledger has seen, for the stats module to chart.
export function ledgerKindCounts() {
  const b = loadLedger();
  return KINDS.map(kind => ({ kind, label: KIND_SHORT[kind], finds: b.kinds[kind] || 0 }));
}
