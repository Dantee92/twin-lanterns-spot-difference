// state.js — the campaign and the hunt: which scene, how many differences
// remain, the clock, hearts, combo, hints and score. Pure game logic; the
// renderers and input handlers read and poke this one object.

import { SCENES, buildProps } from './scenes.js';
import { makeDifferences } from './differences.js';
import { hashSeed } from './rng.js';

export const DIFFICULTIES = [
  { name: 'Gentle', diffDelta: -1, timeMul: 1.35, hints: 5, scoreMul: 1 },
  { name: 'Keen', diffDelta: 0, timeMul: 1, hints: 3, scoreMul: 1.5 },
  { name: 'Eagle Eye', diffDelta: 2, timeMul: 0.78, hints: 2, scoreMul: 2.2 },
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
  stars: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  unlocked: 1,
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
    if (Array.isArray(data.stars) && data.stars.length === 12) game.stars = data.stars;
    if (typeof data.unlocked === 'number') game.unlocked = Math.min(12, Math.max(1, data.unlocked));
    if (typeof data.totalScore === 'number') game.totalScore = data.totalScore;
    if (typeof data.difficulty === 'number') game.difficulty = Math.min(2, Math.max(0, data.difficulty));
  } catch { /* private mode etc. — play without saving */ }
}

export function saveProgress() {
  try {
    localStorage.setItem('twin-lanterns-progress', JSON.stringify({
      stars: game.stars, unlocked: game.unlocked,
      totalScore: game.totalScore, difficulty: game.difficulty,
    }));
  } catch { /* ignore */ }
}

export const remaining = () => game.diffs.filter(d => !d.found).length;
export const foundCount = () => game.diffs.filter(d => d.found).length;

export function startLevel(level, seedOverride = null) {
  const scene = SCENES[level];
  const diff = DIFFICULTIES[game.difficulty];
  const seed = seedOverride ?? hashSeed(`level:${level}:${game.seedBase}:${Date.now() >> 12}`);
  game.level = level;
  game.scene = scene;
  game.leftProps = buildProps(scene, seed);
  const count = Math.max(4, Math.min(12, scene.diffs + diff.diffDelta));
  const made = makeDifferences(game.leftProps, count, seed ^ 0xbeef);
  game.rightProps = made.rightProps;
  game.diffs = made.diffs;
  game.timeTotal = Math.round(scene.time * diff.timeMul);
  game.timeLeft = game.timeTotal;
  game.hearts = 3;
  game.hints = diff.hints;
  game.hintsUsed = 0;
  game.hintDiff = null;
  game.score = 0;
  game.combo = 0;
  game.comboUntil = 0;
  game.bestCombo = 0;
  game.mistakes = 0;
  game.paused = false;
  game.help = false;
  game.lastTickSecond = -1;
  game.winBreakdown = null;
  game.screen = 'play';
  say(`${scene.name} — find ${game.diffs.length} differences!`, 2.6);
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
    if (remaining() === 0) finishLevel(true);
    return { result: 'found', diff: nearest, gained };
  }
  game.hearts -= 1;
  game.mistakes += 1;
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
    game.stars[game.level] = Math.max(game.stars[game.level], stars);
    game.unlocked = Math.max(game.unlocked, Math.min(12, game.level + 2));
    game.totalScore += total;
    saveProgress();
    game.screen = game.level === 11 && game.stars.every(s => s > 0) ? 'campaign' : 'win';
  } else {
    game.winBreakdown = { reason, found: foundCount(), total: game.diffs.length };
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
