// state.js — the campaign and the hunt: which scene, how many differences
// remain, the clock, hearts, combo, hints and score. V2 adds four modes
// (Campaign / Daily / Endless / 90s Rush), a fourth difficulty (Master),
// lifetime statistics and twelve achievement badges. Pure game logic; the
// renderers and input handlers read and poke this one object.

import { SCENES, buildProps } from './scenes.js';
import { makeDifferences, KINDS } from './differences.js';
import { hashSeed } from './rng.js';

export const DIFFICULTIES = [
  { name: 'Gentle', tag: 'relaxed', diffDelta: -1, timeMul: 1.35, hints: 5, scoreMul: 1 },
  { name: 'Keen', tag: 'classic', diffDelta: 0, timeMul: 1, hints: 3, scoreMul: 1.5 },
  { name: 'Eagle Eye', tag: 'brutal', diffDelta: 2, timeMul: 0.78, hints: 2, scoreMul: 2.2 },
  { name: 'Master', tag: 'insane', diffDelta: 4, timeMul: 0.62, hints: 1, scoreMul: 3.2 },
];

export const MODES = [
  { id: 'campaign', name: 'Campaign', blurb: '24 scenes · 72★' },
  { id: 'daily', name: 'Daily Lantern', blurb: 'seeded daily case' },
  { id: 'endless', name: 'Endless', blurb: 'chain the rounds' },
  { id: 'rush', name: '90s Rush', blurb: 'find +4s · clear +12s' },
];
export const modeName = () => (MODES.find(m => m.id === game.mode) || MODES[0]).name;

// Twelve badges; `test` reads lifetime stats + the just-finished context.
export const BADGES = [
  { id: 'first', icon: '🏮', name: 'First Lantern', desc: 'Find 1 difference', test: s => s.finds >= 1 },
  { id: 'combo5', icon: '🔥', name: 'Combo Flame', desc: 'Reach combo x5', test: s => s.bestCombo >= 5 },
  { id: 'combo8', icon: '🌋', name: 'Inferno', desc: 'Reach combo x8', test: s => s.bestCombo >= 8 },
  { id: 'nohint', icon: '👁', name: 'Unaided Eye', desc: 'Clear with no hints', test: (s, c) => c.won && c.hintsUsed === 0 },
  { id: 'perfect', icon: '💎', name: 'Flawless', desc: 'Clear, no mistakes', test: (s, c) => c.won && c.mistakes === 0 },
  { id: 'master', icon: '🦅', name: 'Master Hunter', desc: 'Clear on Master', test: (s, c) => c.won && c.difficulty === 3 },
  { id: 'daily', icon: '📅', name: 'Daily Lantern', desc: 'Clear the Daily', test: (s, c) => c.won && c.mode === 'daily' },
  { id: 'rush3', icon: '⏱', name: 'Rush Chain', desc: 'Chain 3 Rush scenes', test: s => s.rushBest >= 3 },
  { id: 'endless5', icon: '♾', name: 'Endless Five', desc: 'Reach Endless round 5', test: s => s.endlessBest >= 5 },
  { id: 'sharp', icon: '🎯', name: 'Sharpshooter', desc: '90% accuracy (20+ guesses)', test: s => s.guesses >= 20 && s.finds / s.guesses >= 0.9 },
  { id: 'kinds', icon: '🕵', name: 'Kind Hunter', desc: 'Find all 11 forgery kinds', test: s => s.kindsFound.length >= KINDS.length },
  { id: 'marathon', icon: '🏆', name: 'Marathon', desc: 'Find 100 differences', test: s => s.finds >= 100 },
];

export const game = {
  screen: 'map', // map | play | win | over | campaign
  difficulty: 1,
  level: 0,
  scene: SCENES[0],
  leftProps: [],
  rightProps: [],
  diffs: [],
  timeLeft: 0,
  timeTotal: 1,
  hearts: 3,
  hints: 3,
  hintsUsed: 0,
  hintDiff: null, // diff currently ringed by a hint
  hintUntil: 0,
  score: 0,
  combo: 0,
  comboUntil: 0,
  bestCombo: 0,
  mistakes: 0,
  paused: false,
  help: false,
  message: '',
  messageUntil: 0,
  now: 0,
  lastTickSecond: -1,
  stars: new Array(SCENES.length).fill(0),
  unlocked: 1,
  mode: 'campaign',
  round: 1, // endless / rush chain counter
  chain: 0, // scenes cleared in the current rush/endless run
  dailyKey: '',
  transitionAt: -10,
  stats: {
    finds: 0, guesses: 0, wins: 0, bestCombo: 0, kindsFound: [],
    rushBest: 0, endlessBest: 0, dailyDone: '',
  },
  badges: [], // unlocked badge ids
  newBadges: [], // unlocked by the latest find/finish, for the win screen
  totalScore: 0,
  winBreakdown: null,
  seedBase: 1,
  cursor: { x: 300, y: 270, panel: 0, active: false },
  hover: null,
};

export function loadProgress() {
  try {
    const raw = localStorage.getItem('twin-lanterns-progress');
    if (!raw) return;
    const data = JSON.parse(raw);
    if (Array.isArray(data.stars)) // migrate V1's 12 stars into the 24 grid
      data.stars.slice(0, SCENES.length).forEach((v, i) => { game.stars[i] = v | 0; });
    if (typeof data.unlocked === 'number')
      game.unlocked = Math.min(SCENES.length, Math.max(1, data.unlocked));
    if (typeof data.totalScore === 'number') game.totalScore = data.totalScore;
    if (typeof data.difficulty === 'number')
      game.difficulty = Math.min(DIFFICULTIES.length - 1, Math.max(0, data.difficulty));
    if (data.stats && typeof data.stats === 'object')
      game.stats = { ...game.stats, ...data.stats };
    if (Array.isArray(data.badges)) game.badges = data.badges.filter(
      id => BADGES.some(b => b.id === id));
  } catch { /* private mode etc. — play without saving */ }
}

export function saveProgress() {
  try {
    localStorage.setItem('twin-lanterns-progress', JSON.stringify({
      stars: game.stars, unlocked: game.unlocked,
      totalScore: game.totalScore, difficulty: game.difficulty,
      stats: game.stats, badges: game.badges,
    }));
  } catch { /* ignore */ }
}

export const remaining = () => game.diffs.filter(d => !d.found).length;
export const foundCount = () => game.diffs.filter(d => d.found).length;
export const accuracy = () => game.stats.guesses
  ? Math.round(100 * game.stats.finds / game.stats.guesses) : 100;

// Unlock any badges the latest context earns; returns the new ones.
export function checkBadges(ctx = {}) {
  const context = {
    won: false, mode: game.mode, difficulty: game.difficulty,
    hintsUsed: game.hintsUsed, mistakes: game.mistakes, ...ctx,
  };
  const fresh = [];
  for (const badge of BADGES) {
    if (game.badges.includes(badge.id)) continue;
    if (badge.test(game.stats, context)) {
      game.badges.push(badge.id);
      fresh.push(badge);
    }
  }
  if (fresh.length) {
    game.newBadges = [...game.newBadges, ...fresh];
    saveProgress();
  }
  return fresh;
}

export function startLevel(level, seedOverride = null, opts = {}) {
  const scene = SCENES[level];
  const diff = DIFFICULTIES[game.difficulty];
  const seed = seedOverride ?? hashSeed(`level:${level}:${game.seedBase}:${Date.now() >> 12}`);
  game.level = level;
  game.scene = scene;
  game.leftProps = buildProps(scene, seed);
  const extra = game.mode === 'daily' ? 1 : 0;
  const count = Math.max(4, Math.min(12, scene.diffs + diff.diffDelta + extra));
  const made = makeDifferences(game.leftProps, count, seed ^ 0xbeef);
  game.rightProps = made.rightProps;
  game.diffs = made.diffs;
  if (opts.keepTime != null) {
    game.timeTotal = Math.max(game.timeTotal, opts.keepTime);
    game.timeLeft = opts.keepTime;
  } else if (game.mode === 'rush' && game.round === 1 && !opts.keepScore) {
    game.timeTotal = 90;
    game.timeLeft = 90;
  } else {
    game.timeTotal = Math.round(scene.time * diff.timeMul);
    game.timeLeft = game.timeTotal;
  }
  game.hearts = opts.keepHearts ?? 3;
  game.hints = diff.hints;
  game.hintsUsed = 0;
  game.hintDiff = null;
  if (!opts.keepScore) game.score = 0;
  game.combo = 0;
  game.comboUntil = 0;
  if (!opts.keepScore) game.bestCombo = 0;
  game.mistakes = 0;
  game.paused = false;
  game.help = false;
  game.lastTickSecond = -1;
  game.winBreakdown = null;
  game.transitionAt = game.now;
  game.screen = 'play';
  const prefix = game.mode === 'campaign' ? scene.name
    : `${modeName()}${game.mode === 'daily' ? ' ' + game.dailyKey : ' · round ' + game.round} — ${scene.name}`;
  say(`${prefix} — find ${game.diffs.length} differences!`, 2.6);
}

// Enter one of the four modes from the map.
export function startMode(mode) {
  game.mode = mode;
  game.round = 1;
  game.chain = 0;
  game.newBadges = [];
  if (mode === 'daily') {
    const d = new Date();
    game.dailyKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const seed = hashSeed('daily:' + game.dailyKey);
    startLevel(seed % SCENES.length, seed);
  } else if (mode === 'endless' || mode === 'rush') {
    const seed = hashSeed(`${mode}:${game.seedBase}:${Date.now() >> 10}`);
    startLevel(seed % SCENES.length, seed);
  }
}

function nextChainScene() {
  let level = hashSeed(`chain:${game.mode}:${game.round}:${Date.now() >> 10}`) % SCENES.length;
  if (level === game.level) level = (level + 7) % SCENES.length;
  return level;
}

export function say(text, seconds = 2) {
  game.message = text;
  game.messageUntil = game.now + seconds;
}

// A guess in panel coordinates. Returns 'found' | 'wrong' | 'already' | null.
export function guess(px, py) {
  if (game.screen !== 'play' || game.paused || game.help) return null;
  let nearest = null;
  let nearestDist = Infinity;
  for (const d of game.diffs) {
    const dist = Math.hypot(d.x - px, d.y - py);
    if (dist < nearestDist) { nearestDist = dist; nearest = d; }
  }
  if (nearest && nearestDist <= nearest.radius) {
    if (nearest.found) return 'already';
    nearest.found = true;
    nearest.foundAt = game.now;
    if (game.hintDiff === nearest) game.hintDiff = null;
    game.combo = game.now <= game.comboUntil ? game.combo + 1 : 1;
    game.comboUntil = game.now + 7;
    game.bestCombo = Math.max(game.bestCombo, game.combo);
    const gained = Math.round((100 + (game.combo - 1) * 40) * DIFFICULTIES[game.difficulty].scoreMul);
    game.score += gained;
    game.stats.finds += 1;
    game.stats.guesses += 1;
    game.stats.bestCombo = Math.max(game.stats.bestCombo, game.combo);
    if (!game.stats.kindsFound.includes(nearest.kind))
      game.stats.kindsFound.push(nearest.kind);
    if (game.mode === 'rush') game.timeLeft += 4; // every find buys time
    checkBadges();
    if (remaining() === 0) finishLevel(true);
    return { result: 'found', diff: nearest, gained };
  }
  game.hearts -= 1;
  game.mistakes += 1;
  game.stats.guesses += 1;
  game.combo = 0;
  game.timeLeft = Math.max(0, game.timeLeft - 5);
  if (game.hearts <= 0) finishLevel(false, 'Out of hearts!');
  else if (game.timeLeft <= 0) finishLevel(false, 'Out of time!');
  return { result: 'wrong' };
}

export function useHint() {
  if (game.screen !== 'play' || game.paused) return null;
  if (game.hints <= 0) { say('No hints left — trust your eyes!', 2); return null; }
  const unfound = game.diffs.filter(d => !d.found);
  if (!unfound.length) return null;
  game.hints -= 1;
  game.hintsUsed += 1;
  game.score = Math.max(0, game.score - 50);
  game.hintDiff = unfound[(Math.random() * unfound.length) | 0];
  game.hintUntil = game.now + 1.6;
  return game.hintDiff;
}

export function finishLevel(won, reason = '') {
  if (won) {
    const timeBonus = Math.round(game.timeLeft) * 10;
    const heartBonus = game.hearts * 150;
    const noHintBonus = game.hintsUsed === 0 ? 300 : 0;
    const total = game.score + timeBonus + heartBonus + noHintBonus;
    let stars = 1;
    if (game.hearts >= 2 && game.mistakes <= 2) stars = 2;
    if (game.hearts === 3 && game.hintsUsed === 0) stars = 3;
    game.winBreakdown = {
      finds: game.score, timeBonus, heartBonus, noHintBonus, total, stars,
      timeLeft: Math.ceil(game.timeLeft),
    };
    game.score = total;
    game.stats.wins += 1;
    if (game.mode === 'campaign') {
      game.stars[game.level] = Math.max(game.stars[game.level], stars);
      game.unlocked = Math.max(game.unlocked, Math.min(SCENES.length, game.level + 2));
    }
    if (game.mode === 'daily') game.stats.dailyDone = game.dailyKey;
    game.totalScore += total;
    checkBadges({ won: true });
    saveProgress();
    // Endless / Rush chain straight into the next scene, score carried.
    if (game.mode === 'endless' || game.mode === 'rush') {
      game.chain += 1;
      game.round += 1;
      if (game.mode === 'endless')
        game.stats.endlessBest = Math.max(game.stats.endlessBest, game.round);
      else
        game.stats.rushBest = Math.max(game.stats.rushBest, game.chain);
      checkBadges({ won: true });
      const keepTime = game.mode === 'rush' ? game.timeLeft + 12 : null;
      const keepHearts = game.mode === 'rush' ? Math.min(3, game.hearts + 1) : 3;
      startLevel(nextChainScene(), null,
        { keepScore: true, keepTime, keepHearts });
      say(game.mode === 'rush'
        ? `Scene cleared! +12s — Rush chain x${game.chain}`
        : `Scene cleared! Endless round ${game.round}`, 3);
      return;
    }
    game.screen = game.mode === 'campaign'
      && game.level === SCENES.length - 1 && game.stars.every(s => s > 0)
      ? 'campaign' : 'win';
  } else {
    if (game.mode === 'rush')
      game.stats.rushBest = Math.max(game.stats.rushBest, game.chain);
    if (game.mode === 'endless')
      game.stats.endlessBest = Math.max(game.stats.endlessBest, game.round);
    saveProgress();
    game.winBreakdown = {
      reason, found: foundCount(), total: game.diffs.length,
      chain: game.chain, round: game.round,
    };
    game.screen = 'over';
  }
}

export function updateClock(dt) {
  if (game.screen !== 'play' || game.paused || game.help) return false;
  game.timeLeft -= dt;
  if (game.combo > 0 && game.now > game.comboUntil) game.combo = 0;
  if (game.hintDiff && game.now > game.hintUntil) game.hintDiff = null;
  if (game.timeLeft <= 0) {
    game.timeLeft = 0;
    finishLevel(false, 'Out of time!');
    return true;
  }
  return false;
}

export const totalStars = () => game.stars.reduce((a, b) => a + b, 0);
