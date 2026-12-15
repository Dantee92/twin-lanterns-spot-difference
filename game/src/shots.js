// shots.js — deterministic screenshot setups (?shot=cover|map|hard|win)
// plus a scripted self-test (?selftest=1) that plays the real game logic
// and reports pass/fail into the page. Both drive genuine game state;
// nothing here draws a fake picture.

import {
  game, startLevel, startMode, guess, useHint, remaining, updateClock,
  saveProgress, BADGES,
} from './state.js';
import { SCENES, TOTAL_DIFFS } from './scenes.js';
import { KINDS } from './differences.js';
import { hashSeed } from './rng.js';

function markFound(count, combo) {
  let marked = 0;
  for (const diff of game.diffs) {
    if (marked >= count) break;
    // Spread the found markers across the picture for a readable cover.
    if (marked > 0 && game.diffs.slice(0, game.diffs.indexOf(diff))
      .some(d => d.found && Math.hypot(d.x - diff.x, d.y - diff.y) < 150)) continue;
    diff.found = true;
    diff.foundAt = game.now - 2;
    marked++;
  }
  for (const diff of game.diffs) {
    if (marked >= count) break;
    if (!diff.found) { diff.found = true; diff.foundAt = game.now - 2; marked++; }
  }
  game.combo = combo;
  game.comboUntil = game.now + 6;
  game.bestCombo = Math.max(game.bestCombo, combo);
  game.score = marked * 180 + (combo - 1) * 90;
}

export function applyShot(name, seed) {
  game.seedBase = seed;
  game.now = 12.4; // a lively ambient phase, identical every capture
  if (name === 'map') {
    game.screen = 'map';
    game.unlocked = 19;
    game.stars = [3,3,2,3,2,1,2,3,2,1,2,0,3,2,2,1,3,2,0,0,0,0,0,0];
    game.totalScore = 68450;
    game.difficulty = 1;
    game.badges = ['first','combo5','nohint','perfect','daily','rush3','sharp','kinds'];
    game.stats = { finds: 164, guesses: 178, wins: 21, bestCombo: 7,
      kindsFound: [...KINDS], rushBest: 4, endlessBest: 6, dailyDone: '' };
    return true;
  }
  if (name === 'cover') {
    game.difficulty = 2; // Eagle Eye on a dense V2 scene
    game.mode = 'campaign';
    startLevel(20, hashSeed('shot:cover:' + seed)); // Spice Bazaar
    game.transitionAt = game.now - 1;
    markFound(5, 4);
    game.hearts = 3;
    game.timeLeft = 96;
    game.stats.finds = 132; game.stats.guesses = 141;
    game.message = '';
    game.messageUntil = 0;
    return true;
  }
  if (name === 'hard') {
    game.difficulty = 3; // Master
    game.mode = 'campaign';
    startLevel(23, hashSeed('shot:hard:' + seed)); // Grand Lantern Finale
    game.transitionAt = game.now - 1;
    markFound(5, 5);
    game.hearts = 2;
    game.mistakes = 1;
    game.timeLeft = 41;
    game.stats.finds = 158; game.stats.guesses = 171;
    useHint();
    game.hintUntil = game.now + 30; // hold the ring for the capture
    game.message = '';
    game.messageUntil = 0;
    return true;
  }
  if (name === 'win') {
    game.difficulty = 1;
    game.mode = 'campaign';
    game.badges = ['first','combo5','nohint','daily','rush3','sharp'];
    game.stats = { finds: 96, guesses: 104, wins: 14, bestCombo: 6,
      kindsFound: KINDS.slice(0, 9), rushBest: 3, endlessBest: 4, dailyDone: '' };
    startLevel(4, hashSeed('shot:win:' + seed)); // Koi Garden
    game.transitionAt = game.now - 1;
    game.hearts = 3;
    game.hintsUsed = 0;
    game.bestCombo = 5;
    game.timeLeft = 63;
    for (const diff of game.diffs) { diff.found = true; diff.foundAt = game.now - 2; }
    game.score = 1240;
    // Run the genuine finish path for the breakdown + stars.
    const last = game.diffs[game.diffs.length - 1];
    last.found = false;
    guess(last.x, last.y);
    if (!game.newBadges.length) {
      const b = BADGES.find(x => x.id === 'perfect');
      if (!game.badges.includes('perfect')) game.badges.push('perfect');
      game.newBadges = [b];
    }
    return true;
  }
  return false;
}

// Plays the real logic headlessly and returns a list of [name, passed].
export function runSelfTest() {
  const results = [];
  const check = (name, ok) => results.push([name, !!ok]);

  game.difficulty = 1;
  startLevel(0, hashSeed('selftest'));
  check('level starts in play', game.screen === 'play');
  check('differences dealt', game.diffs.length >= 4);
  const before = remaining();
  const first = game.diffs[0];
  const foundRes = guess(first.x, first.y);
  check('correct click finds', foundRes && foundRes.result === 'found');
  check('counter decrements', remaining() === before - 1);
  const again = guess(first.x, first.y);
  check('re-click is already-found', again === 'already');

  const heartsBefore = game.hearts;
  // A point far from every difference.
  let wrongPoint = null;
  outer: for (let x = 30; x < 580; x += 18) {
    for (let y = 30; y < 520; y += 18) {
      if (game.diffs.every(d => Math.hypot(d.x - x, d.y - y) > d.radius + 26)) {
        wrongPoint = { x, y }; break outer;
      }
    }
  }
  const wrongRes = guess(wrongPoint.x, wrongPoint.y);
  check('wrong click penalised', wrongRes.result === 'wrong' && game.hearts === heartsBefore - 1);

  const hintsBefore = game.hints;
  const hint = useHint();
  check('hint rings a difference', !!hint && game.hints === hintsBefore - 1 && !hint.found);

  // Timer expiry ends the game.
  game.timeLeft = 0.01;
  updateClock(0.05);
  check('timer expiry is game over', game.screen === 'over');

  // Restart, then find everything for the win screen.
  startLevel(0, hashSeed('selftest-2'));
  for (const diff of [...game.diffs]) {
    if (!diff.found) guess(diff.x, diff.y);
  }
  check('finding all wins', game.screen === 'win' || game.screen === 'campaign');
  check('win breakdown exists', !!game.winBreakdown && game.winBreakdown.total > 0);
  check('stars awarded', game.stars[0] >= 1);
  check('next level unlocked', game.unlocked >= 2);

  startLevel(1, hashSeed('selftest-3'));
  check('next level loads', game.screen === 'play' && game.level === 1);

  // Hearts running out ends the game.
  game.hearts = 1;
  let wp = null;
  outer2: for (let x = 30; x < 580; x += 18) {
    for (let y = 30; y < 520; y += 18) {
      if (game.diffs.every(d => Math.hypot(d.x - x, d.y - y) > d.radius + 26)) {
        wp = { x, y }; break outer2;
      }
    }
  }
  guess(wp.x, wp.y);
  check('losing last heart is game over', game.screen === 'over');

  check('24 scenes', SCENES.length === 24);
  check('total forgeries counted', TOTAL_DIFFS > 180);
  check('11 forgery kinds', KINDS.length === 11);

  // Daily mode is seeded by date and playable.
  startMode('daily');
  check('daily starts', game.screen === 'play' && game.mode === 'daily' && !!game.dailyKey);
  const dailyLevel = game.level;
  startMode('daily');
  check('daily deterministic', game.level === dailyLevel);

  // Rush: 90s clock, a find buys +4s, clearing chains to a new scene.
  startMode('rush');
  check('rush 90s clock', game.timeLeft === 90);
  const rushDiff = game.diffs[0];
  const rushBefore = game.timeLeft;
  guess(rushDiff.x, rushDiff.y);
  check('rush find adds time', game.timeLeft >= rushBefore + 4);
  for (const d of [...game.diffs]) if (!d.found) guess(d.x, d.y);
  check('rush chains scenes', game.screen === 'play' && game.chain === 1 && game.round === 2);

  // Endless: clearing advances the round and carries the score.
  startMode('endless');
  const endlessScore0 = game.score;
  for (const d of [...game.diffs]) if (!d.found) guess(d.x, d.y);
  check('endless advances round', game.screen === 'play' && game.round === 2);
  check('endless carries score', game.score > endlessScore0);
  check('badges unlock', game.badges.length >= 1);
  game.mode = 'campaign';

  saveProgress();
  return results;
}
