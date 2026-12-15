// main.js — Twin Lanterns boot and heartbeat: canvas sizing, the frame
// loop, action dispatch (buttons and keys), guess feedback with juice and
// sound, and the ?shot= / ?selftest= / ?seed= entry points.

import { game, startLevel, startMode, guess, useHint, remaining, loadProgress, saveProgress, updateClock } from './state.js';
import { SCENES } from './scenes.js';
import { render } from './render.js';
import { attachInput } from './input.js';
import { ensureAudio, setMuted, isMuted, sfx } from './audio.js';
import {
  loadSeasons, seasonFind, seasonSceneEnded, toggleSeasonsPanel,
} from './seasons.js';
import {
  ensureSoundtrack, soundtrackSetWorld, updateSoundtrack, soundtrackStinger,
} from './soundtrack.js';
import { burst, floater, wrongRipple, findFlash, updateJuice } from './juice.js';
import { applyShot, runSelfTest } from './shots.js';
import { KIND_LABEL } from './differences.js';
import { W, H, PANEL_X, PANEL_Y } from './layout.js';
import {
  loadLedger, ledgerSceneStarted, ledgerFind, ledgerWrong, ledgerHint,
  ledgerSceneEnded, toggleLedgerPanel,
} from './achievements.js';
import {
  loadAlmanac, almanacSceneStarted, almanacFind, almanacSceneEnded,
  toggleAlmanacPanel,
} from './stats.js';
import {
  maybeAutoOpenTutorial, openTutorial, tutorialNext, tutorialBack,
  tutorialSkip, tutorialOpen,
} from './tutorial.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = W;
canvas.height = H;

function fitCanvas() {
  const scale = Math.min(window.innerWidth / W, window.innerHeight / H);
  canvas.style.width = `${Math.floor(W * scale)}px`;
  canvas.style.height = `${Math.floor(H * scale)}px`;
  canvas.style.left = `${Math.floor((window.innerWidth - W * scale) / 2)}px`;
  canvas.style.top = `${Math.floor((window.innerHeight - H * scale) / 2)}px`;
  canvas.style.position = 'fixed';
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

const params = new URLSearchParams(location.search);
const seedParam = Number(params.get('seed')) || 1;
game.seedBase = seedParam;
loadProgress();
loadLedger();
loadAlmanac();
loadSeasons();

// Scene bookkeeping for the Ledger/Almanac: remember when the current
// scene began and what screen we were on, so ends are recorded once.
let sceneBeganAt = 0;
let prevScreen = game.screen;
function noteSceneStarted() {
  sceneBeganAt = game.now;
  ledgerSceneStarted();
  almanacSceneStarted();
  if (game.scene && game.scene.world) soundtrackSetWorld(game.scene.world);
}
function noteSceneEnded(won) {
  const seconds = Math.max(0, game.now - sceneBeganAt);
  ledgerSceneEnded(won, seconds);
  almanacSceneEnded(won, seconds);
  seasonSceneEnded(won, seconds);
  if (won) soundtrackStinger('win');
}

function announce(text) {
  const el = document.getElementById('status');
  if (el) el.textContent = text;
}

function celebrateWin() {
  sfx.win();
  for (let i = 0; i < 5; i++) {
    setTimeout(() => burst(240 + i * 200, 240 + (i % 2) * 130, 34, 1.25), i * 140);
  }
  announce('Scene cleared!');
}

function onGuess(panel, x, y) {
  ensureAudio();
  ensureSoundtrack();
  const result = guess(x, y);
  if (!result || result === 'already') return;
  const stageX = PANEL_X[panel] + x;
  const stageY = PANEL_Y + y;
  if (result.result === 'found') {
    const d = result.diff;
    ledgerFind(d, result.gained);
    almanacFind(d);
    seasonFind(d, result.gained);
    sfx.find(game.combo);
    soundtrackStinger('find');
    findFlash(stageX, stageY);
    for (let i = 0; i < 2; i++) burst(PANEL_X[i] + d.x, PANEL_Y + d.y, 24, 1);
    floater(stageX, stageY - 56, `+${result.gained}`, '#ffd166', 32);
    if (game.combo >= 2)
      floater(stageX, stageY - 96, `COMBO x${game.combo}`, '#ff8fab', 26);
    floater(PANEL_X[panel ? 0 : 1] + d.x, PANEL_Y + d.y - 56,
      KIND_LABEL[d.kind] || 'Found it!', '#b8f1cc', 23);
    announce(`Found one. ${remaining()} left.`);
    if (game.screen === 'win' || game.screen === 'campaign' || game.chain > 0 && remaining() === game.diffs.length) celebrateWin();
  } else if (result.result === 'wrong') {
    ledgerWrong();
    sfx.wrong();
    soundtrackStinger('wrong');
    wrongRipple(stageX, stageY);
    floater(stageX, stageY - 48, '-5s', '#ff8fab', 27);
    announce(`Wrong. ${game.hearts} hearts left.`);
    if (game.screen === 'over') sfx.lose();
  }
}

function dispatch(action, data) {
  ensureAudio();
  ensureSoundtrack();
  switch (action) {
    case 'level':
      sfx.click();
      game.mode = 'campaign';
      game.round = 1;
      game.chain = 0;
      game.newBadges = [];
      startLevel(data);
      noteSceneStarted();
      break;
    case 'mode':
      sfx.click();
      if (data === 'campaign') {
        game.mode = 'campaign';
        game.screen = 'map';
      } else { startMode(data); noteSceneStarted(); }
      break;
    case 'difficulty':
      game.difficulty = data;
      saveProgress();
      sfx.click();
      break;
    case 'hint': {
      const hint = useHint();
      if (hint) {
        ledgerHint();
        sfx.hint();
        announce('Hint: look inside the golden ring.');
      }
      break;
    }
    case 'pause':
      if (game.screen === 'play') { game.paused = !game.paused; sfx.click(); }
      break;
    case 'restart':
      if (game.screen !== 'map') {
        sfx.click();
        if (game.mode === 'campaign') startLevel(game.level);
        else startMode(game.mode);
        noteSceneStarted();
      }
      break;
    case 'next':
      game.mode = 'campaign';
      startLevel(Math.min(SCENES.length - 1, game.level + 1));
      noteSceneStarted();
      sfx.click();
      break;
    case 'map':
      game.screen = 'map';
      game.paused = false;
      game.help = false;
      sfx.click();
      break;
    case 'mute':
      setMuted(!isMuted());
      break;
    case 'help':
      game.help = !game.help;
      sfx.click();
      break;
    case 'ledger':
      toggleLedgerPanel();
      sfx.click();
      break;
    case 'almanac':
      toggleAlmanacPanel();
      sfx.click();
      break;
    case 'tutorial':
      openTutorial(true);
      sfx.click();
      break;
    case 'seasons':
      toggleSeasonsPanel();
      sfx.click();
      break;
    case 'tutorial-next':
      tutorialNext();
      sfx.click();
      break;
    case 'tutorial-back':
      tutorialBack();
      sfx.click();
      break;
    case 'tutorial-skip':
      tutorialSkip();
      sfx.click();
      break;
    case 'back':
      if (tutorialOpen()) { tutorialSkip(); break; }
      if (game.help) game.help = false;
      else if (game.paused) game.paused = false;
      else if (game.screen === 'play') game.screen = 'map';
      break;
    default:
      break;
  }
}

attachInput(canvas, dispatch, onGuess);

// Screenshot and self-test modes freeze the clock at a chosen instant so
// captures are deterministic; normal play runs on wall time.
const shotName = params.get('shot');
const shotMode = shotName ? applyShot(shotName, seedParam) : false;
if (!shotMode && !params.get('selftest')) maybeAutoOpenTutorial();

if (params.get('selftest')) {
  const results = runSelfTest();
  const passed = results.filter(([, ok]) => ok).length;
  document.title = `SELFTEST ${passed}/${results.length}`;
  const el = document.getElementById('status');
  if (el) {
    el.textContent = results.map(([name, ok]) => `${ok ? 'PASS' : 'FAIL'} ${name}`).join(' | ');
  }
  window.__selftest = results;
}

window.__game = game;
window.__dispatch = dispatch;
window.__guess = onGuess;

let last = performance.now();
function frame(nowMs) {
  const dt = Math.min(0.05, (nowMs - last) / 1000);
  last = nowMs;
  if (!shotMode) {
    game.now += dt;
    const wasPlay = game.screen === 'play' && !game.paused && !game.help;
    if (wasPlay) {
      const second = Math.ceil(game.timeLeft);
      if (second <= 10 && second >= 1 && second !== game.lastTickSecond) {
        game.lastTickSecond = second;
        sfx.tick();
      }
    }
    const expired = updateClock(dt);
    if (expired && game.screen === 'over') sfx.lose();
    // Record scene ends once, however they happened (clear, hearts, clock).
    if (prevScreen === 'play' && game.screen !== 'play')
      noteSceneEnded(game.screen === 'win' || game.screen === 'campaign');
    prevScreen = game.screen;
    updateJuice(dt);
    // Adaptive score: heat rises with the combo and as the clock thins.
    const heat = game.screen === 'play'
      ? Math.min(1, 0.3 + game.combo * 0.09
          + (game.timeLeft < 20 ? 0.35 : 0))
      : 0.25;
    updateSoundtrack(dt,
      (game.screen === 'play' || game.screen === 'map')
        && !game.paused && !game.help,
      heat);
  }
  render(ctx);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
