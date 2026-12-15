// hud.js — the frame around the hunt: a big "how many left" counter,
// timer bar, hearts, combo flame and score up top; progress pips and the
// hint / restart / map buttons below. Big type on purpose — the state of
// the game must read at a glance, even shrunk.

import { game, remaining, foundCount, DIFFICULTIES, modeName, accuracy } from './state.js';
import { SCENES, TOTAL_DIFFS } from './scenes.js';
import { KIND_SHORT } from './differences.js';
import { W, H, HUD_H, BOTTOM_Y, addButton } from './layout.js';
import { isMuted } from './audio.js';
import { TAU, clamp } from './rng.js';

export const FONT = '"Trebuchet MS", Verdana, sans-serif';

export function text(ctx, str, x, y, size, color, align = 'center', weight = 900) {
  ctx.save();
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
  ctx.restore();
}

export function roundPanel(ctx, x, y, w, h, r, fill, stroke = null) {
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 2.5; ctx.stroke(); }
  ctx.restore();
}

export function drawButton(ctx, x, y, w, h, label, action, opts = {}) {
  const { fill = '#3d2c63', color = '#fff8ec', size = 21, data = null, disabled = false } = opts;
  ctx.save();
  ctx.globalAlpha = disabled ? 0.45 : 1;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 14);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,248,236,0.5)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
  text(ctx, label, x + w / 2, y + h / 2 + 1, size, color);
  if (!disabled) addButton(x, y, w, h, action, data);
}

export function heart(ctx, x, y, s, filled) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.beginPath();
  ctx.moveTo(0, 10);
  ctx.bezierCurveTo(-16, -4, -9, -16, 0, -7);
  ctx.bezierCurveTo(9, -16, 16, -4, 0, 10);
  ctx.fillStyle = filled ? '#ff5d7a' : 'rgba(255,248,236,0.18)';
  ctx.fill();
  if (filled) {
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.beginPath(); ctx.ellipse(-5, -6, 3.4, 2.2, -0.6, 0, TAU); ctx.fill();
  }
  ctx.restore();
}

export function starIcon(ctx, x, y, r, filled) {
  ctx.save();
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 ? r * 0.48 : r;
    const a = -Math.PI / 2 + (i / 10) * TAU;
    ctx[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * rad, y + Math.sin(a) * rad);
  }
  ctx.closePath();
  ctx.fillStyle = filled ? '#ffd166' : 'rgba(255,248,236,0.2)';
  ctx.fill();
  if (filled) { ctx.strokeStyle = '#e09f3e'; ctx.lineWidth = 2; ctx.stroke(); }
  ctx.restore();
}

function flame(ctx, x, y, s, t) {
  const wob = Math.sin(t * 9) * 0.12;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(wob);
  ctx.beginPath();
  ctx.moveTo(0, -18 * s);
  ctx.quadraticCurveTo(13 * s, -4 * s, 10 * s, 7 * s);
  ctx.quadraticCurveTo(7 * s, 17 * s, 0, 17 * s);
  ctx.quadraticCurveTo(-7 * s, 17 * s, -10 * s, 7 * s);
  ctx.quadraticCurveTo(-13 * s, -4 * s, 0, -18 * s);
  ctx.fillStyle = '#f4842c';
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(0, -7 * s);
  ctx.quadraticCurveTo(7 * s, 2 * s, 5 * s, 9 * s);
  ctx.quadraticCurveTo(3 * s, 15 * s, 0, 15 * s);
  ctx.quadraticCurveTo(-3 * s, 15 * s, -5 * s, 9 * s);
  ctx.quadraticCurveTo(-7 * s, 2 * s, 0, -7 * s);
  ctx.fillStyle = '#ffd166';
  ctx.fill();
  ctx.restore();
}

export function drawBackdrop(ctx) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#241a45');
  g.addColorStop(0.55, '#1c1436');
  g.addColorStop(1, '#150f2b');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  // faint lantern dots drifting in the frame's darkness
  for (let i = 0; i < 26; i++) {
    const x = (i * 173) % W;
    const y = (i * 97) % H;
    ctx.globalAlpha = 0.05 + (i % 4) * 0.02;
    ctx.fillStyle = '#ffd166';
    ctx.beginPath(); ctx.arc(x, y, 3 + (i % 3) * 2, 0, TAU); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function drawHud(ctx) {
  const t = game.now;
  roundPanel(ctx, 16, 10, W - 32, HUD_H - 16, 18, 'rgba(46,32,84,0.92)', 'rgba(255,209,102,0.35)');

  // Scene name + difficulty, left.
  text(ctx, game.scene.name, 38, 36, game.scene.name.length > 18 ? 22.5 : 27, '#fff8ec', 'left');
  const where = game.mode === 'campaign'
    ? `Scene ${game.level + 1} of ${SCENES.length}`
    : game.mode === 'daily' ? `Daily ${game.dailyKey}`
    : `${modeName()} · round ${game.round}`;
  text(ctx, `${where} · ${DIFFICULTIES[game.difficulty].name}`,
    40, 64, 16.5, '#c9b8f0', 'left', 700);
  text(ctx, `${SCENES.length} scenes · ${TOTAL_DIFFS} forgeries · 11 kinds`,
    40, 84, 13.5, 'rgba(255,209,102,0.85)', 'left', 800);

  // Timer bar + seconds.
  const frac = clamp(game.timeLeft / game.timeTotal, 0, 1);
  const urgent = game.timeLeft <= 15 && game.screen === 'play';
  const barX = 316, barW = 122;
  text(ctx, 'TIME', barX, 28, 15, '#c9b8f0', 'left', 800);
  roundPanel(ctx, barX, 40, barW, 20, 10, 'rgba(255,248,236,0.16)');
  const blink = urgent && Math.sin(t * 10) > 0;
  roundPanel(ctx, barX, 40, Math.max(20, barW * frac), 20, 10,
    urgent ? (blink ? '#ff5d5d' : '#c0392b') : frac < 0.35 ? '#f4842c' : '#06d6a0');
  text(ctx, `${Math.ceil(game.timeLeft)}s`, barX + barW / 2, 76, 22,
    urgent ? '#ff8fab' : '#fff8ec');

  // The counter: the heart of the game, biggest thing on screen.
  const left = remaining();
  const pulse = 1 + Math.max(0, Math.sin(t * 3)) * 0.02;
  roundPanel(ctx, 452, 16, 308, 68, 16, left <= 2 ? '#7a2436' : '#54388f', '#ffd166');
  text(ctx, `${left} LEFT`, 606, 42, Math.round(40 * pulse), '#ffd166');
  text(ctx, `${foundCount()} of ${game.diffs.length} differences found`, 606, 70, 17, '#fff8ec', 'center', 700);

  // Score + combo, right of counter.
  text(ctx, 'SCORE', 780, 28, 15, '#c9b8f0', 'left', 800);
  text(ctx, `${game.score}`, 780, 58, 32, '#fff8ec', 'left');
  if (game.combo >= 2) {
    flame(ctx, 900, 48, 1.05, t);
    text(ctx, `x${game.combo}`, 922, 50, 29, '#ffd166', 'left');
    const comboFrac = clamp((game.comboUntil - t) / 7, 0, 1);
    roundPanel(ctx, 898, 74, 84, 8, 4, 'rgba(255,248,236,0.18)');
    roundPanel(ctx, 898, 74, 84 * comboFrac, 8, 4, '#f4842c');
  } else {
    text(ctx, 'combo x1', 898, 50, 18, 'rgba(201,184,240,0.75)', 'left', 700);
  }

  // Hearts.
  for (let i = 0; i < 3; i++) heart(ctx, 1006 + i * 40, 44, 1.45, i < game.hearts);
  text(ctx, `${accuracy()}% acc · ${game.mistakes} wrong`, 1046, 74, 15,
    game.mistakes ? '#ff8fab' : '#b8f1cc', 'center', 700);

  // Small round controls.
  drawButton(ctx, 1108, 24, 52, 52, game.paused ? '▶' : '❚❚', 'pause', { size: 22 });
  drawButton(ctx, 1168, 24, 52, 52, isMuted() ? '♪✕' : '♪', 'mute', { size: 22 });
}

export function drawBottomBar(ctx) {
  roundPanel(ctx, 16, BOTTOM_Y + 4, W - 32, 52, 16, 'rgba(46,32,84,0.92)', 'rgba(255,209,102,0.28)');

  // Progress pips: one lantern per difference.
  const n = game.diffs.length;
  const pipGap = n > 9 ? 27 : 34;
  const startX = 52;
  text(ctx, 'FOUND', startX, BOTTOM_Y + 30, 15, '#c9b8f0', 'left', 800);
  for (let i = 0; i < n; i++) {
    const x = startX + 74 + i * pipGap;
    const found = game.diffs[i].found;
    ctx.save();
    if (found) {
      const g = ctx.createRadialGradient(x, BOTTOM_Y + 30, 2, x, BOTTOM_Y + 30, 20);
      g.addColorStop(0, 'rgba(255,214,120,0.65)');
      g.addColorStop(1, 'rgba(255,214,120,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(x, BOTTOM_Y + 30, 20, 0, TAU); ctx.fill();
    }
    ctx.beginPath();
    ctx.ellipse(x, BOTTOM_Y + 30, 10, 13, 0, 0, TAU);
    ctx.fillStyle = found ? '#ffd166' : 'rgba(255,248,236,0.16)';
    ctx.fill();
    ctx.strokeStyle = found ? '#e09f3e' : 'rgba(255,248,236,0.4)';
    ctx.lineWidth = 2;
    ctx.stroke();
    if (found) text(ctx, '✓', x, BOTTOM_Y + 31, 15, '#7a4a12');
    ctx.restore();
  }

  // Centre: transient message, else the forgery-by-kind tally for this
  // scene (found kinds light up) — the eleven kinds, visible in play.
  if (game.now < game.messageUntil && game.message) {
    text(ctx, game.message, W / 2 + 60, BOTTOM_Y + 30, 21, '#ffe3a3');
  } else {
    const tally = {};
    for (const d of game.diffs) {
      tally[d.kind] = tally[d.kind] || { total: 0, found: 0 };
      tally[d.kind].total += 1;
      if (d.found) tally[d.kind].found += 1;
    }
    const parts = Object.entries(tally).map(([kind, v]) =>
      `${KIND_SHORT[kind]} ${v.found}/${v.total}`);
    text(ctx, 'FORGERIES BY KIND', W / 2 + 60, BOTTOM_Y + 14, 12,
      'rgba(255,209,102,0.9)', 'center', 800);
    // wrap into two centred lines
    const mid = Math.ceil(parts.length / 2);
    text(ctx, parts.slice(0, mid).join('  ·  '), W / 2 + 60, BOTTOM_Y + 29, 15,
      '#fff8ec', 'center', 700);
    if (parts.length > mid)
      text(ctx, parts.slice(mid).join('  ·  '), W / 2 + 60, BOTTOM_Y + 45, 15,
        'rgba(201,184,240,0.95)', 'center', 700);
  }

  // Buttons right.
  const hintLabel = `Hint (${game.hints})`;
  drawButton(ctx, 940, BOTTOM_Y + 11, 150, 38, hintLabel, 'hint',
    { fill: game.hints > 0 ? '#8a5a12' : '#3d2c63', size: 20, disabled: game.hints <= 0 });
  drawButton(ctx, 1100, BOTTOM_Y + 11, 72, 38, '↻', 'restart', { size: 24 });
  drawButton(ctx, 1180, BOTTOM_Y + 11, 72, 38, '☰', 'map', { size: 24 });
}
