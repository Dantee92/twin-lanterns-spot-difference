// tutorial.js — the Lantern Guide: a step-by-step walkthrough for first
// time hunters. It opens by itself on a brand-new save, can be replayed
// any time from the map (key T, or the Guide button), and teaches by
// pointing at the real stage: each step spotlights the part of the HUD
// or panels it talks about with a pulsing golden ring while the rest of
// the stage dims.
//
// Steps are data, not code paths: a title, two short lines, an optional
// spotlight rectangle in stage coordinates, and an optional "try it"
// prompt. Adding a step is adding one object to STEPS.

import { game } from './state.js';
import { W, H, PANEL_X, PANEL_Y, BOTTOM_Y } from './layout.js';
import { text, roundPanel, drawButton } from './hud.js';
import { TAU, clamp } from './rng.js';

const STORE_KEY = 'twin-lanterns-guide-seen-v1';

// Stage geometry the spotlights refer to. Panels are 600x540 starting at
// PANEL_Y; the HUD band is the top 96px; the bottom bar sits at BOTTOM_Y.
const LEFT_PANEL = { x: PANEL_X[0], y: PANEL_Y, w: 600, h: 540 };
const RIGHT_PANEL = { x: PANEL_X[1], y: PANEL_Y, w: 600, h: 540 };
const COUNTER = { x: 452, y: 16, w: 308, h: 68 };
const TIMER = { x: 306, y: 14, w: 142, h: 72 };
const HEARTS = { x: 996, y: 14, w: 112, h: 72 };
const BOTTOM = { x: 16, y: BOTTOM_Y + 4, w: W - 32, h: 52 };
const HINT_BUTTON = { x: 940, y: BOTTOM_Y + 11, w: 150, h: 38 };

export const TUTORIAL_STEPS = [
  {
    icon: '🏮',
    title: 'Welcome to Twin Lanterns',
    lines: [
      'Two pictures hang side by side. They look identical —',
      'but the right-hand twin has been quietly forged.',
    ],
    spot: null,
    tryIt: 'Press Next, or tap anywhere on the card.',
  },
  {
    icon: '👀',
    title: 'Study the Original',
    lines: [
      'The left picture is the ORIGINAL. Memorise its colours,',
      'its lanterns, its little details — then compare.',
    ],
    spot: LEFT_PANEL,
    tryIt: 'Sweep your eyes left to right, top to bottom.',
  },
  {
    icon: '🪞',
    title: 'Hunt the Twin',
    lines: [
      'The right picture is the TWIN. Something changed colour,',
      'vanished, appeared, grew, shifted, flipped — or worse.',
    ],
    spot: RIGHT_PANEL,
    tryIt: 'Eleven forgery kinds hide across 24 scenes.',
  },
  {
    icon: '👆',
    title: 'Tap a Difference',
    lines: [
      'Click or tap the changed spot on EITHER picture.',
      'A green ring marks it on both, and the counter drops.',
    ],
    spot: COUNTER,
    tryIt: 'Keyboard hunters: arrows move, Enter marks.',
  },
  {
    icon: '🔢',
    title: 'Watch the Counter',
    lines: [
      'The big counter is the heart of the hunt: how many',
      'forgeries still hide. Clear them all before time dies.',
    ],
    spot: COUNTER,
    tryIt: 'The lantern pips below fill as you find each one.',
  },
  {
    icon: '⏱',
    title: 'Mind the Clock',
    lines: [
      'Every scene is timed. Wrong guesses cost 5 seconds',
      'and a heart — three mistakes end the hunt.',
    ],
    spot: TIMER,
    tryIt: 'Fast, clean finds build your combo multiplier.',
  },
  {
    icon: '❤',
    title: 'Guard Your Hearts',
    lines: [
      'Three hearts, three mistakes allowed. When in doubt,',
      'hover to magnify instead of guessing blind.',
    ],
    spot: HEARTS,
    tryIt: 'The magnifier lens follows your pointer.',
  },
  {
    icon: '💡',
    title: 'Hints Are Precious',
    lines: [
      'Stuck? A hint rings one forgery in gold on both panels.',
      'Hints are limited — and flawless clears earn more stars.',
    ],
    spot: HINT_BUTTON,
    tryIt: 'Press H for a hint, P to pause, M to mute.',
  },
  {
    icon: '🔥',
    title: 'Feed the Combo',
    lines: [
      'Finds in quick succession raise your combo: x2, x3, x5…',
      'Each step pays more points. A miss snuffs the flame.',
    ],
    spot: BOTTOM,
    tryIt: 'The bottom bar tallies forgeries by kind, live.',
  },
  {
    icon: '🗺',
    title: 'Four Ways to Hunt',
    lines: [
      'Campaign tours 24 scenes. Daily is one seeded case a day.',
      'Endless chains rounds; 90s Rush pays time for finds.',
    ],
    spot: null,
    tryIt: 'Four difficulties, from Gentle to Master.',
  },
  {
    icon: '🏆',
    title: 'Light Every Lantern',
    lines: [
      'Badges, the Lantern Ledger (G) and the Hunter’s Almanac (Y)',
      'track your journey. Now — go catch some forgeries!',
    ],
    spot: null,
    tryIt: 'Press Finish, pick a scene, and hunt.',
  },
];

let open = false;
let stepIndex = 0;
let openedAt = 0;

export const tutorialOpen = () => open;
export const tutorialStep = () => stepIndex;
export const tutorialStepCount = () => TUTORIAL_STEPS.length;

export function openTutorial(fromStart = true) {
  open = true;
  if (fromStart) stepIndex = 0;
  openedAt = game.now;
}

export function closeTutorial(markSeen = true) {
  open = false;
  if (markSeen) {
    try { localStorage.setItem(STORE_KEY, '1'); } catch { /* ignore */ }
  }
}

export function tutorialSeen() {
  try { return localStorage.getItem(STORE_KEY) === '1'; }
  catch { return true; } // private mode: never nag
}

// First visit on a fresh save: open the guide once. Called from main.js
// after progress loads; returns whether it opened.
export function maybeAutoOpenTutorial() {
  if (tutorialSeen()) return false;
  if (game.stats && game.stats.finds > 0) {
    closeTutorial(true); // returning hunter, pre-guide save
    return false;
  }
  openTutorial(true);
  return true;
}

export function tutorialNext() {
  if (!open) return false;
  if (stepIndex >= TUTORIAL_STEPS.length - 1) {
    closeTutorial(true);
    return true;
  }
  stepIndex += 1;
  return true;
}

export function tutorialBack() {
  if (!open) return false;
  stepIndex = Math.max(0, stepIndex - 1);
  return true;
}

export function tutorialSkip() {
  if (!open) return false;
  closeTutorial(true);
  return true;
}

// Progress as a 0..1 fraction for the card's progress bar.
export function tutorialProgress() {
  return TUTORIAL_STEPS.length <= 1
    ? 1 : stepIndex / (TUTORIAL_STEPS.length - 1);
}

// ---------------------------------------------------------------------------
// Drawing. The dim layer is painted with a rectangular hole punched where
// the spotlight is (four dim rects around it), so the real HUD stays
// bright and readable underneath — the guide points at the actual game,
// never at a picture of it.
// ---------------------------------------------------------------------------
function dimAround(ctx, spot) {
  ctx.save();
  ctx.fillStyle = 'rgba(16,10,32,0.72)';
  if (!spot) {
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
    return;
  }
  const pad = 10;
  const x = Math.max(0, spot.x - pad);
  const y = Math.max(0, spot.y - pad);
  const w = Math.min(W - x, spot.w + pad * 2);
  const h = Math.min(H - y, spot.h + pad * 2);
  ctx.fillRect(0, 0, W, y);                 // above
  ctx.fillRect(0, y + h, W, H - y - h);     // below
  ctx.fillRect(0, y, x, h);                 // left
  ctx.fillRect(x + w, y, W - x - w, h);     // right
  ctx.restore();

  // Pulsing golden ring around the spotlight.
  const pulse = 0.5 + Math.sin(game.now * 4) * 0.5;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 18);
  ctx.strokeStyle = `rgba(255,209,102,${0.65 + pulse * 0.35})`;
  ctx.lineWidth = 4 + pulse * 2;
  ctx.stroke();
  ctx.beginPath();
  ctx.roundRect(x - 7, y - 7, w + 14, h + 14, 22);
  ctx.strokeStyle = `rgba(255,209,102,${0.25 + pulse * 0.2})`;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

// Where the card sits: opposite the spotlight, so it never covers the
// thing it is pointing at. Panel spotlights push the card to the other
// side; HUD spotlights push it down; no spotlight centres it.
function cardPosition(spot) {
  const cardW = 560, cardH = 252;
  if (!spot) return { x: (W - cardW) / 2, y: (H - cardH) / 2, w: cardW, h: cardH };
  if (spot === LEFT_PANEL) return { x: W - cardW - 48, y: 300, w: cardW, h: cardH };
  if (spot === RIGHT_PANEL) return { x: 48, y: 300, w: cardW, h: cardH };
  if (spot.y < 200) return { x: (W - cardW) / 2, y: 330, w: cardW, h: cardH };
  return { x: (W - cardW) / 2, y: 150, w: cardW, h: cardH };
}

function drawStepDots(ctx, cx, y) {
  const n = TUTORIAL_STEPS.length;
  const gap = 26;
  const startX = cx - gap * (n - 1) / 2;
  for (let i = 0; i < n; i++) {
    const x = startX + i * gap;
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, i === stepIndex ? 8 : 5.5, 0, TAU);
    ctx.fillStyle = i < stepIndex ? '#06d6a0'
      : i === stepIndex ? '#ffd166' : 'rgba(255,248,236,0.3)';
    ctx.fill();
    if (i === stepIndex) {
      ctx.strokeStyle = '#fff8ec';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    ctx.restore();
  }
}

export function drawTutorial(ctx) {
  if (!open) return;
  const step = TUTORIAL_STEPS[stepIndex];
  const last = stepIndex === TUTORIAL_STEPS.length - 1;

  // Gentle entrance: the card rises and fades in over a third of a second.
  const age = clamp((game.now - openedAt) / 0.35, 0, 1);
  const ease = 1 - Math.pow(1 - age, 3);

  dimAround(ctx, step.spot);

  const card = cardPosition(step.spot);
  const y = card.y + (1 - ease) * 26;

  ctx.save();
  ctx.globalAlpha = ease;
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 8;
  roundPanel(ctx, card.x, y, card.w, card.h, 22, 'rgba(46,32,84,0.98)',
    'rgba(255,209,102,0.6)');
  ctx.shadowBlur = 0;

  // Lantern medallion with the step icon.
  const mx = card.x + 58, my = y + 58;
  const glow = ctx.createRadialGradient(mx, my, 4, mx, my, 44);
  glow.addColorStop(0, 'rgba(255,214,120,0.75)');
  glow.addColorStop(1, 'rgba(255,214,120,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(mx, my, 44, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.arc(mx, my, 32, 0, TAU);
  ctx.fillStyle = '#54388f'; ctx.fill();
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 3; ctx.stroke();
  text(ctx, step.icon, mx, my + 1, 32, '#fff8ec');

  text(ctx, `STEP ${stepIndex + 1} OF ${TUTORIAL_STEPS.length}`,
    card.x + 108, y + 38, 14, '#ff8fab', 'left', 900);
  text(ctx, step.title, card.x + 108, y + 68, 29, '#ffd166', 'left');

  step.lines.forEach((line, i) =>
    text(ctx, line, card.x + 36, y + 116 + i * 27, 19, '#fff8ec', 'left', 700));
  if (step.tryIt)
    text(ctx, `✦ ${step.tryIt}`, card.x + 36, y + 176, 16.5, '#b8f1cc', 'left', 800);

  drawStepDots(ctx, card.x + card.w / 2, y + card.h - 58);

  // Buttons: Back (hidden on step 1), Skip, Next/Finish.
  if (stepIndex > 0)
    drawButton(ctx, card.x + 28, y + card.h - 46, 120, 36, '◀ Back',
      'tutorial-back', { size: 17 });
  drawButton(ctx, card.x + card.w - 268, y + card.h - 46, 110, 36, 'Skip',
    'tutorial-skip', { size: 17 });
  drawButton(ctx, card.x + card.w - 146, y + card.h - 46, 118, 36,
    last ? 'Finish 🏮' : 'Next ▶', 'tutorial-next',
    { fill: '#1d7a55', size: 18 });
  ctx.restore();
}

export function drawTutorialMapButton(ctx) {
  if (game.screen !== 'map' || open) return;
  drawButton(ctx, 772, BOTTOM_Y + 11, 156, 38, '🎓 Guide', 'tutorial',
    { fill: '#3d2c63', size: 17 });
}
